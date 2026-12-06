import { MICROSERVICES_CONFIG } from '@/config/microservices';
import { CLAVE_SESION, CLAVE_TOKEN, CLAVE_USUARIOS, TIPOS_USUARIO, usuariosIniciales } from '@/data';
import type { AuthTokenResponse, RespuestaMicroservicio, TipoUsuario, Usuario } from '@/types';
import { formatearRut, limpiarRut } from '@/utils/validaciones';
import { peticionMicroservicio } from './httpClient';
import { eliminarClave, guardarJSON, leerJSON } from './storage';

/**
 * Normaliza los campos de un usuario para asegurar consistencia entre el formulario
 * público de registro, el mantenedor de roles (Super-Admin) y los microservicios Spring Boot.
 */
export function normalizarUsuario(usuario: Usuario): Usuario {
  const rutBase = usuario.rut || usuario.run || '';
  const runLimpio = limpiarRut(rutBase);
  const rutFormateado = runLimpio.length >= 2 ? formatearRut(runLimpio) : rutBase.trim();
  const correoLimpio = String(usuario.correo ?? '').trim().toLowerCase();
  const tipoValido: TipoUsuario = TIPOS_USUARIO.includes(usuario.tipo)
    ? usuario.tipo
    : 'Cliente';

  return {
    ...usuario,
    id: usuario.id ?? `USR-${runLimpio || correoLimpio}`,
    run: runLimpio || rutBase.trim(),
    rut: rutFormateado || runLimpio,
    nombre: String(usuario.nombre ?? '').trim(),
    apellidos: String(usuario.apellidos ?? '').trim(),
    correo: correoLimpio,
    password: String(usuario.password ?? ''),
    telefono: String(usuario.telefono ?? '').trim(),
    fechaNacimiento: String(usuario.fechaNacimiento ?? '').trim(),
    tipo: tipoValido,
    region: String(usuario.region ?? '').trim(),
    comuna: String(usuario.comuna ?? '').trim(),
    direccion: String(usuario.direccion ?? '').trim(),
    creadoEn: usuario.creadoEn ?? new Date().toISOString(),
    actualizadoEn: usuario.actualizadoEn ?? new Date().toISOString(),
  };
}

/**
 * Obtiene la lista reactiva de usuarios desde almacenamiento local, garantizando que la
 * cuenta maestra `super-admin` (`superadmin@duoc.cl`) siempre exista y que todas las cuentas
 * estén normalizadas.
 */
export function obtenerUsuariosAlmacenados(): Usuario[] {
  const semillaNormalizada = usuariosIniciales.map(normalizarUsuario);
  const guardados = leerJSON<Usuario[] | null>(CLAVE_USUARIOS, null);

  if (!Array.isArray(guardados) || guardados.length === 0) {
    guardarJSON(CLAVE_USUARIOS, semillaNormalizada);
    return semillaNormalizada;
  }

  const semillaPorCorreo = new Map<string, Usuario>(
    semillaNormalizada.map((base) => [base.correo.toLowerCase(), base])
  );

  const mapaPorCorreo = new Map<string, Usuario>();

  const superAdminSeed = semillaNormalizada.find((u) => u.tipo === 'SuperAdmin');
  if (superAdminSeed) {
    mapaPorCorreo.set(superAdminSeed.correo.toLowerCase(), superAdminSeed);
  }

  for (const item of guardados) {
    if (!item || typeof item.correo !== 'string' || !item.correo.trim()) continue;
    const normalizado = normalizarUsuario(item);
    const base = semillaPorCorreo.get(normalizado.correo);
    mapaPorCorreo.set(normalizado.correo, {
      ...base,
      ...normalizado,
      password: normalizado.password || base?.password || '',
    });
  }

  if (mapaPorCorreo.size === 0) {
    guardarJSON(CLAVE_USUARIOS, semillaNormalizada);
    return semillaNormalizada;
  }

  const resultado = Array.from(mapaPorCorreo.values());
  if (!guardados.some((u) => u?.correo?.toLowerCase() === superAdminSeed?.correo.toLowerCase())) {
    guardarJSON(CLAVE_USUARIOS, resultado);
  }

  return resultado;
}

/**
 * Persiste de forma inmediata y síncrona la nómina completa de usuarios en `localStorage`,
 * disparando el evento reactivo para que todas las vistas se actualicen al instante.
 */
export function persistirUsuarios(lista: Usuario[]): Usuario[] {
  const normalizados = lista.map(normalizarUsuario);
  guardarJSON(CLAVE_USUARIOS, normalizados);
  return normalizados;
}

export function obtenerSesionAlmacenada(): Usuario | null {
  const sesion =
    leerJSON<Usuario | null>(CLAVE_SESION, null, 'session') ??
    leerJSON<Usuario | null>(CLAVE_SESION, null, 'local');

  return sesion && sesion.correo ? normalizarUsuario(sesion) : null;
}

