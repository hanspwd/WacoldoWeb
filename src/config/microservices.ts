/**
 * Configuración centralizada para la arquitectura orientada a Microservicios.
 *
 * Permite conmutar de forma transparente entre:
 * 1. Persistencia reactiva local (`localStorage` + eventos reactivos en vivo) durante desarrollo sin backend.
 * 2. Microservicios REST independientes (Auth, Usuarios, Catálogo, Carrito/Pedidos, Contacto)
 *    mediante variables de entorno de Vite (`VITE_*`).
 *
 * Nota: WacoldoApi expone cada dominio directamente (no hay API Gateway). El contrato real es:
 *  - ms-auth                -> /api/v1/auth
 *  - ms-usuarios-roles      -> /api/v1/usuarios
 *  - ms-catalogo-inventario -> /api/v1/productos
 *  - ms-carrito-pedidos     -> /api/v1/pedidos
 *  - ms-contacto-mensajes   -> /api/v1/contacto
 */

export interface EndpointMicroservicio {
  nombre: string;
  baseUrl: string;
  activo: boolean;
  recursoPrincipal: string;
}

const env = import.meta.env ?? {};

const MICROSERVICIOS_ACTIVOS = String(env.VITE_ENABLE_MICROSERVICES ?? 'false').toLowerCase() === 'true';
const API_GATEWAY_URL = (env.VITE_API_GATEWAY_URL as string | undefined) ?? 'http://localhost:8080/api/v1';

export const MICROSERVICES_CONFIG = {
  /**
   * Cuando es `false`, todos los servicios operan de manera 100% reactiva sobre `localStorage`
   * manteniendo exactamente los mismos contratos de datos que consumirá el backend.
   */
  habilitado: MICROSERVICIOS_ACTIVOS,
  gatewayUrl: API_GATEWAY_URL,
  timeoutMs: Number(env.VITE_API_TIMEOUT_MS ?? 8000),
  servicios: {
    auth: {
      nombre: 'ms-auth',
      baseUrl: (env.VITE_AUTH_MICROSERVICE_URL as string | undefined) ?? `${API_GATEWAY_URL}/auth`,
      activo: MICROSERVICIOS_ACTIVOS,
      recursoPrincipal: '',
    },
    usuarios: {
      nombre: 'ms-usuarios-roles',
      baseUrl: (env.VITE_USERS_MICROSERVICE_URL as string | undefined) ?? `${API_GATEWAY_URL}/usuarios`,
      activo: MICROSERVICIOS_ACTIVOS,
      recursoPrincipal: '/personal-y-clientes',
    },
    productos: {
      nombre: 'ms-catalogo-inventario',
      baseUrl: (env.VITE_PRODUCTS_MICROSERVICE_URL as string | undefined) ?? `${API_GATEWAY_URL}/productos`,
      activo: MICROSERVICIOS_ACTIVOS,
      recursoPrincipal: '',
    },
    pedidos: {
      nombre: 'ms-carrito-pedidos',
      baseUrl: (env.VITE_ORDERS_MICROSERVICE_URL as string | undefined) ?? `${API_GATEWAY_URL}/pedidos`,
      activo: MICROSERVICIOS_ACTIVOS,
      recursoPrincipal: '/cliente',
    },
    contacto: {
      nombre: 'ms-contacto-mensajes',
      baseUrl: (env.VITE_MESSAGES_MICROSERVICE_URL as string | undefined) ?? `${API_GATEWAY_URL}/contacto`,
      activo: MICROSERVICIOS_ACTIVOS,
      recursoPrincipal: '/mensajes',
    },
  } satisfies Record<string, EndpointMicroservicio>,
} as const;
