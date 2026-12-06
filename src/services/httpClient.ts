import { MICROSERVICES_CONFIG } from '@/config/microservices';
import type { EndpointMicroservicio } from '@/config/microservices';
import { CLAVE_SESION, CLAVE_TOKEN } from '@/data';
import type { EstadoSaludMicroservicio, RespuestaMicroservicio, Usuario } from '@/types';
import { leerJSON } from './storage';

let tokenEnMemoria: string | null = null;

export function establecerTokenAcceso(token: string | null): void {
  tokenEnMemoria = token;
}

export function obtenerTokenAcceso(): string | null {
  return tokenEnMemoria;
}

export function limpiarTokenAcceso(): void {
  tokenEnMemoria = null;
}

/**
 * Construye las cabeceras estándar para las peticiones hacia el API Gateway / Microservicios Spring Boot,
 * incluyendo token JWT (si existe) y contexto de rol activo para auditoría y autorización en el backend.
 */
function construirCabeceras(extraHeaders?: HeadersInit): HeadersInit {
  const sesion =
    leerJSON<Usuario | null>(CLAVE_SESION, null, 'session') ??
    leerJSON<Usuario | null>(CLAVE_SESION, null, 'local');
  const token = tokenEnMemoria ?? leerJSON<string | null>(CLAVE_TOKEN, null, 'local');

  const base: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  if (token) {
    base.Authorization = `Bearer ${token}`;
  }

  if (sesion?.correo) {
    base['X-Wacoldo-User-Email'] = sesion.correo;
    base['X-Wacoldo-User-Role'] = sesion.tipo;
  }

  return {
    ...base,
    ...(extraHeaders ?? {}),
  };
}

/**
 * Cliente HTTP desacoplado preparado para consumir los Microservicios Spring Boot 3.
 * Si `MICROSERVICES_CONFIG.habilitado` está en `false` o el microservicio no responde,
 * opera con fallback inmediato a la capa de persistencia reactiva local.
 */
export async function peticionMicroservicio<T>(
  url: string,
  opciones: RequestInit = {}
): Promise<RespuestaMicroservicio<T>> {
  if (!MICROSERVICES_CONFIG.habilitado) {
    return {
      ok: false,
      status: 0,
      mensaje: 'Modo local reactivo activo (microservicios Spring Boot en espera).',
      origen: 'local-storage',
    };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), MICROSERVICES_CONFIG.timeoutMs);

  try {
    const response = await fetch(url, {
      ...opciones,
      headers: construirCabeceras(opciones.headers),
      signal: controller.signal,
    });

    const raw = (await response.json().catch(() => undefined)) as
      | T
      | { data?: T; mensaje?: string; message?: string }
      | undefined;

    const esWrapper =
      raw !== undefined &&
      raw !== null &&
      typeof raw === 'object' &&
      !Array.isArray(raw) &&
      'data' in raw;

    const data = esWrapper ? (raw as { data?: T }).data : (raw as T | undefined);
    const mensaje =
      raw && typeof raw === 'object' && ('mensaje' in raw || 'message' in raw)
        ? ((raw as { mensaje?: string; message?: string }).mensaje ??
            (raw as { message?: string }).message)
        : undefined;

    if (response.status === 401) {
      tokenEnMemoria = null;
    }

    return {
      ok: response.ok,
      status: response.status,
      data,
      mensaje,
      origen: 'microservice-api',
    };
  } catch (error) {
    return {
      ok: false,
      status: 503,
      mensaje:
        error instanceof Error
          ? error.message
          : 'Error de conexión con el microservicio Spring Boot.',
      origen: 'local-storage',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Consulta el endpoint `/actuator/health` de un microservicio Spring Boot para reportar
 * su estado en tiempo real en la consola del `super-admin`.
 */
export async function verificarSaludMicroservicio(
  servicio: EndpointMicroservicio
): Promise<EstadoSaludMicroservicio> {
  const inicio = performance.now();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 2500);

  try {
    const response = await fetch(servicio.healthUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    const latenciaMs = Math.round(performance.now() - inicio);

    return {
      nombre: servicio.nombre,
      puerto: servicio.puerto,
      estado: response.ok ? 'UP' : 'DOWN',
      latenciaMs,
      verificadoEn: new Date().toISOString(),
    };
  } catch {
    return {
      nombre: servicio.nombre,
      puerto: servicio.puerto,
      estado: MICROSERVICES_CONFIG.habilitado ? 'DOWN' : 'LOCAL_REACTIVE',
      verificadoEn: new Date().toISOString(),
    };
  } finally {
    window.clearTimeout(timer);
  }
}
