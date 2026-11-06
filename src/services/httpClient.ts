import { MICROSERVICES_CONFIG } from '@/config/microservices';
import type { RespuestaMicroservicio } from '@/types';

/**
 * Cliente HTTP desacoplado preparado para consumir los futuros Microservicios REST.
 * Si `MICROSERVICES_CONFIG.habilitado` está en `false` o el microservicio no responde,
 * permite operar con fallback inmediato a la capa de persistencia reactiva local.
 */
export async function peticionMicroservicio<T>(
  url: string,
  opciones: RequestInit = {}
): Promise<RespuestaMicroservicio<T>> {
  if (!MICROSERVICES_CONFIG.habilitado) {
    return {
      ok: false,
      status: 0,
      mensaje: 'Modo local reactivo activo (microservicios deshabilitados en configuración).',
      origen: 'local-storage',
    };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), MICROSERVICES_CONFIG.timeoutMs);

  try {
    const response = await fetch(url, {
      ...opciones,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(opciones.headers ?? {}),
      },
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => undefined)) as T | undefined;

    return {
      ok: response.ok,
      status: response.status,
      data,
      origen: 'microservice-api',
    };
  } catch (error) {
    return {
      ok: false,
      status: 503,
      mensaje: error instanceof Error ? error.message : 'Error de conexión con el microservicio.',
      origen: 'local-storage',
    };
  } finally {
    window.clearTimeout(timer);
  }
}
