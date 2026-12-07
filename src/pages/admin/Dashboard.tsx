import { useEffect, useMemo, useState } from 'react';
import { MICROSERVICES_CONFIG } from '@/config/microservices';
import {
  CLAVE_CARRITO,
  CLAVE_CATALOGO,
  CLAVE_MENSAJES,
  CLAVE_ORDENES,
  CLAVE_SESION,
  CLAVE_USUARIOS,
  ETIQUETA_ROL,
} from '@/data';
import { useAuth } from '@/context/AuthContext';
import { useProducts } from '@/context/ProductContext';
import { verificarSaludMicroservicio } from '@/services/httpClient';
import {
  obtenerMensajes,
  sincronizarMensajesMicroservicio,
  suscribirMensajes,
  ticketVisibleEnBandejaRol,
} from '@/services/messages';
import {
  obtenerOrdenesAlmacenadas,
  sincronizarOrdenesMicroservicio,
  suscribirOrdenes,
} from '@/services/orderService';
import { guardarJSON } from '@/services/storage';
import { esStockCritico, formatearPrecio } from '@/utils/validaciones';
import { ActionBar } from '@/components/ui/ActionGroup';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import type { DataColumn } from '@/components/ui/DataTable';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import type { EstadoSaludMicroservicio, MensajeContacto, OrdenCompra, Producto } from '@/types';
import { usePageTitle } from '@/hooks/usePageTitle';

