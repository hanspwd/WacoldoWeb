import { MICROSERVICES_CONFIG } from '@/config/microservices';
import { CLAVE_ORDENES } from '@/data';
import type { ItemCarrito, OrdenCompra, RespuestaMicroservicio, ResumenCarrito } from '@/types';
import { peticionMicroservicio } from './httpClient';
import { guardarJSON, leerJSON, suscribirCambiosStorage } from './storage';

export function obtenerOrdenesAlmacenadas(): OrdenCompra[] {
  const ordenes = leerJSON<OrdenCompra[]>(CLAVE_ORDENES, []);
  return Array.isArray(ordenes) ? ordenes : [];
}

export function registrarOrdenCompra(params: {
  id?: string;
  clienteCorreo?: string;
  clienteNombre?: string;
  items: ItemCarrito[];
  resumen: ResumenCarrito;
}): OrdenCompra {
  const nuevaOrden: OrdenCompra = {
    id: params.id ?? `WS-${Date.now().toString().slice(-6)}`,
    clienteCorreo: params.clienteCorreo,
    clienteNombre: params.clienteNombre,
    items: params.items,
    subtotal: params.resumen.subtotal,
    descuento: params.resumen.descuento,
    porcentajeDescuento: params.resumen.porcentajeDescuento,
    cuponAplicado: params.resumen.cuponAplicado,
    total: params.resumen.total,
    estado: 'CONFIRMADA',
    fechaCreacion: new Date().toISOString(),
  };

  const actuales = obtenerOrdenesAlmacenadas();
  guardarJSON(CLAVE_ORDENES, [...actuales, nuevaOrden]);
  void crearOrdenMicroservicio(nuevaOrden);
  return nuevaOrden;
}

export function suscribirOrdenes(callback: (ordenes: OrdenCompra[]) => void): () => void {
  return suscribirCambiosStorage(CLAVE_ORDENES, () => {
    callback(obtenerOrdenesAlmacenadas());
  });
}

/**
 * Adaptadores REST para el Microservicio Spring Boot `ms-carrito-pedidos` (:8084).
 */
export async function crearOrdenMicroservicio(
  orden: OrdenCompra
): Promise<RespuestaMicroservicio<OrdenCompra>> {
  const { baseUrl, recursoPrincipal } = MICROSERVICES_CONFIG.servicios.pedidos;
  return peticionMicroservicio<OrdenCompra>(`${baseUrl}${recursoPrincipal}`, {
    method: 'POST',
    body: JSON.stringify(orden),
  });
}

export async function sincronizarOrdenesMicroservicio(): Promise<
  RespuestaMicroservicio<OrdenCompra[]>
> {
  const { baseUrl, recursoPrincipal } = MICROSERVICES_CONFIG.servicios.pedidos;
  return peticionMicroservicio<OrdenCompra[]>(`${baseUrl}${recursoPrincipal}`, {
    method: 'GET',
  });
}
