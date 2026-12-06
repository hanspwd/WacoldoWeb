import { MICROSERVICES_CONFIG } from '@/config/microservices';
import { CLAVE_MENSAJES, ETIQUETA_ROL } from '@/data';
import type {
  EstadoTicket,
  EventoHistorialTicket,
  MensajeContacto,
  NivelTicket,
  PrioridadTicket,
  RespuestaMicroservicio,
  TipoUsuario,
} from '@/types';
import { peticionMicroservicio } from './httpClient';
import { guardarJSON, leerJSON, suscribirCambiosStorage } from './storage';

export interface PlantillaMockContacto {
  asunto: string;
  nombre: string;
  correo: string;
  comentario: string;
  prioridad: PrioridadTicket;
}

export const PLANTILLAS_MOCK_CONTACTO: PlantillaMockContacto[] = [
  {
    asunto: 'Consulta de despacho y disponibilidad de stock',
    nombre: 'Camila Rojas',
    correo: 'camila.rojas@duoc.cl',
    comentario:
      'Hola equipo, compré unos Auriculares Inalámbricos Pro y necesito confirmar plazo de despacho a Providencia y número de seguimiento.',
    prioridad: 'NORMAL',
  },
  {
    asunto: 'Solicitud de cambio por garantía de fábrica',
    nombre: 'Matías Valenzuela',
    correo: 'matias.valenzuela@gmail.com',
    comentario:
      'Mi Teclado Mecánico RGB presenta falla intermitente en tres teclas. Solicito autorización de cambio directo en bodega.',
    prioridad: 'ALTA',
  },
  {
    asunto: 'Reclamo por cargo duplicado en orden corporativa',
    nombre: 'Valentina Soto',
    correo: 'valentina.soto@profesor.duoc.cl',
    comentario:
      'Se registró un cobro duplicado por $149.970 en nuestra compra institucional. Requerimos reversa urgente y nota de crédito.',
    prioridad: 'CRITICA',
  },
];

