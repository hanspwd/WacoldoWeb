import { useEffect, useMemo, useState } from 'react';
import { MICROSERVICES_CONFIG } from '@/config/microservices';
import { ETIQUETA_ROL } from '@/data';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  PLANTILLAS_MOCK_CONTACTO,
  crearTicketContactoMock,
  escalarTicketContacto,
  obtenerMensajes,
  persistirTicketsContacto,
  resolverTicketContacto,
  restaurarTicketsMock,
  sincronizarMensajesMicroservicio,
  suscribirMensajes,
  ticketVisibleEnBandejaRol,
} from '@/services/messages';
import type { BadgeTone } from '@/components/ui/Badge';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field, TextInput, Textarea } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { StatCard } from '@/components/ui/StatCard';
import type { MensajeContacto, NivelTicket, TipoUsuario } from '@/types';
import { usePageTitle } from '@/hooks/usePageTitle';

type VistaFiltroTickets = 'bandeja' | 'todos' | 'resueltos';

function etiquetaNivel(nivel?: NivelTicket): string {
  if (nivel === 'SuperAdmin') return 'super-admin';
  if (nivel === 'Administrador') return 'Administrador';
  return 'Vendedor + Administrador';
}

function tonoEstadoTicket(ticket: MensajeContacto): BadgeTone {
  if (ticket.estado === 'RESUELTO') return 'success';
  if (ticket.nivelActual === 'SuperAdmin') return 'danger';
  if (ticket.nivelActual === 'Administrador') return 'primary';
  return 'accent';
}

function textoEstadoTicket(ticket: MensajeContacto): string {
  if (ticket.estado === 'RESUELTO') return 'Resuelto';
  if (ticket.nivelActual === 'SuperAdmin') return 'Escalado a super-admin';
  if (ticket.nivelActual === 'Administrador') return 'Escalado a Administrador';
  return 'En Bandeja Vendedor y Admin';
}

function tonoPrioridad(prioridad?: MensajeContacto['prioridad']): BadgeTone {
  if (prioridad === 'CRITICA') return 'danger';
  if (prioridad === 'ALTA') return 'warning';
  return 'neutral';
}

