import { MICROSERVICES_CONFIG } from '@/config/microservices';
import { CLAVE_ORDENES } from '@/data';
import type { ItemCarrito, OrdenCompra, Pedido, RespuestaMicroservicio, ResumenCarrito } from '@/types';
import { peticionMicroservicio } from './httpClient';
import { crearPedidoMicroservicio } from './pedidosService';
import { guardarJSON, leerJSON, suscribirCambiosStorage } from './storage';

export function obtenerOrdenesAlmacenadas(): OrdenCompra[] {
  const ordenes = leerJSON<OrdenCompra[]>(CLAVE_ORDENES, []);
  return Array.isArray(ordenes) ? ordenes : [];
}

export function registrarOrdenCompra(params: {
  id?: string;
  clienteCorreo?: string;
  clienteNombre?: string;
  items: ItemCarrito[];
  resumen: ResumenCarrito;
}): OrdenCompra {
  const nuevaOrden: OrdenCompra = {
    id: params.id ?? `WS-${Date.now().toString().slice(-6)}`,
    clienteCorreo: params.clienteCorreo,
    clienteNombre: params.clienteNombre,
    items: params.items,
    subtotal: params.resumen.subtotal,
    descuento: params.resumen.descuento,
    porcentajeDescuento: params.resumen.porcentajeDescuento,
    cuponAplicado: params.resumen.cuponAplicado,
    total: params.resumen.total,
    estado: 'CONFIRMADA',
    fechaCreacion: new Date().toISOString(),
  };

  const actuales = obtenerOrdenesAlmacenadas();
  guardarJSON(CLAVE_ORDENES, [...actuales, nuevaOrden]);
  void crearOrdenMicroservicio(nuevaOrden);
  return nuevaOrden;
}

export function suscribirOrdenes(callback: (ordenes: OrdenCompra[]) => void): () => void {
  return suscribirCambiosStorage(CLAVE_ORDENES, () => {
    callback(obtenerOrdenesAlmacenadas());
  });
}

/**
 * Adaptadores REST para `pedidos-service` (:8089).
 */
export async function crearOrdenMicroservicio(
  orden: OrdenCompra
): Promise<RespuestaMicroservicio<Pedido>> {
  // Contrato de pedidos-service: solo {codigo, cantidad}; el servidor recalcula precio y stock.
  return crearPedidoMicroservicio(
    orden.items.map((item) => ({ codigo: item.codigo, cantidad: item.cantidad })),
    {
      cupon: orden.cuponAplicado,
      clienteCorreo: orden.clienteCorreo,
      clienteNombre: orden.clienteNombre,
    }
  );
}

export async function sincronizarOrdenesMicroservicio(): Promise<
  RespuestaMicroservicio<OrdenCompra[]>
> {
  const { baseUrl } = MICROSERVICES_CONFIG.servicios.pedidos;
  return peticionMicroservicio<OrdenCompra[]>(`${baseUrl}`, {
    method: 'GET',
  });
}