export function persistirSesionUsuario(usuario: Usuario, token?: string): Usuario {
  const normalizado = normalizarUsuario(usuario);
  guardarJSON(CLAVE_SESION, normalizado, 'local');
  guardarJSON(CLAVE_SESION, normalizado, 'session');
  if (token) {
    guardarJSON(CLAVE_TOKEN, token, 'local');
  }
  return normalizado;
}

export function limpiarSesionUsuario(): void {
  eliminarClave(CLAVE_SESION, 'local');
  eliminarClave(CLAVE_SESION, 'session');
  eliminarClave(CLAVE_TOKEN, 'local');
}

/**
 * Adaptadores asíncronos conectados con los Microservicios Spring Boot (`ms-auth-usuarios` y `ms-usuarios-roles`).
 */
export async function autenticarUsuarioMicroservicio(
  correo: string,
  password: string
): Promise<RespuestaMicroservicio<AuthTokenResponse>> {
  const { baseUrl } = MICROSERVICES_CONFIG.servicios.auth;
  return peticionMicroservicio<AuthTokenResponse>(`${baseUrl}/login`, {
    method: 'POST',
    body: JSON.stringify({ correo: correo.trim().toLowerCase(), password }),
  });
}

export async function sincronizarUsuariosMicroservicio(): Promise<
  RespuestaMicroservicio<Usuario[]>
> {
  const { baseUrl, recursoPrincipal } = MICROSERVICES_CONFIG.servicios.usuarios;
  return peticionMicroservicio<Usuario[]>(`${baseUrl}${recursoPrincipal}`, {
    method: 'GET',
  });
}

function mapearTipoARol(tipo?: string): string {
  switch (tipo) {
    case 'SuperAdmin':
      return 'SUPER_ADMIN';
    case 'Administrador':
      return 'ADMIN';
    case 'Vendedor':
      return 'VENDEDOR';
    default:
      return 'CLIENTE';
  }
}

export async function guardarUsuarioMicroservicio(
  usuario: Usuario,
  enEdicion: boolean
): Promise<RespuestaMicroservicio<Usuario>> {
  const { baseUrl } = MICROSERVICES_CONFIG.servicios.usuarios;

  const perfil = {
    run: usuario.run,
    nombre: usuario.nombre,
    apellidos: usuario.apellidos ?? '',
    correo: usuario.correo,
    telefono: usuario.telefono ?? '',
    fechaNacimiento: usuario.fechaNacimiento ?? '',
    region: usuario.region ?? '',
    comuna: usuario.comuna ?? '',
    direccion: usuario.direccion ?? '',
  };

  if (enEdicion) {
    // Edición por correo (contrato de la API: PUT /api/v1/usuarios/por-correo/{correo}).
    const endpoint = `${baseUrl}/por-correo/${encodeURIComponent(usuario.correo)}`;
    return peticionMicroservicio<Usuario>(endpoint, {
      method: 'PUT',
      body: JSON.stringify({ ...perfil, rol: mapearTipoARol(usuario.tipo) }),
    });
  }

  // Alta: contrato POST /api/v1/usuarios/registro
  return peticionMicroservicio<Usuario>(`${baseUrl}/registro`, {
    method: 'POST',
    body: JSON.stringify({
      ...perfil,
      contrasenaInicial: usuario.password ?? '',
      rol: mapearTipoARol(usuario.tipo),
    }),
  });
}

export interface RespuestaLoginMicroservicio {
  token: string;
  usuarioId: number;
  correo: string;
  rol: string;
  expiracionMs?: number;
}

/**
 * Autenticación contra ms-auth (`POST /api/v1/auth/login`).
 * Devuelve el token JWT y el rol del usuario autenticado.
 */
export async function autenticarMicroservicio(
  correo: string,
  password: string
): Promise<RespuestaMicroservicio<RespuestaLoginMicroservicio>> {
  const { baseUrl } = MICROSERVICES_CONFIG.servicios.auth;
  return peticionMicroservicio<RespuestaLoginMicroservicio>(`${baseUrl}/login`, {
    method: 'POST',
    body: JSON.stringify({ correo, contrasena: password }),
  });
}

export async function eliminarUsuarioMicroservicio(
  correo: string
): Promise<RespuestaMicroservicio<void>> {
  const { baseUrl, recursoPrincipal } = MICROSERVICES_CONFIG.servicios.usuarios;
  return peticionMicroservicio<void>(
    `${baseUrl}${recursoPrincipal}/${encodeURIComponent(correo.trim().toLowerCase())}`,
    {
      method: 'DELETE',
    }
  );
}
