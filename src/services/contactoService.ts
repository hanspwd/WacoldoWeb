import { MICROSERVICES_CONFIG } from '@/config/microservices';
import type { MensajeContacto, RespuestaMicroservicio } from '@/types';
import { peticionMicroservicio } from './httpClient';

/**
 * Sincroniza un mensaje del formulario público de contacto con ms-contacto-mensajes
 * (`POST /api/v1/contacto/mensajes`).
 */
export async function enviarMensajeContactoMicroservicio(
  datos: Omit<MensajeContacto, 'id' | 'fecha'>
): Promise<RespuestaMicroservicio<MensajeContacto>> {
  const { baseUrl } = MICROSERVICES_CONFIG.servicios.contacto;
  const texto = datos.comentario ?? datos.contenido ?? '';

  return peticionMicroservicio<MensajeContacto>(`${baseUrl}/mensajes`, {
    method: 'POST',
    body: JSON.stringify({
      nombre: datos.nombre,
      correo: datos.correo,
      comentario: texto,
      contenido: texto,
    }),
  });
}

/** Lista los mensajes de contacto registrados en ms-contacto-mensajes. */
export async function sincronizarMensajesContactoMicroservicio(): Promise<
  RespuestaMicroservicio<MensajeContacto[]>
> {
  const { baseUrl, recursoPrincipal } = MICROSERVICES_CONFIG.servicios.contacto;
  return peticionMicroservicio<MensajeContacto[]>(`${baseUrl}${recursoPrincipal}`, {
    method: 'GET',
  });
}
