import { MICROSERVICES_CONFIG } from '@/config/microservices';
import { CLAVE_CATALOGO, productosIniciales } from '@/data';
import type { Producto, RespuestaMicroservicio } from '@/types';
import { peticionMicroservicio } from './httpClient';
import { guardarJSON, leerJSON } from './storage';

export function normalizarProducto(producto: Producto): Producto {
  return {
    ...producto,
    codigo: String(producto.codigo ?? '').trim(),
    nombre: String(producto.nombre ?? '').trim(),
    descripcion: String(producto.descripcion ?? '').trim(),
    precio: Number(producto.precio ?? 0),
    stock: Math.max(0, Number.parseInt(String(producto.stock ?? 0), 10) || 0),
    stockCritico: Math.max(0, Number.parseInt(String(producto.stockCritico ?? 0), 10) || 0),
    categoria: String(producto.categoria ?? '').trim(),
    imagen: String(producto.imagen ?? '').trim(),
    actualizadoEn: producto.actualizadoEn ?? new Date().toISOString(),
  };
}

export function obtenerProductosAlmacenados(): Producto[] {
  const semilla = productosIniciales.map(normalizarProducto);
  const guardados = leerJSON<Producto[] | null>(CLAVE_CATALOGO, null);

  if (!Array.isArray(guardados) || guardados.length === 0) {
    guardarJSON(CLAVE_CATALOGO, semilla);
    return semilla;
  }

  return guardados.map(normalizarProducto);
}

export function persistirProductos(productos: Producto[]): Producto[] {
  const normalizados = productos.map(normalizarProducto);
  guardarJSON(CLAVE_CATALOGO, normalizados);
  return normalizados;
}

export async function sincronizarProductosMicroservicio(): Promise<
  RespuestaMicroservicio<Producto[]>
> {
  const { baseUrl, recursoPrincipal } = MICROSERVICES_CONFIG.servicios.productos;
  return peticionMicroservicio<Producto[]>(`${baseUrl}${recursoPrincipal}`, {
    method: 'GET',
  });
}
