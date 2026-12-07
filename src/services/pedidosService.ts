import { MICROSERVICES_CONFIG } from '@/config/microservices';
import type { Pedido, RespuestaMicroservicio } from '@/types';
import { peticionMicroservicio } from './httpClient';

export interface ItemPedidoPayload {
  codigo: string;
  cantidad: number;
}

export interface CrearPedidoOpciones {
  cupon?: string | null;
  clienteCorreo?: string;
  clienteNombre?: string;
}

/**
 * Crea un pedido contra `pedidos-service` (`POST /api/v1/pedidos/cliente`).
 *
 * Solo se envían `codigo` y `cantidad`: el microservicio recalcula el precio y el
 * stock autoritativos contra el catálogo. Nunca se confía en el precio del navegador.
 */
export async function crearPedidoMicroservicio(
  items: ItemPedidoPayload[],
  opciones: CrearPedidoOpciones = {}
): Promise<RespuestaMicroservicio<Pedido>> {
  const { baseUrl } = MICROSERVICES_CONFIG.servicios.pedidos;
  return peticionMicroservicio<Pedido>(`${baseUrl}/cliente`, {
    method: 'POST',
    body: JSON.stringify({
      items,
      cupon: opciones.cupon ?? null,
      clienteCorreo: opciones.clienteCorreo,
      clienteNombre: opciones.clienteNombre,
    }),
  });
}

/** Lista los pedidos del usuario autenticado (`GET /api/v1/pedidos/cliente`). */
export async function sincronizarPedidosClienteMicroservicio(): Promise<
  RespuestaMicroservicio<Pedido[]>
> {
  const { baseUrl, recursoPrincipal } = MICROSERVICES_CONFIG.servicios.pedidos;
  return peticionMicroservicio<Pedido[]>(`${baseUrl}${recursoPrincipal}`, {
    method: 'GET',
  });
}