export const TICKETS_SEMILLA_MOCK: MensajeContacto[] = [
  {
    id: 'TCK-1001',
    nombre: 'Diego Morales',
    correo: 'diego.morales@duoc.cl',
    asunto: 'Consulta sobre despacho a Viña del Mar',
    comentario:
      'Hola, quisiera saber cuánto tarda el envío de las Zapatillas Urbanas Flex a Viña del Mar y si puedo retirar en sucursal.',
    contenido:
      'Hola, quisiera saber cuánto tarda el envío de las Zapatillas Urbanas Flex a Viña del Mar y si puedo retirar en sucursal.',
    fecha: '2026-12-03T11:15:00.000Z',
    actualizadoEn: '2026-12-03T11:15:00.000Z',
    prioridad: 'NORMAL',
    estado: 'ABIERTO',
    nivelActual: 'Vendedor',
    destinatariosIniciales: ['Vendedor', 'Administrador'],
    esMock: true,
    historial: [
      {
        fecha: '2026-12-03T11:15:00.000Z',
        accion: 'CREADO',
        actorNombre: 'Diego Morales',
        actorRol: 'Cliente (Formulario / Mock)',
        haciaNivel: 'Vendedor',
        nota: 'Solicitud de contacto ingresada. Visible simultáneamente para Vendedor y Administrador.',
      },
    ],
  },
  {
    id: 'TCK-1002',
    nombre: 'Fernanda Pino',
    correo: 'fernanda.pino@gmail.com',
    asunto: 'Garantía por Lámpara LED sin carga USB',
    comentario:
      'Recibí la Lámpara de Escritorio LED pero el puerto USB integrado no entrega energía. Solicito reposición sin costo.',
    contenido:
      'Recibí la Lámpara de Escritorio LED pero el puerto USB integrado no entrega energía. Solicito reposición sin costo.',
    fecha: '2026-12-03T10:20:00.000Z',
    actualizadoEn: '2026-12-03T10:45:00.000Z',
    prioridad: 'ALTA',
    estado: 'ESCALADO_ADMIN',
    nivelActual: 'Administrador',
    destinatariosIniciales: ['Vendedor', 'Administrador'],
    esMock: true,
    historial: [
      {
        fecha: '2026-12-03T10:20:00.000Z',
        accion: 'CREADO',
        actorNombre: 'Fernanda Pino',
        actorRol: 'Cliente (Formulario / Mock)',
        haciaNivel: 'Vendedor',
        nota: 'Solicitud recibida en bandeja operativa (Vendedor y Administrador).',
      },
      {
        fecha: '2026-12-03T10:45:00.000Z',
        accion: 'ESCALADO',
        actorNombre: 'Vendedor',
        actorRol: 'Vendedor',
        desdeNivel: 'Vendedor',
        haciaNivel: 'Administrador',
        nota: 'Stock crítico en PRD-005; se escala a Administrador para autorizar reposición por garantía.',
      },
    ],
  },
  {
    id: 'TCK-1003',
    nombre: ' Javiera Contreras',
    correo: 'javiera.contreras@profesor.duoc.cl',
    asunto: 'Discrepancia de facturación y liberación de convenio Duoc',
    comentario:
      'Nuestro pedido institucional quedó retenido pese al pago confirmado. Necesitamos liberación excepcional y ajuste de factura.',
    contenido:
      'Nuestro pedido institucional quedó retenido pese al pago confirmado. Necesitamos liberación excepcional y ajuste de factura.',
    fecha: '2026-12-03T09:05:00.000Z',
    actualizadoEn: '2026-12-03T09:50:00.000Z',
    prioridad: 'CRITICA',
    estado: 'ESCALADO_SUPERADMIN',
    nivelActual: 'SuperAdmin',
    destinatariosIniciales: ['Vendedor', 'Administrador'],
    esMock: true,
    historial: [
      {
        fecha: '2026-12-03T09:05:00.000Z',
        accion: 'CREADO',
        actorNombre: 'Javiera Contreras',
        actorRol: 'Cliente (Formulario / Mock)',
        haciaNivel: 'Vendedor',
        nota: 'Solicitud recibida en bandeja operativa (Vendedor y Administrador).',
      },
      {
        fecha: '2026-12-03T09:25:00.000Z',
        accion: 'ESCALADO',
        actorNombre: 'Vendedor',
        actorRol: 'Vendedor',
        desdeNivel: 'Vendedor',
        haciaNivel: 'Administrador',
        nota: 'Supera atribuciones de ventas; se deriva a Administrador para revisión contable.',
      },
      {
        fecha: '2026-12-03T09:50:00.000Z',
        accion: 'ESCALADO',
        actorNombre: 'Admin',
        actorRol: 'Administrador',
        desdeNivel: 'Administrador',
        haciaNivel: 'SuperAdmin',
        nota: 'Requiere autorización maestra de super-admin para ajuste financiero y desbloqueo de convenio.',
      },
    ],
  },
];

export function normalizarTicketContacto(raw: MensajeContacto): MensajeContacto {
  const texto = (raw.comentario ?? raw.contenido ?? '').trim();
  const fechaCreacion = raw.fecha || new Date().toISOString();
  const nivelActual: NivelTicket = raw.nivelActual ?? 'Vendedor';
  const estado: EstadoTicket =
    raw.estado ??
    (nivelActual === 'SuperAdmin'
      ? 'ESCALADO_SUPERADMIN'
      : nivelActual === 'Administrador'
        ? 'ESCALADO_ADMIN'
        : 'ABIERTO');
  const prioridad: PrioridadTicket =
    raw.prioridad ??
    (nivelActual === 'SuperAdmin'
      ? 'CRITICA'
      : nivelActual === 'Administrador'
        ? 'ALTA'
        : 'NORMAL');

  const historialBase: EventoHistorialTicket[] =
    Array.isArray(raw.historial) && raw.historial.length > 0
      ? raw.historial
      : [
          {
            fecha: fechaCreacion,
            accion: 'CREADO',
            actorNombre: raw.nombre?.trim() || 'Visitante',
            actorRol: 'Cliente (Contacto)',
            haciaNivel: 'Vendedor',
            nota: 'Solicitud de contacto ingresada. Disponible para Vendedor y Administrador.',
          },
        ];

  return {
    ...raw,
    id: raw.id || `TCK-${Date.now().toString().slice(-5)}`,
    nombre: String(raw.nombre ?? '').trim(),
    correo: String(raw.correo ?? '').trim().toLowerCase(),
    asunto: raw.asunto?.trim() || 'Consulta general desde formulario de contacto',
    comentario: texto,
    contenido: texto,
    fecha: fechaCreacion,
    actualizadoEn: raw.actualizadoEn ?? fechaCreacion,
    prioridad,
    estado,
    nivelActual,
    destinatariosIniciales:
      Array.isArray(raw.destinatariosIniciales) && raw.destinatariosIniciales.length > 0
        ? raw.destinatariosIniciales
        : ['Vendedor', 'Administrador'],
    esMock: Boolean(raw.esMock),
    historial: historialBase,
  };
}

