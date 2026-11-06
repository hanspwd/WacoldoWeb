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

export interface MensajeContacto {
  id?: string;
  nombre: string;
  correo: string;
  comentario?: string;
  contenido?: string;
  fecha: string;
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
