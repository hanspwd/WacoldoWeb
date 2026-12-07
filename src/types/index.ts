export type TipoUsuario = 'SuperAdmin' | 'Administrador' | 'Vendedor' | 'Cliente';

export interface Usuario {
  id?: string;
  run: string;
  rut?: string;
  nombre: string;
  apellidos?: string;
  correo: string;
  password?: string;
  telefono?: string;
  fechaNacimiento?: string;
  tipo: TipoUsuario;
  region: string;
  comuna: string;
  direccion?: string;
  creadoEn?: string;
  actualizadoEn?: string;
}

export interface Producto {
  codigo: string;
  nombre: string;
  descripcion: string;
  precio: number;
  stock: number;
  stockCritico: number;
  categoria: string;
  imagen: string;
  actualizadoEn?: string;
}

export interface ItemCarrito {
  codigo: string;
  nombre: string;
  precio: number;
  cantidad: number;
  stock: number;
  imagen: string;
}

export interface ResumenCarrito {
  subtotal: number;
  descuento: number;
  porcentajeDescuento: number;
  total: number;
  cuponAplicado: string | null;
}

export type NivelTicket = 'Vendedor' | 'Administrador' | 'SuperAdmin';

export type EstadoTicket =
  | 'ABIERTO'
  | 'ESCALADO_ADMIN'
  | 'ESCALADO_SUPERADMIN'
  | 'RESUELTO';

export type PrioridadTicket = 'NORMAL' | 'ALTA' | 'CRITICA';

export interface EventoHistorialTicket {
  fecha: string;
  accion: 'CREADO' | 'ESCALADO' | 'RESUELTO';
  actorNombre: string;
  actorRol: string;
  desdeNivel?: NivelTicket;
  haciaNivel?: NivelTicket;
  nota: string;
}

export interface MensajeContacto {
  id?: string;
  nombre: string;
  correo: string;
  asunto?: string;
  comentario?: string;
  contenido?: string;
  fecha: string;
  actualizadoEn?: string;
  prioridad?: PrioridadTicket;
  estado?: EstadoTicket;
  nivelActual?: NivelTicket;
  destinatariosIniciales?: NivelTicket[];
  respuestaResolucion?: string;
  esMock?: boolean;
  historial?: EventoHistorialTicket[];
}

export interface ResultadoValidacion {
  valido: boolean;
  mensaje: string;
}

export interface ResultadoOperacion {
  exito: boolean;
  mensaje: string;
}

export interface RespuestaMicroservicio<T> {
  ok: boolean;
  status: number;
  data?: T;
  mensaje?: string;
  origen: 'local-storage' | 'microservice-api';
}

export interface OrdenCompra {
  id: string;
  clienteCorreo?: string;
  clienteNombre?: string;
  items: ItemCarrito[];
  subtotal: number;
  descuento: number;
  porcentajeDescuento: number;
  cuponAplicado: string | null;
  total: number;
  estado: 'CONFIRMADA' | 'PENDIENTE' | 'CANCELADA';
  fechaCreacion: string;
}

export interface AuthTokenResponse {
  token: string;
  tipoToken: 'Bearer';
  expiraEnSegundos: number;
  usuario: Usuario;
}

export interface EstadoSaludMicroservicio {
  nombre: string;
  puerto: number;
  estado: 'UP' | 'DOWN' | 'LOCAL_REACTIVE';
  latenciaMs?: number;
  verificadoEn: string;
}

export interface BlogPost {
  id: string;
  titulo: string;
  subtitulo: string;
  resumen: string;
  imagen: string;
  categoria: string;
  fecha: string;
  tiempoLectura: string;
  parrafos: string[];
}

export interface MiembroEquipo {
  nombre: string;
  rol: string;
  descripcion: string;
  iniciales: string;
}

export interface PedidoItem {
  codigo: string;
  nombre?: string;
  precio?: number;
  cantidad: number;
  imagen?: string;
}

/** Pedido registrado por `ms-pedidos` (pedidos-service). */
export interface Pedido {
  id: string;
  clienteId?: number;
  clienteCorreo?: string;
  clienteNombre?: string;
  items: PedidoItem[];
  subtotal?: number;
  descuento?: number;
  porcentajeDescuento?: number;
  cupon?: string | null;
  total?: number;
  estado?: string;
  fechaCreacion?: string;
}

/** Pago emitido por `pagos-service` (capa anti-corrupción sobre el PSP). */
export interface Pago {
  id: string;
  pedidoId: string;
  monto?: number;
  moneda?: string;
  estado?: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO' | string;
  proveedor?: string;
  transaccionId?: string;
  metodoPago?: string;
  mensaje?: string;
  urlPago?: string;
  fechaCreacion?: string;
  fechaActualizacion?: string;
}