export function obtenerMensajes(): MensajeContacto[] {
  const guardados = leerJSON<MensajeContacto[] | null>(CLAVE_MENSAJES, null);
  if (!Array.isArray(guardados) || guardados.length === 0) {
    const semilla = TICKETS_SEMILLA_MOCK.map(normalizarTicketContacto);
    guardarJSON(CLAVE_MENSAJES, semilla);
    return semilla;
  }
  return guardados.map(normalizarTicketContacto);
}

export function persistirTicketsContacto(lista: MensajeContacto[]): MensajeContacto[] {
  const normalizados = lista.map(normalizarTicketContacto);
  guardarJSON(CLAVE_MENSAJES, normalizados);
  return normalizados;
}

/**
 * Determina si un rol administrativo tiene visibilidad activa en su bandeja sobre el ticket:
 * - Solicitud recién llegada (`ABIERTO`, nivel `Vendedor`): llega tanto a `Vendedor` como a `Administrador`.
 * - Escalado de `Vendedor` a `Administrador` (`ESCALADO_ADMIN`): bandeja activa de `Administrador` (y visible para `SuperAdmin`).
 * - Escalado de `Administrador` a `SuperAdmin` (`ESCALADO_SUPERADMIN`): bandeja exclusiva de `SuperAdmin`.
 */
export function ticketVisibleEnBandejaRol(ticket: MensajeContacto, rol?: TipoUsuario): boolean {
  if (!rol || rol === 'Cliente') return false;
  if (rol === 'SuperAdmin') return true;
  if (rol === 'Administrador') {
    return ticket.nivelActual === 'Vendedor' || ticket.nivelActual === 'Administrador';
  }
  if (rol === 'Vendedor') {
    return ticket.nivelActual === 'Vendedor';
  }
  return false;
}

export function guardarMensaje(
  datos: Omit<MensajeContacto, 'id' | 'fecha'> & { id?: string }
): MensajeContacto {
  const ahora = new Date().toISOString();
  const texto = (datos.comentario ?? datos.contenido ?? '').trim();
  const ticket = normalizarTicketContacto({
    ...datos,
    id: datos.id ?? `TCK-${Math.floor(1000 + Math.random() * 9000)}`,
    nombre: datos.nombre.trim(),
    correo: datos.correo.trim().toLowerCase(),
    asunto: datos.asunto?.trim() || 'Solicitud de contacto web',
    comentario: texto,
    contenido: texto,
    fecha: ahora,
    actualizadoEn: ahora,
    prioridad: datos.prioridad ?? 'NORMAL',
    estado: 'ABIERTO',
    nivelActual: 'Vendedor',
    destinatariosIniciales: ['Vendedor', 'Administrador'],
    esMock: Boolean(datos.esMock),
    historial: [
      {
        fecha: ahora,
        accion: 'CREADO',
        actorNombre: datos.nombre.trim(),
        actorRol: datos.esMock ? 'Simulador Mock' : 'Cliente (Contacto Web)',
        haciaNivel: 'Vendedor',
        nota: 'Solicitud ingresada. Enrutada inicialmente a las bandejas de Vendedor y Administrador.',
      },
    ],
  });

  const actuales = obtenerMensajes();
  persistirTicketsContacto([ticket, ...actuales]);
  void enviarMensajeMicroservicio(ticket);
  return ticket;
}