export const Dashboard = () => {
  const { user, usuarios, personalAdministrativo } = useAuth();
  const { productos } = useProducts();
  const [mensajes, setMensajes] = useState<MensajeContacto[]>(() => obtenerMensajes());
  const [ordenes, setOrdenes] = useState<OrdenCompra[]>(() => obtenerOrdenesAlmacenadas());
  const [saludServicios, setSaludServicios] = useState<Record<string, EstadoSaludMicroservicio>>({});
  const [verificandoSalud, setVerificandoSalud] = useState(false);

  usePageTitle('Dashboard');

  useEffect(() => {
    const unsubMensajes = suscribirMensajes((nuevos) => {
      setMensajes(nuevos);
    });
    const unsubOrdenes = suscribirOrdenes((nuevas) => {
      setOrdenes(nuevas);
    });

    if (MICROSERVICES_CONFIG.habilitado) {
      void sincronizarMensajesMicroservicio().then((res) => {
        if (res.ok && Array.isArray(res.data)) {
          guardarJSON(CLAVE_MENSAJES, res.data);
          setMensajes(res.data);
        }
      });
      void sincronizarOrdenesMicroservicio().then((res) => {
        if (res.ok && Array.isArray(res.data)) {
          guardarJSON(CLAVE_ORDENES, res.data);
          setOrdenes(res.data);
        }
      });
    }

    return () => {
      unsubMensajes();
      unsubOrdenes();
    };
  }, []);

  const handleVerificarMicroservicios = async () => {
    setVerificandoSalud(true);
    try {
      const lista = Object.values(MICROSERVICES_CONFIG.servicios);
      const resultados = await Promise.all(lista.map((srv) => verificarSaludMicroservicio(srv)));
      const mapa: Record<string, EstadoSaludMicroservicio> = {};
      for (const item of resultados) {
        mapa[item.nombre] = item;
      }
      setSaludServicios(mapa);
    } finally {
      setVerificandoSalud(false);
    }
  };

  const criticos = useMemo(
    () =>
      productos.filter(
        (producto) =>
          producto.stock > 0 && esStockCritico(producto.stock, producto.stockCritico)
      ),
    [productos]
  );

  const agotados = useMemo(
    () => productos.filter((producto) => producto.stock === 0),
    [productos]
  );

  const valorTotalInventario = useMemo(
    () =>
      productos.reduce(
        (acumulado, producto) => acumulado + producto.precio * producto.stock,
        0
      ),
    [productos]
  );

  const unidadesTotalesStock = useMemo(
    () => productos.reduce((acumulado, producto) => acumulado + producto.stock, 0),
    [productos]
  );

  // Exclusivamente el SuperAdmin ("super-admin") puede crear/administrar roles y ver el detalle interno completo
  const esSuperAdmin = user?.tipo === 'SuperAdmin';
  const totalAdministradores = personalAdministrativo.filter(
    (u) => u.tipo === 'Administrador'
  ).length;
  const totalVendedores = personalAdministrativo.filter((u) => u.tipo === 'Vendedor').length;
  const clientesTienda = usuarios.filter((u) => u.tipo === 'Cliente');
  const ticketsBandejaRol = useMemo(
    () =>
      mensajes.filter(
        (t) => t.estado !== 'RESUELTO' && ticketVisibleEnBandejaRol(t, user?.tipo)
      ).length,
    [mensajes, user?.tipo]
  );
  const ticketsEscaladosSuperAdmin = useMemo(
    () =>
      mensajes.filter(
        (t) => t.estado !== 'RESUELTO' && t.nivelActual === 'SuperAdmin'
      ).length,
    [mensajes]
  );

  const columnas: Array<DataColumn<Producto>> = [
    { key: 'codigo', header: 'Código', render: (producto) => <strong>{producto.codigo}</strong> },
    {
      key: 'nombre',
      header: 'Producto',
      render: (producto) => (
        <div>
          <span className="d-block">{producto.nombre}</span>
          <span className="text-secondary small">{producto.categoria}</span>
        </div>
      ),
    },
    {
      key: 'stock',
      header: 'Stock',
      render: (producto) => (
        <Badge tone="warning">
          {producto.stock} / crítico {producto.stockCritico}
        </Badge>
      ),
    },
    {
      key: 'precio',
      header: 'Precio',
      render: (producto) => formatearPrecio(producto.precio),
    },
    {
      key: 'acciones',
      header: '',
      render: (producto) => (
        <Button
          to={`/admin/producto-form?codigo=${encodeURIComponent(producto.codigo)}`}
          variant="link"
          size="sm"
          icon="edit"
        >
          Editar
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={esSuperAdmin ? 'Consola Maestra · super-admin' : 'Dashboard Operativo'}
        title={`Hola, ${user?.nombre ?? 'equipo'}`}
        description={
          esSuperAdmin
            ? 'Tienes visibilidad total e interna del sistema, microservicios, inventario y control exclusivo sobre Administradores y Vendedores.'
            : 'Resumen operativo del catálogo e inventario de productos de la tienda.'
        }
        actions={[
          {
            keyId: 'nuevo',
            label: 'Nuevo producto',
            to: '/admin/producto-form',
            variant: 'primary',
            icon: 'plus',
          },
          {
            keyId: 'tickets',
            label: `Tickets Contacto (${esSuperAdmin ? ticketsEscaladosSuperAdmin : ticketsBandejaRol})`,
            to: '/admin/tickets',
            variant: 'soft',
            icon: 'mail',
          },
          ...(esSuperAdmin
            ? [
                {
                  keyId: 'nuevo-admin',
                  label: 'Nuevo Administrador',
                  to: '/admin/usuario-form?tipo=Administrador',
                  variant: 'soft' as const,
                  icon: 'users' as const,
                },
                {
                  keyId: 'nuevo-vendedor',
                  label: 'Nuevo Vendedor',
                  to: '/admin/usuario-form?tipo=Vendedor',
                  variant: 'outline' as const,
                  icon: 'user' as const,
                },
              ]
            : []),
          {
            keyId: 'tienda',
            label: 'Ver tienda',
            to: '/',
            variant: 'outline',
            icon: 'arrow-right',
            iconPosition: 'end',
          },
        ]}
      />

      <section className="stats-grid" aria-label="Resumen de la tienda">
        <StatCard
          label="Productos"
          value={productos.length}
          icon="box"
          tone="primary"
          hint={`${unidadesTotalesStock} unidades en bodega`}
        />
        <StatCard
          label="Stock crítico"
          value={criticos.length}
          icon="alert"
          tone="warning"
          hint={criticos.length > 0 ? 'Requieren reposición' : 'Todo bajo control'}
        />
        {esSuperAdmin ? (
          <>
            <StatCard
              label="Personal Admin"
              value={personalAdministrativo.length}
              icon="users"
              tone="success"
              hint={`1 super-admin · ${totalAdministradores} admin · ${totalVendedores} vend.`}
            />
            <StatCard
              label="Tickets Contacto"
              value={mensajes.length}
              icon="mail"
              tone="danger"
              hint={`${ticketsEscaladosSuperAdmin} escalados a super-admin`}
            />
          </>
        ) : (
          <StatCard
            label="Tickets en tu bandeja"
            value={ticketsBandejaRol}
            icon="mail"
            tone="warning"
            hint={
              user?.tipo === 'Vendedor'
                ? 'Escalables a Administrador'
                : 'Escalables a super-admin'
            }
          />
        )}
      </section>

      <div className="admin-dash-grid">
        <div className="admin-dash-grid__main">
          <Card>
            <div className="card-body">
              <SectionHeader
                title="Accesos directos"
                description={
                  esSuperAdmin
                    ? 'Gestión de inventario y administración exclusiva de roles del sistema.'
                    : 'Acciones disponibles para tu rol operativo.'
                }
              />
              <ActionBar
                nodes={[
                  {
                    keyId: 'nuevo-producto',
                    label: 'Nuevo producto',
                    to: '/admin/producto-form',
                    variant: 'primary',
                    icon: 'plus',
                  },
                  {
                    keyId: 'productos',
                    label: 'Gestionar productos',
                    to: '/admin/productos',
                    variant: 'soft',
                    icon: 'box',
                  },
                  {
                    keyId: 'tickets-contacto',
                    label: 'Revisar y escalar tickets',
                    to: '/admin/tickets',
                    variant: 'outline',
                    icon: 'mail',
                  },
                  ...(esSuperAdmin
                    ? [
                        {
                          keyId: 'nuevo-admin',
                          label: 'Crear Administrador',
                          to: '/admin/usuario-form?tipo=Administrador',
                          variant: 'outline' as const,
                          icon: 'user' as const,
                        },
                        {
                          keyId: 'nuevo-vendedor',
                          label: 'Crear Vendedor',
                          to: '/admin/usuario-form?tipo=Vendedor',
                          variant: 'outline' as const,
                          icon: 'user' as const,
                        },
                        {
                          keyId: 'usuarios',
                          label: 'Administrar Roles y Personal',
                          to: '/admin/usuarios',
                          variant: 'outline' as const,
                          icon: 'users' as const,
                        },
                      ]
                    : []),
                ]}
              />
            </div>
          </Card>

          {esSuperAdmin && (
            <>
              <Card className="mt-4">
                <div className="card-body">
                  <SectionHeader
                    title="Detalle interno del sistema (Exclusivo super-admin)"
                    description={`Arquitectura Spring Boot ${MICROSERVICES_CONFIG.springBootVersion} (Java ${MICROSERVICES_CONFIG.javaVersion}), API Gateway :${MICROSERVICES_CONFIG.gatewayPort}, almacenamiento reactivo y valorización.`}
                    action={
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        loading={verificandoSalud}
                        onClick={() => void handleVerificarMicroservicios()}
                      >
                        Ping Actuator Health
                      </Button>
                    }
                  />
                  <div className="row g-3 mb-3">
                    <div className="col-12 col-md-4">
                      <div className="p-3 rounded-3 border bg-light h-100">
                        <span className="small text-secondary d-block">
                          Valorización de inventario
                        </span>
                        <strong className="fs-5 text-primary">
                          {formatearPrecio(valorTotalInventario)}
                        </strong>
                        <span className="small text-secondary d-block mt-1">
                          {unidadesTotalesStock} uds. totales · {agotados.length} sin stock ·{' '}
                          {ordenes.length} órdenes
                        </span>
                      </div>
                    </div>
                    <div className="col-12 col-md-4">
                      <div className="p-3 rounded-3 border bg-light h-100">
                        <span className="small text-secondary d-block">Motor de persistencia</span>
                        <strong className="fs-6 d-block">
                          {MICROSERVICES_CONFIG.habilitado
                            ? 'Spring Boot 4 REST Activo'
                            : 'Local Reactivo (Web Storage + EventBus)'}
                        </strong>
                        <span className="small text-secondary d-block mt-1">
                          Gateway: {MICROSERVICES_CONFIG.gatewayUrl}
                        </span>
                      </div>
                    </div>
                    <div className="col-12 col-md-4">
                      <div className="p-3 rounded-3 border bg-light h-100">
                        <span className="small text-secondary d-block">
                          Claves internas activas
                        </span>
                        <code className="small d-block text-dark">
                          {CLAVE_USUARIOS}, {CLAVE_CATALOGO}, {CLAVE_SESION}, {CLAVE_CARRITO},{' '}
                          {CLAVE_ORDENES}, {CLAVE_MENSAJES}
                        </code>
                        <span className="small text-secondary d-block mt-1">
                          Timeout MS: {MICROSERVICES_CONFIG.timeoutMs}ms
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="table-responsive">
                    <table className="table table-sm align-middle mb-0">
                      <thead>
                        <tr>
                          <th>Microservicio (Spring Boot)</th>
                          <th>Puerto / DB</th>
                          <th>Endpoint / Recurso</th>
                          <th>Estado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.values(MICROSERVICES_CONFIG.servicios).map((srv) => {
                          const salud = saludServicios[srv.nombre];
                          return (
                            <tr key={srv.nombre}>
                              <td>
                                <strong>{srv.nombre}</strong>
                                <span className="d-block small text-secondary">
                                  Swagger: <code>:{srv.puerto}/swagger-ui.html</code>
                                </span>
                              </td>
                              <td>
                                <Badge tone="primary">:{srv.puerto}</Badge>
                                <span className="d-block small text-secondary">{srv.baseDatos}</span>
                              </td>
                              <td>
                                <code className="small d-block">{srv.baseUrl}</code>
                                <code className="small text-secondary">{srv.recursoPrincipal}</code>
                              </td>
                              <td>
                                <Badge
                                  tone={
                                    salud?.estado === 'UP' || srv.activo
                                      ? 'success'
                                      : salud?.estado === 'DOWN'
                                        ? 'danger'
                                        : 'accent'
                                  }
                                >
                                  {salud?.estado === 'UP'
                                    ? `UP (${salud.latenciaMs ?? 0}ms)`
                                    : salud?.estado === 'DOWN'
                                      ? 'DOWN (Offline)'
                                      : srv.activo
                                        ? 'Conectado REST'
                                        : 'Listo (Mock Reactivo)'}
                                </Badge>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </Card>

              <Card className="mt-4">
                <div className="card-body">
                  <SectionHeader
                    title={`Nómina de Personal Administrativo (${personalAdministrativo.length})`}
                    description="Detalle interno de cuentas con rol super-admin, Administrador y Vendedor."
                  />
                  <ul className="message-list">
                    {personalAdministrativo.map((miembro) => (
                      <li key={miembro.correo}>
                        <div className="d-flex align-items-center justify-content-between gap-2">
                          <div>
                            <strong>{`${miembro.nombre} ${miembro.apellidos || ''}`.trim()}</strong>{' '}
                            <span>({miembro.correo})</span>
                          </div>
                          <Badge
                            tone={
                              miembro.tipo === 'SuperAdmin'
                                ? 'danger'
                                : miembro.tipo === 'Administrador'
                                  ? 'primary'
                                  : 'accent'
                            }
                          >
                            {ETIQUETA_ROL[miembro.tipo]}
                          </Badge>
                        </div>
                        <p className="small mb-0">
                          ID: <code>{miembro.id}</code> · RUN: {miembro.rut || miembro.run} · Clave
                          interna: <code>{miembro.password}</code> · {miembro.comuna},{' '}
                          {miembro.region}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </Card>

              <Card className="mt-4">
                <div className="card-body">
                  <SectionHeader
                    title={`Auditoría interna de Clientes en tienda (${clientesTienda.length})`}
                    description="Solo lectura para super-admin: cuentas registradas desde el portal público de compras."
                  />
                  {clientesTienda.length > 0 ? (
                    <ul className="message-list">
                      {clientesTienda.map((cliente) => (
                        <li key={cliente.correo}>
                          <div className="d-flex align-items-center justify-content-between gap-2">
                            <div>
                              <strong>
                                {`${cliente.nombre} ${cliente.apellidos || ''}`.trim()}
                              </strong>{' '}
                              <span>({cliente.correo})</span>
                            </div>
                            <Badge tone="neutral">Cliente (Tienda)</Badge>
                          </div>
                          <p className="small mb-0">
                            RUT: {cliente.rut || cliente.run} · {cliente.comuna}, {cliente.region}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-secondary small mb-0">
                      Aún no se han registrado clientes compradores desde la tienda pública.
                    </p>
                  )}
                </div>
              </Card>

              {mensajes.length > 0 && (
                <Card className="mt-4">
                  <div className="card-body">
                    <SectionHeader
                      title="Bandeja interna de mensajes de contacto"
                      description="Consultas recibidas desde el formulario público (visibles para super-admin)."
                    />
                    <ul className="message-list">
                      {mensajes
                        .slice(-5)
                        .reverse()
                        .map((mensaje, index) => (
                          <li key={mensaje.id ?? index}>
                            <div>
                              <strong>{mensaje.nombre}</strong>
                              <span>{mensaje.correo}</span>
                            </div>
                            <p>{mensaje.comentario ?? mensaje.contenido}</p>
                          </li>
                        ))}
                    </ul>
                  </div>
                </Card>
              )}
            </>
          )}
        </div>

        <div className="admin-dash-grid__side">
          <Card>
            <div className="card-body">
              <SectionHeader
                title="Stock crítico"
                description={
                  criticos.length > 0
                    ? 'Estos productos necesitan reposición pronto.'
                    : 'No hay productos en nivel crítico.'
                }
              />
              {criticos.length > 0 ? (
                <DataTable
                  columns={columnas}
                  rows={criticos.slice(0, 5)}
                  getRowKey={(producto) => producto.codigo}
                  emptyMessage="No hay productos con stock crítico."
                  caption="Productos con stock crítico"
                />
              ) : (
                <div className="dashboard-empty">
                  <Badge tone="success">Todo en orden</Badge>
                  <p className="mb-0 text-secondary">
                    El inventario está por sobre los niveles mínimos configurados.
                  </p>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
};
