import { MICROSERVICES_CONFIG } from '@/config/microservices';
import type { RespuestaMicroservicio } from '@/types';
import { establecerTokenAcceso, limpiarTokenAcceso, peticionMicroservicio } from './httpClient';

export interface RespuestaLogin {
  token: string;
  usuarioId: number;
  correo: string;
  rol: string;
  expiracionMs: number;
}

/**
 * Autentica contra el API Gateway (`POST /api/v1/auth/login`).
 * El token JWT devuelto se conserva ÚNICAMENTE en memoria.
 */
export async function loginMicroservicio(
  correo: string,
  password: string
): Promise<RespuestaMicroservicio<RespuestaLogin>> {
  const { baseUrl } = MICROSERVICES_CONFIG.servicios.auth;
  const respuesta = await peticionMicroservicio<RespuestaLogin>(`${baseUrl}/login`, {
    method: 'POST',
    body: JSON.stringify({ correo, contrasena: password }),
  });

  if (respuesta.ok && respuesta.data?.token) {
    establecerTokenAcceso(respuesta.data.token);
  } else {
    limpiarTokenAcceso();
  }

  return respuesta;
}

/** Descarta el token en memoria (logout del lado cliente). */
export function logoutLocal(): void {
  limpiarTokenAcceso();
}

/**
 * Revoca el token en el backend (`POST /api/v1/auth/logout`, público). Best-effort:
 * si el backend no responde, el cliente igual descarta el token.
 */
export async function cerrarSesionMicroservicio(token: string): Promise<void> {
  const { baseUrl } = MICROSERVICES_CONFIG.servicios.auth;
  await peticionMicroservicio(`${baseUrl}/logout`, {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}