let cursorPlantillaMock = 0;

export function crearTicketContactoMock(indice?: number): MensajeContacto {
  const idx =
    typeof indice === 'number'
      ? Math.abs(indice) % PLANTILLAS_MOCK_CONTACTO.length
      : cursorPlantillaMock++ % PLANTILLAS_MOCK_CONTACTO.length;
  const base = PLANTILLAS_MOCK_CONTACTO[idx];

  return guardarMensaje({
    nombre: base.nombre,
    correo: base.correo,
    asunto: `[MOCK] ${base.asunto}`,
    comentario: base.comentario,
    prioridad: base.prioridad,
    esMock: true,
  });
}

export function escalarTicketContacto(params: {
  ticketId: string;
  actorNombre: string;
  actorRol: TipoUsuario;
  motivo?: string;
}): { exito: boolean; mensaje: string; ticket?: MensajeContacto } {
  const lista = obtenerMensajes();
  const objetivo = lista.find((item) => item.id === params.ticketId);

  if (!objetivo) {
    return { exito: false, mensaje: 'No se encontró el ticket seleccionado.' };
  }

  if (objetivo.estado === 'RESUELTO') {
    return { exito: false, mensaje: 'Este ticket ya se encuentra resuelto.' };
  }

  let nuevoNivel: NivelTicket;
  let nuevoEstado: EstadoTicket;
  let nuevaPrioridad: PrioridadTicket = objetivo.prioridad ?? 'NORMAL';
  const nivelOrigen: NivelTicket = objetivo.nivelActual ?? 'Vendedor';

  if (params.actorRol === 'Vendedor') {
    if (nivelOrigen !== 'Vendedor') {
      return {
        exito: false,
        mensaje: 'El ticket ya fue escalado fuera del nivel de Vendedor.',
      };
    }
    nuevoNivel = 'Administrador';
    nuevoEstado = 'ESCALADO_ADMIN';
    if (nuevaPrioridad === 'NORMAL') nuevaPrioridad = 'ALTA';
  } else if (params.actorRol === 'Administrador') {
    if (nivelOrigen === 'SuperAdmin') {
      return {
        exito: false,
        mensaje: 'El ticket ya se encuentra en la bandeja de super-admin.',
      };
    }
    nuevoNivel = 'SuperAdmin';
    nuevoEstado = 'ESCALADO_SUPERADMIN';
    nuevaPrioridad = 'CRITICA';
  } else {
    return {
      exito: false,
      mensaje:
        params.actorRol === 'SuperAdmin'
          ? 'super-admin es el nivel máximo de escalamiento; puedes resolver el ticket directamente.'
          : 'No tienes permisos para escalar tickets.',
    };
  }

  const ahora = new Date().toISOString();
  const etiquetaDestino = nuevoNivel === 'SuperAdmin' ? 'super-admin' : nuevoNivel;
  const notaEscalamiento =
    params.motivo?.trim() ||
    `Escalado por ${ETIQUETA_ROL[params.actorRol]} (${params.actorNombre}) hacia ${etiquetaDestino}.`;

  const actualizado = normalizarTicketContacto({
    ...objetivo,
    nivelActual: nuevoNivel,
    estado: nuevoEstado,
    prioridad: nuevaPrioridad,
    actualizadoEn: ahora,
    historial: [
      ...(objetivo.historial ?? []),
      {
        fecha: ahora,
        accion: 'ESCALADO',
        actorNombre: params.actorNombre,
        actorRol: ETIQUETA_ROL[params.actorRol],
        desdeNivel: nivelOrigen,
        haciaNivel: nuevoNivel,
        nota: notaEscalamiento,
      },
    ],
  });

  persistirTicketsContacto(
    lista.map((item) => (item.id === actualizado.id ? actualizado : item))
  );
  void actualizarMensajeMicroservicio(actualizado);

  return {
    exito: true,
    mensaje: `Ticket ${actualizado.id} escalado correctamente a ${etiquetaDestino}.`,
    ticket: actualizado,
  };
}

