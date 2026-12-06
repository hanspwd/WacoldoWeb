/**
 * Configuración centralizada para la arquitectura de Microservicios con Spring Boot 3.
 *
 * Permite conmutar de forma transparente entre:
 * 1. Persistencia reactiva local (`localStorage` + EventBus reactivo) durante desarrollo sin backend levantado.
 * 2. Ecosistema de Microservicios Spring Boot 3 (API Gateway :8080 + 5 microservicios independientes :8081-:8085)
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
  artifactId: string;
  puerto: number;
  baseUrl: string;
  activo: boolean;
  recursoPrincipal: string;
  healthUrl: string;
  swaggerUrl: string;
  baseDatos: string;
}

const env = import.meta.env ?? {};

const API_GATEWAY_URL =
  (env.VITE_API_GATEWAY_URL as string | undefined) ?? 'http://localhost:8080/api/v1';
const MICROSERVICIOS_ACTIVOS =
  String(env.VITE_ENABLE_MICROSERVICES ?? 'false').toLowerCase() === 'true';

export const MICROSERVICES_CONFIG = {
  /**
   * Cuando es `false`, todos los servicios operan de manera 100% reactiva sobre `localStorage`
   * manteniendo exactamente los mismos contratos JSON que exponen los controladores Spring Boot (`@RestController`).
   */
  habilitado: MICROSERVICIOS_ACTIVOS,
  gatewayUrl: API_GATEWAY_URL,
  gatewayPort: 8080,
  springBootVersion: '3.4.3',
  javaVersion: '21',
  timeoutMs: Number(env.VITE_API_TIMEOUT_MS ?? 8000),
  servicios: {
    auth: {
      nombre: 'ms-auth-usuarios',
      artifactId: 'ms-auth-usuarios',
      puerto: 8081,
      baseUrl:
        (env.VITE_AUTH_MICROSERVICE_URL as string | undefined) ?? `${API_GATEWAY_URL}/auth`,
      activo: MICROSERVICIOS_ACTIVOS,
      recursoPrincipal: '/usuarios',
      healthUrl: 'http://localhost:8081/actuator/health',
      swaggerUrl: 'http://localhost:8081/swagger-ui.html',
      baseDatos: 'wacoldo_auth_db',
    },
    usuarios: {
      nombre: 'ms-usuarios-roles',
      artifactId: 'ms-usuarios-roles',
      puerto: 8082,
      baseUrl:
        (env.VITE_USERS_MICROSERVICE_URL as string | undefined) ?? `${API_GATEWAY_URL}/usuarios`,
      activo: MICROSERVICIOS_ACTIVOS,
      recursoPrincipal: '/personal-y-clientes',
      healthUrl: 'http://localhost:8082/actuator/health',
      swaggerUrl: 'http://localhost:8082/swagger-ui.html',
      baseDatos: 'wacoldo_users_db',
    },
    productos: {
      nombre: 'ms-catalogo-inventario',
      artifactId: 'ms-catalogo-inventario',
      puerto: 8083,
      baseUrl:
        (env.VITE_PRODUCTS_MICROSERVICE_URL as string | undefined) ??
        `${API_GATEWAY_URL}/productos`,
      activo: MICROSERVICIOS_ACTIVOS,
      recursoPrincipal: '/catalogo',
      healthUrl: 'http://localhost:8083/actuator/health',
      swaggerUrl: 'http://localhost:8083/swagger-ui.html',
      baseDatos: 'wacoldo_catalog_db',
    },
    pedidos: {
      nombre: 'ms-carrito-pedidos',
      artifactId: 'ms-carrito-pedidos',
      puerto: 8084,
      baseUrl:
        (env.VITE_ORDERS_MICROSERVICE_URL as string | undefined) ?? `${API_GATEWAY_URL}/pedidos`,
      activo: MICROSERVICIOS_ACTIVOS,
      recursoPrincipal: '/ordenes',
      healthUrl: 'http://localhost:8084/actuator/health',
      swaggerUrl: 'http://localhost:8084/swagger-ui.html',
      baseDatos: 'wacoldo_orders_db',
    },
    contacto: {
      nombre: 'ms-contacto-mensajes',
      artifactId: 'ms-contacto-mensajes',
      puerto: 8085,
      baseUrl:
        (env.VITE_MESSAGES_MICROSERVICE_URL as string | undefined) ?? `${API_GATEWAY_URL}/contacto`,
      activo: MICROSERVICIOS_ACTIVOS,
      recursoPrincipal: '/mensajes',
      healthUrl: 'http://localhost:8085/actuator/health',
      swaggerUrl: 'http://localhost:8085/swagger-ui.html',
      baseDatos: 'wacoldo_contact_db',
    },
  } satisfies Record<string, EndpointMicroservicio>,
} as const;
