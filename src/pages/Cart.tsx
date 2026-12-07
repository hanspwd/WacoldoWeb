import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useProducts } from '@/context/ProductContext';
import { useToast } from '@/context/ToastContext';
import { MICROSERVICES_CONFIG } from '@/config/microservices';
import { registrarOrdenCompra } from '@/services/orderService';
import { crearPedidoMicroservicio } from '@/services/pedidosService';
import { crearIntencionPago, resolverPagoSimulado } from '@/services/pagosService';
import { obtenerTokenAcceso } from '@/services/httpClient';
import { ActionBar } from '@/components/ui/ActionGroup';
import { CartItemRow } from '@/components/cart/CartItemRow';
import { CartSummary } from '@/components/cart/CartSummary';
import { PaymentSimulator } from '@/components/cart/PaymentSimulator';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/ui/PageHeader';
import { usePageTitle } from '@/hooks/usePageTitle';
import type { Pago } from '@/types';

export const Cart = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    items,
    totalCantidad,
    resumen,
    cupon,
    establecerCantidad,
    eliminarItem,
    vaciarCarrito,
    aplicarCupon,
    removerCupon,
  } = useCart();
  const { productos, descontarStock } = useProducts();
  const { showToast } = useToast();

  const [confirmarVaciar, setConfirmarVaciar] = useState(false);
  const [pedidoConfirmado, setPedidoConfirmado] = useState<string | null>(null);
  const [pagoPendiente, setPagoPendiente] = useState<Pago | null>(null);
  const [procesando, setProcesando] = useState(false);

  usePageTitle('Mi carrito');

  const categoriasPorCodigo = useMemo(
    () => new Map(productos.map((producto) => [producto.codigo, producto.categoria])),
    [productos]
  );

  const handleCantidad = (codigo: string, cantidad: number) => {
    const resultado = establecerCantidad(codigo, cantidad);
    if (!resultado.exito && resultado.mensaje) {
      showToast(resultado.mensaje, 'danger');
    }
  };

  const handleEliminar = (codigo: string) => {
    eliminarItem(codigo);
    showToast('Producto eliminado del carrito.', 'info');
  };

  const handleCheckout = async () => {
    if (procesando) return;
    const payload = items.map((item) => ({ codigo: item.codigo, cantidad: item.cantidad }));

    // Con microservicios: pedido real en pedidos-service (:8089) + intención de pago en pagos-service (:8085).
    if (MICROSERVICES_CONFIG.habilitado) {
      if (!obtenerTokenAcceso()) {
        showToast('Inicia sesión para finalizar tu compra.', 'danger');
        navigate('/login');
        return;
      }

      setProcesando(true);
      try {
        const ordenResp = await crearPedidoMicroservicio(payload, {
          cupon,
          clienteCorreo: user?.correo,
          clienteNombre: user?.nombre,
        });
        if (!ordenResp.ok || !ordenResp.data?.id) {
          showToast(ordenResp.mensaje ?? 'No pudimos registrar tu pedido.', 'danger');
          return;
        }
        descontarStock(payload);

        const intencion = await crearIntencionPago(ordenResp.data.id, 'tarjeta');
        if (!intencion.ok || !intencion.data) {
          showToast('Pedido creado, pero no se pudo iniciar el pago.', 'danger');
          setPedidoConfirmado(ordenResp.data.id);
          vaciarCarrito();
          return;
        }
        setPagoPendiente(intencion.data);
      } finally {
        setProcesando(false);
      }
      return;
    }

    // Modo local reactivo (sin backend)
    const orden = registrarOrdenCompra({
      clienteCorreo: user?.correo,
      clienteNombre: user?.nombre,
      items,
      resumen,
    });
    descontarStock(payload);
    setPedidoConfirmado(orden.id);
    vaciarCarrito();
    showToast('¡Gracias por tu compra! Tu pedido fue generado y el stock actualizado.');
  };

  const handleResultadoPago = async (aprobado: boolean) => {
    if (!pagoPendiente || procesando) return;
    setProcesando(true);
    try {
      const resp = await resolverPagoSimulado(pagoPendiente.transaccionId ?? '', aprobado);
      if (!resp.ok) {
        showToast(resp.mensaje ?? 'No se pudo procesar el pago.', 'danger');
        return;
      }
      const pedidoId = pagoPendiente.pedidoId;
      setPagoPendiente(null);
      if (aprobado) {
        vaciarCarrito();
        setPedidoConfirmado(pedidoId);
        showToast('¡Pago aprobado! Tu pedido quedó confirmado y pagado.');
      } else {
        showToast('Pago rechazado. Tu pedido fue cancelado y el stock repuesto.', 'danger');
      }
    } finally {
      setProcesando(false);
    }
  };

  const handleVaciar = () => {
    vaciarCarrito();
    setConfirmarVaciar(false);
    showToast('Carrito vaciado.', 'info');
  };

  if (pagoPendiente) {
    return (
      <PaymentSimulator pago={pagoPendiente} procesando={procesando} onResult={handleResultadoPago} />
    );
  }

  if (pedidoConfirmado) {
    return (
      <div className="page container page-stack">
        <Card className="order-success">
          <div className="card-body">
            <span className="order-success__icon" aria-hidden="true">
              <Icon name="check" size={34} />
            </span>
            <p className="page-header__eyebrow">Pedido confirmado</p>
            <h1 className="order-success__title">¡Gracias por tu compra!</h1>
            <p className="order-success__text">
              Tu pedido <strong>{pedidoConfirmado}</strong> fue generado correctamente y el stock
              del inventario se actualizó de forma reactiva.
            </p>
            <ActionBar
              nodes={[
                {
                  keyId: 'seguir',
                  label: 'Seguir comprando',
                  to: '/productos',
                  variant: 'primary',
                  icon: 'cart',
                },
                {
                  keyId: 'inicio',
                  label: 'Volver al inicio',
                  to: '/',
                  variant: 'outline',
                },
              ]}
              align="center"
            />
          </div>
        </Card>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="page container page-stack">
        <PageHeader eyebrow="Carrito" title="Mi carrito de compras" />
        <EmptyState
          icon="cart"
          title="Tu carrito está vacío"
          description="Explora el catálogo y añade tus productos favoritos. Estamos seguros de que encontrarás algo especial."
          action={
            <ActionBar
              nodes={[
                {
                  keyId: 'productos',
                  label: 'Ver productos',
                  to: '/productos',
                  variant: 'primary',
                  icon: 'arrow-right',
                  iconPosition: 'end',
                },
              ]}
            />
          }
        />
      </div>
    );
  }

  return (
    <div className="page container page-stack">
      <PageHeader
        eyebrow="Carrito"
        title="Mi carrito de compras"
        description={`Tienes ${totalCantidad} ${totalCantidad === 1 ? 'producto' : 'productos'} listos para comprar.`}
        actions={[
          {
            keyId: 'seguir',
            label: 'Seguir comprando',
            to: '/productos',
            variant: 'outline',
            icon: 'arrow-left',
          },
        ]}
      />

      <div className="row g-4 align-items-start">
        <div className="col-12 col-xl-8">
          <Card className="cart-items">
            <div className="card-body">
              <div className="cart-items__header">
                <h2 className="h5 mb-0">Productos</h2>
                <span className="text-secondary">{items.length} ítems</span>
              </div>
              {items.map((item) => (
                <CartItemRow
                  key={item.codigo}
                  item={item}
                  categoria={categoriasPorCodigo.get(item.codigo)}
                  onQuantityChange={handleCantidad}
                  onRemove={handleEliminar}
                />
              ))}
            </div>
          </Card>
        </div>

        <div className="col-12 col-xl-4">
          <div className="cart-summary-wrap">
            <CartSummary
              resumen={resumen}
              itemCount={totalCantidad}
              onApplyCoupon={aplicarCupon}
              onRemoveCoupon={removerCupon}
              onCheckout={() => {
                void handleCheckout();
              }}
              onRequestClear={() => setConfirmarVaciar(true)}
              procesando={procesando}
            />
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmarVaciar}
        title="¿Vaciar el carrito?"
        description="Se quitarán todos los productos y el cupón aplicado. Esta acción no se puede deshacer."
        confirmLabel="Sí, vaciar carrito"
        cancelLabel="Mantener productos"
        onConfirm={handleVaciar}
        onCancel={() => setConfirmarVaciar(false)}
      />
    </div>
  );
};