export function resolverTicketContacto(params: {
  ticketId: string;
  actorNombre: string;
  actorRol: TipoUsuario;
  respuesta?: string;
}): { exito: boolean; mensaje: string; ticket?: MensajeContacto } {
  const lista = obtenerMensajes();
  const objetivo = lista.find((item) => item.id === params.ticketId);

  if (!objetivo) {
    return { exito: false, mensaje: 'No se encontró el ticket seleccionado.' };
  }

  const ahora = new Date().toISOString();
  const resolucion =
    params.respuesta?.trim() ||
    `Caso gestionado y cerrado satisfactoriamente por ${params.actorNombre} (${ETIQUETA_ROL[params.actorRol]}).`;

  const actualizado = normalizarTicketContacto({
    ...objetivo,
    estado: 'RESUELTO',
    respuestaResolucion: resolucion,
    actualizadoEn: ahora,
    historial: [
      ...(objetivo.historial ?? []),
      {
        fecha: ahora,
        accion: 'RESUELTO',
        actorNombre: params.actorNombre,
        actorRol: ETIQUETA_ROL[params.actorRol],
        desdeNivel: objetivo.nivelActual,
        haciaNivel: objetivo.nivelActual,
        nota: resolucion,
      },
    ],
  });

  persistirTicketsContacto(
    lista.map((item) => (item.id === actualizado.id ? actualizado : item))
  );
  void actualizarMensajeMicroservicio(actualizado);

  return {
    exito: true,
    mensaje: `Ticket ${actualizado.id} marcado como resuelto.`,
    ticket: actualizado,
  };
}

export function restaurarTicketsMock(): MensajeContacto[] {
  const semilla = TICKETS_SEMILLA_MOCK.map((item) =>
    normalizarTicketContacto({ ...item, actualizadoEn: new Date().toISOString() })
  );
  guardarJSON(CLAVE_MENSAJES, semilla);
  void reiniciarMockMicroservicio();
  return semilla;
}

export function suscribirMensajes(callback: (mensajes: MensajeContacto[]) => void): () => void {
  return suscribirCambiosStorage(CLAVE_MENSAJES, () => {
    callback(obtenerMensajes());
  });
}

/**
 * Adaptadores REST para el Microservicio Spring Boot `ms-contacto-mensajes` (:8085).
 */
export async function enviarMensajeMicroservicio(
  mensaje: MensajeContacto
): Promise<RespuestaMicroservicio<MensajeContacto>> {
  const { baseUrl, recursoPrincipal } = MICROSERVICES_CONFIG.servicios.contacto;
  return peticionMicroservicio<MensajeContacto>(`${baseUrl}${recursoPrincipal}`, {
    method: 'POST',
    body: JSON.stringify(mensaje),
  });
}

export async function actualizarMensajeMicroservicio(
  mensaje: MensajeContacto
): Promise<RespuestaMicroservicio<MensajeContacto>> {
  const { baseUrl, recursoPrincipal } = MICROSERVICES_CONFIG.servicios.contacto;
  const id = encodeURIComponent(mensaje.id ?? '');
  return peticionMicroservicio<MensajeContacto>(`${baseUrl}${recursoPrincipal}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(mensaje),
  });
}

export async function reiniciarMockMicroservicio(): Promise<
  RespuestaMicroservicio<MensajeContacto[]>
> {
  const { baseUrl, recursoPrincipal } = MICROSERVICES_CONFIG.servicios.contacto;
  return peticionMicroservicio<MensajeContacto[]>(`${baseUrl}${recursoPrincipal}/reset-mock`, {
    method: 'POST',
  });
}

export async function sincronizarMensajesMicroservicio(): Promise<
  RespuestaMicroservicio<MensajeContacto[]>
> {
  const { baseUrl, recursoPrincipal } = MICROSERVICES_CONFIG.servicios.contacto;
  return peticionMicroservicio<MensajeContacto[]>(`${baseUrl}${recursoPrincipal}`, {
    method: 'GET',
  });
}