function formatearFechaHora(iso?: string): string {
  if (!iso) return 'Reciente';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return iso;
  return fecha.toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const CUENTAS_TEST_ROLES: Array<{ rol: TipoUsuario; correo: string; label: string }> = [
  { rol: 'Vendedor', correo: 'vendedor@duoc.cl', label: '1. Vendedor' },
  { rol: 'Administrador', correo: 'admin@duoc.cl', label: '2. Administrador' },
  { rol: 'SuperAdmin', correo: 'superadmin@duoc.cl', label: '3. super-admin' },
];

export const AdminTickets = () => {
  const { user, cambiarSesionUsuario } = useAuth();
  const { showToast } = useToast();
  const [tickets, setTickets] = useState<MensajeContacto[]>(() => obtenerMensajes());
  const [vista, setVista] = useState<VistaFiltroTickets>('bandeja');
  const [busqueda, setBusqueda] = useState('');
  const [ticketSeleccionadoId, setTicketSeleccionadoId] = useState<string | null>(
    () => obtenerMensajes()[0]?.id ?? null
  );
  const [notaGestion, setNotaGestion] = useState('');

  usePageTitle('Tickets de Contacto y Escalamiento');

  useEffect(() => {
    const unsub = suscribirMensajes((nuevos) => {
      setTickets(nuevos);
    });

    if (MICROSERVICES_CONFIG.habilitado) {
      void sincronizarMensajesMicroservicio().then((res) => {
        if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
          const sincronizados = persistirTicketsContacto(res.data);
          setTickets(sincronizados);
        }
      });
    }

    return unsub;
  }, []);

  const rolActivo = user?.tipo ?? 'Vendedor';

  const metricas = useMemo(() => {
    const activos = tickets.filter((t) => t.estado !== 'RESUELTO');
    return {
      entradaInicial: activos.filter((t) => (t.nivelActual ?? 'Vendedor') === 'Vendedor').length,
      escaladosAdmin: activos.filter((t) => t.nivelActual === 'Administrador').length,
      escaladosSuperAdmin: activos.filter((t) => t.nivelActual === 'SuperAdmin').length,
      resueltos: tickets.filter((t) => t.estado === 'RESUELTO').length,
      enMiBandeja: activos.filter((t) => {
        if (rolActivo === 'SuperAdmin') return t.nivelActual === 'SuperAdmin';
        return ticketVisibleEnBandejaRol(t, rolActivo);
      }).length,
    };
  }, [rolActivo, tickets]);

  const ticketsFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    return tickets.filter((ticket) => {
      if (vista === 'resueltos') {
        if (ticket.estado !== 'RESUELTO') return false;
      } else if (vista === 'bandeja') {
        if (ticket.estado === 'RESUELTO') return false;
        if (rolActivo === 'SuperAdmin') {
          // En 'Mi bandeja', super-admin prioriza los escalados a super-admin (o todos si no hay escalados aún)
          const hayEscaladosSuper = tickets.some(
            (item) => item.estado !== 'RESUELTO' && item.nivelActual === 'SuperAdmin'
          );
          if (hayEscaladosSuper && ticket.nivelActual !== 'SuperAdmin') return false;
        } else if (!ticketVisibleEnBandejaRol(ticket, rolActivo)) {
          return false;
        }
      }

      if (!termino) return true;
      return (
        (ticket.id ?? '').toLowerCase().includes(termino) ||
        ticket.nombre.toLowerCase().includes(termino) ||
        ticket.correo.toLowerCase().includes(termino) ||
        (ticket.asunto ?? '').toLowerCase().includes(termino) ||
        (ticket.comentario ?? '').toLowerCase().includes(termino)
      );
    });
  }, [busqueda, rolActivo, tickets, vista]);

  const ticketActivo = useMemo(
    () =>
      ticketsFiltrados.find((t) => t.id === ticketSeleccionadoId) ??
      tickets.find((t) => t.id === ticketSeleccionadoId) ??
      ticketsFiltrados[0] ??
      null,
    [ticketSeleccionadoId, tickets, ticketsFiltrados]
  );

  const handleCrearMock = (indice?: number) => {
    const nuevo = crearTicketContactoMock(indice);
    setTicketSeleccionadoId(nuevo.id ?? null);
    setVista(rolActivo === 'SuperAdmin' ? 'todos' : 'bandeja');
    showToast(
      `Ticket Mock ${nuevo.id} enviado → Llegó a la bandeja de Vendedor y Administrador.`,
      'info'
    );
  };

  const handleRestaurarMocks = () => {
    const restaurados = restaurarTicketsMock();
    setTickets(restaurados);
    setTicketSeleccionadoId(restaurados[0]?.id ?? null);
    setNotaGestion('');
    showToast('Se restauraron los 3 tickets Mock de demostración.', 'info');
  };

  const handleCambiarRolPrueba = (correo: string) => {
    const res = cambiarSesionUsuario(correo);
    if (!res.exito) {
      showToast(res.mensaje, 'danger');
      return;
    }
    setVista('bandeja');
    showToast(`${res.mensaje} (Modo prueba de tickets)`, 'info');
  };

  const handleEscalar = (ticket: MensajeContacto) => {
    if (!user || !ticket.id) return;
    const resultado = escalarTicketContacto({
      ticketId: ticket.id,
      actorNombre: user.nombre,
      actorRol: user.tipo,
      motivo: notaGestion,
    });

    if (!resultado.exito) {
      showToast(resultado.mensaje, 'danger');
      return;
    }

    setNotaGestion('');
    showToast(resultado.mensaje);
  };

  const handleResolver = (ticket: MensajeContacto) => {
    if (!user || !ticket.id) return;
    const resultado = resolverTicketContacto({
      ticketId: ticket.id,
      actorNombre: user.nombre,
      actorRol: user.tipo,
      respuesta: notaGestion,
    });

    if (!resultado.exito) {
      showToast(resultado.mensaje, 'danger');
      return;
    }

    setNotaGestion('');
    showToast(resultado.mensaje);
  };

  const puedeEscalarTicket = (ticket: MensajeContacto): boolean => {
    if (ticket.estado === 'RESUELTO') return false;
    if (rolActivo === 'Vendedor') return (ticket.nivelActual ?? 'Vendedor') === 'Vendedor';
    if (rolActivo === 'Administrador') {
      return (
        (ticket.nivelActual ?? 'Vendedor') === 'Vendedor' ||
        ticket.nivelActual === 'Administrador'
      );
    }
    return false;
  };

  const puedeResolverTicket = (ticket: MensajeContacto): boolean => {
    if (ticket.estado === 'RESUELTO') return false;
    if (rolActivo === 'SuperAdmin') return true;
    if (rolActivo === 'Administrador') {
      return (
        (ticket.nivelActual ?? 'Vendedor') === 'Vendedor' ||
        ticket.nivelActual === 'Administrador'
      );
    }
    if (rolActivo === 'Vendedor') {
      return (ticket.nivelActual ?? 'Vendedor') === 'Vendedor';
    }
    return false;
  };

  const destinoEscalamientoTexto =
    rolActivo === 'Vendedor' ? 'Administrador' : rolActivo === 'Administrador' ? 'super-admin' : '';

  return (
    <>
      <PageHeader
        eyebrow={`Mesa de Ayuda y Escalamiento · Rol activo: ${ETIQUETA_ROL[rolActivo]}`}
        title="Revisión de Tickets de Contacto"
        description="Las solicitudes enviadas desde /contacto llegan inicialmente a Vendedor y Administrador. Vendedor puede escalar el ticket a Administrador, y Administrador puede escalarlo a super-admin."
        actions={[
          {
            keyId: 'simular-mock',
            label: 'Simular solicitud Mock',
            variant: 'primary',
            icon: 'plus',
            onClick: () => handleCrearMock(),
          },
          {
            keyId: 'reset-mock',
            label: 'Restaurar Mocks base',
            variant: 'soft',
            icon: 'sparkles',
            onClick: handleRestaurarMocks,
          },
          {
            keyId: 'ir-contacto',
            label: 'Ver formulario /contacto',
            to: '/contacto',
            variant: 'outline',
            icon: 'arrow-right',
            iconPosition: 'end',
          },
        ]}
      />

      <section className="stats-grid" aria-label="Flujo de escalamiento de tickets">
        <StatCard
          label="1. Entrada (Vendedor + Admin)"
          value={metricas.entradaInicial}
          icon="mail"
          tone="warning"
          hint="Destino inicial al enviar /contacto"
        />
        <StatCard
          label="2. Escalados a Administrador"
          value={metricas.escaladosAdmin}
          icon="alert"
          tone="primary"
          hint="Derivados por Vendedor → Admin"
        />
        <StatCard
          label="3. Escalados a super-admin"
          value={metricas.escaladosSuperAdmin}
          icon="shield"
          tone="danger"
          hint="Derivados por Admin → super-admin"
        />
        <StatCard
          label="4. Tickets resueltos"
          value={metricas.resueltos}
          icon="check"
          tone="success"
          hint="Cerrados con trazabilidad completa"
        />
      </section>

      <Card>
        <div className="card-body">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div>
              <span className="small fw-bold text-uppercase text-secondary d-block">
                Simulador Mock de Enrutamiento y Escalamiento
              </span>
              <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
                <Badge tone="neutral">Formulario /contacto</Badge>
                <Icon name="arrow-right" size={15} />
                <Badge tone="accent">Vendedor + Administrador</Badge>
                <Icon name="arrow-right" size={15} />
                <Badge tone="primary">Administrador</Badge>
                <Icon name="arrow-right" size={15} />
                <Badge tone="danger">super-admin</Badge>
              </div>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="small text-secondary me-1">Probar bandeja como:</span>
              {CUENTAS_TEST_ROLES.map((cuenta) => (
                <Button
                  key={cuenta.correo}
                  type="button"
                  size="sm"
                  variant={rolActivo === cuenta.rol ? 'primary' : 'outline'}
                  onClick={() => handleCambiarRolPrueba(cuenta.correo)}
                >
                  {cuenta.label}
                </Button>
              ))}
            </div>
          </div>

          <hr className="my-3" />

          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className="small text-secondary">Disparar caso Mock específico:</span>
            {PLANTILLAS_MOCK_CONTACTO.map((plantilla, idx) => (
              <Button
                key={plantilla.asunto}
                type="button"
                size="sm"
                variant="soft"
                icon="mail"
                onClick={() => handleCrearMock(idx)}
              >
                Mock #{idx + 1}: {plantilla.asunto.slice(0, 32)}…
              </Button>
            ))}
          </div>
        </div>
      </Card>

      <div className="row g-4 align-items-start">
        <div className="col-12 col-xl-6">
          <Card>
            <div className="card-body">
              <div className="d-flex flex-wrap gap-2 mb-3">
                <Button
                  type="button"
                  size="sm"
                  variant={vista === 'bandeja' ? 'primary' : 'soft'}
                  onClick={() => setVista('bandeja')}
                >
                  Mi bandeja ({ETIQUETA_ROL[rolActivo]}: {metricas.enMiBandeja})
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={vista === 'todos' ? 'primary' : 'soft'}
                  onClick={() => setVista('todos')}
                >
                  Seguimiento global ({tickets.length})
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={vista === 'resueltos' ? 'primary' : 'soft'}
                  onClick={() => setVista('resueltos')}
                >
                  Resueltos ({metricas.resueltos})
                </Button>
              </div>

              <div className="mb-3">
                <TextInput
                  id="buscar-tickets"
                  name="buscar-tickets"
                  type="search"
                  icon="search"
                  value={busqueda}
                  placeholder="Buscar por código TCK, cliente, correo o asunto"
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </div>

              {ticketsFiltrados.length === 0 ? (
                <EmptyState
                  icon="mail"
                  title="Sin tickets en esta vista"
                  description="Puedes simular una solicitud de contacto con el botón 'Simular solicitud Mock' o revisar el seguimiento global."
                  action={
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      icon="plus"
                      onClick={() => handleCrearMock()}
                    >
                      Simular solicitud Mock
                    </Button>
                  }
                />
              ) : (
                <div className="d-flex flex-column gap-2">
                  {ticketsFiltrados.map((item) => {
                    const seleccionado = ticketActivo?.id === item.id;
                    return (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setTicketSeleccionadoId(item.id ?? null)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setTicketSeleccionadoId(item.id ?? null);
                          }
                        }}
                        className={`p-3 rounded-3 border transition ${
                          seleccionado ? 'border-primary bg-light shadow-sm' : 'bg-white'
                        }`}
                        style={{ cursor: 'pointer' }}
                      >
                        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap mb-1">
                          <div className="d-flex align-items-center gap-2 flex-wrap">
                            <strong className="text-primary">{item.id}</strong>
                            {item.esMock && <Badge tone="neutral">MOCK</Badge>}
                            <Badge tone={tonoPrioridad(item.prioridad)}>
                              {item.prioridad ?? 'NORMAL'}
                            </Badge>
                          </div>
                          <Badge tone={tonoEstadoTicket(item)}>{textoEstadoTicket(item)}</Badge>
                        </div>

                        <p className="fw-semibold mb-1">{item.asunto}</p>
                        <p className="small text-secondary mb-1">
                          De: <strong>{item.nombre}</strong> ({item.correo}) ·{' '}
                          {formatearFechaHora(item.fecha)}
                        </p>
                        <p className="small text-secondary mb-0 text-truncate">
                          {item.comentario ?? item.contenido}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="col-12 col-xl-6">
          <Card>
            <div className="card-body">
              {!ticketActivo ? (
                <EmptyState
                  icon="info"
                  title="Selecciona un ticket"
                  description="Haz clic sobre cualquier solicitud para revisar su destino, historial de escalamiento y acciones disponibles."
                />
              ) : (
                <>
                  <SectionHeader
                    title={`${ticketActivo.id} · ${ticketActivo.asunto ?? 'Solicitud de contacto'}`}
                    description={`Remitente: ${ticketActivo.nombre} (${ticketActivo.correo})`}
                    action={
                      <Badge tone={tonoEstadoTicket(ticketActivo)}>
                        {textoEstadoTicket(ticketActivo)}
                      </Badge>
                    }
                  />

                  <div className="p-3 rounded-3 border bg-light mb-3">
                    <div className="d-flex flex-wrap gap-2 mb-2">
                      <Badge tone="neutral">
                        Llegada inicial: {(ticketActivo.destinatariosIniciales ?? ['Vendedor', 'Administrador']).join(' y ')}
                      </Badge>
                      <Badge tone={tonoPrioridad(ticketActivo.prioridad)}>
                        Prioridad: {ticketActivo.prioridad ?? 'NORMAL'}
                      </Badge>
                      <Badge tone="primary">
                        Nivel actual: {etiquetaNivel(ticketActivo.nivelActual)}
                      </Badge>
                    </div>
                    <p className="mb-0">{ticketActivo.comentario ?? ticketActivo.contenido}</p>
                  </div>

                  {ticketActivo.estado === 'RESUELTO' && ticketActivo.respuestaResolucion && (
                    <div className="p-3 rounded-3 border border-success bg-success bg-opacity-10 mb-3">
                      <strong className="d-block small text-success mb-1">
                        Resolución registrada
                      </strong>
                      <p className="small mb-0">{ticketActivo.respuestaResolucion}</p>
                    </div>
                  )}

                  {puedeEscalarTicket(ticketActivo) || puedeResolverTicket(ticketActivo) ? (
                    <div className="p-3 rounded-3 border mb-4">
                      <Field
                        id="nota-gestion-ticket"
                        label="Motivo de escalamiento o nota de resolución"
                        hint={
                          puedeEscalarTicket(ticketActivo)
                            ? `Como ${ETIQUETA_ROL[rolActivo]}, puedes escalar este ticket a ${destinoEscalamientoTexto} o resolverlo en tu nivel.`
                            : `Como ${ETIQUETA_ROL[rolActivo]}, puedes registrar la resolución final de este ticket.`
                        }
                      >
                        <Textarea
                          id="nota-gestion-ticket"
                          name="nota-gestion-ticket"
                          rows={3}
                          value={notaGestion}
                          placeholder={
                            puedeEscalarTicket(ticketActivo)
                              ? `Ej: Se escala a ${destinoEscalamientoTexto} para autorización especial...`
                              : 'Ej: Solicitud gestionada y confirmada con el cliente...'
                          }
                          onChange={(e) => setNotaGestion(e.target.value)}
                        />
                      </Field>

                      <div className="d-flex flex-wrap gap-2 mt-3">
                        {puedeEscalarTicket(ticketActivo) && (
                          <Button
                            type="button"
                            variant="primary"
                            icon="arrow-right"
                            iconPosition="end"
                            onClick={() => handleEscalar(ticketActivo)}
                          >
                            Escalar a {destinoEscalamientoTexto}
                          </Button>
                        )}
                        {puedeResolverTicket(ticketActivo) && (
                          <Button
                            type="button"
                            variant={puedeEscalarTicket(ticketActivo) ? 'outline' : 'primary'}
                            icon="check"
                            onClick={() => handleResolver(ticketActivo)}
                          >
                            Marcar como resuelto ({ETIQUETA_ROL[rolActivo]})
                          </Button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-3 border bg-light mb-4">
                      <span className="small text-secondary d-block">
                        {ticketActivo.estado === 'RESUELTO'
                          ? 'Este ticket ya fue cerrado. Puedes consultar su trazabilidad abajo.'
                          : `Este ticket ya fue escalado a ${etiquetaNivel(ticketActivo.nivelActual)}. Cambia al rol ${etiquetaNivel(ticketActivo.nivelActual)} en el simulador superior para continuar su gestión.`}
                      </span>
                    </div>
                  )}

                  <h3 className="h6 mb-2">Historial de trazabilidad y escalamiento</h3>
                  <ul className="message-list">
                    {(ticketActivo.historial ?? []).map((evento, index) => (
                      <li key={`${evento.fecha}-${index}`}>
                        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                          <div className="d-flex align-items-center gap-2 flex-wrap">
                            <Badge
                              tone={
                                evento.accion === 'RESUELTO'
                                  ? 'success'
                                  : evento.accion === 'ESCALADO'
                                    ? 'primary'
                                    : 'accent'
                              }
                            >
                              {evento.accion}
                            </Badge>
                            <strong>{evento.actorNombre}</strong>
                            <span>({evento.actorRol})</span>
                            {evento.desdeNivel && evento.haciaNivel && evento.accion === 'ESCALADO' && (
                              <Badge tone="warning">
                                {etiquetaNivel(evento.desdeNivel)} → {etiquetaNivel(evento.haciaNivel)}
                              </Badge>
                            )}
                          </div>
                          <span>{formatearFechaHora(evento.fecha)}</span>
                        </div>
                        <p>{evento.nota}</p>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
};
