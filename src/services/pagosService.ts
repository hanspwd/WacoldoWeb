import { MICROSERVICES_CONFIG } from '@/config/microservices';
import type { Pago, RespuestaMicroservicio } from '@/types';
import { peticionMicroservicio } from './httpClient';

/**
 * Crea la intención de pago para un pedido (`POST /api/v1/pagos/intencion`).
 * El monto lo toma el backend desde el pedido; nunca se envía desde el cliente.
 */
export async function crearIntencionPago(
  pedidoId: string,
  metodoPago = 'tarjeta'
): Promise<RespuestaMicroservicio<Pago>> {
  const { baseUrl } = MICROSERVICES_CONFIG.servicios.pagos;
  return peticionMicroservicio<Pago>(`${baseUrl}/intencion`, {
    method: 'POST',
    body: JSON.stringify({ pedidoId, metodoPago }),
  });
}

/**
 * Simula la resolución del PSP (`POST /api/v1/pagos/webhook`).
 * aprobado=true → pedido PAGADO; aprobado=false → pedido CANCELADA + stock repuesto (Saga).
 */
export async function resolverPagoSimulado(
  transaccionId: string,
  aprobado: boolean
): Promise<RespuestaMicroservicio<Pago>> {
  const { baseUrl } = MICROSERVICES_CONFIG.servicios.pagos;
  return peticionMicroservicio<Pago>(`${baseUrl}/webhook`, {
    method: 'POST',
    body: JSON.stringify({
      transaccionId,
      aprobado,
      mensaje: aprobado ? 'Pago simulado aprobado' : 'Pago simulado rechazado',
    }),
  });
}