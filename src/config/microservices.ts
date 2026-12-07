/**
 * Configuración centralizada para la arquitectura de Microservicios con Spring Boot 3.
 *
 * Permite conmutar de forma transparente entre:
 * 1. Persistencia reactiva local (`localStorage` + EventBus reactivo) durante desarrollo sin backend levantado.
 * 2. Ecosistema de Microservicios Spring Boot 4 (API Gateway :8080 + un servicio por dominio)
 *    mediante variables de entorno de Vite (`VITE_*`).
 *
 * Nota: el frontend consume TODO a través del API Gateway `http://localhost:8080/api/v1`.
 * Los puertos directos se usan solo para health/swagger. El contrato es:
 *  - iniciosesion-service        -> /api/v1/auth        (:8086)
 *  - registro-usuarios-service   -> /api/v1/usuarios    (:8081)
 *  - catalogo-inventario-service -> /api/v1/productos   (:8087)
 *  - pedidos-service             -> /api/v1/pedidos     (:8089)  [POST /cliente]
 *  - contacto-service            -> /api/v1/contacto    (:8088)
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
  (env.VITE_API_GATEWAY_URL as string | undefined) ?? 'http://localhost:18080/api/v1';
const MICROSERVICIOS_ACTIVOS =
  String(env.VITE_ENABLE_MICROSERVICES ?? 'false').toLowerCase() === 'true';

export const MICROSERVICES_CONFIG = {
  /**
   * Cuando es `false`, todos los servicios operan de manera 100% reactiva sobre `localStorage`
   * manteniendo exactamente los mismos contratos JSON que exponen los controladores Spring Boot (`@RestController`).
   */
  habilitado: MICROSERVICIOS_ACTIVOS,
  gatewayUrl: API_GATEWAY_URL,
  gatewayPort: 18080,
  springBootVersion: '4.0.7',
  javaVersion: '21',
  timeoutMs: Number(env.VITE_API_TIMEOUT_MS ?? 8000),
  servicios: {
    auth: {
      nombre: 'iniciosesion-service',
      artifactId: 'iniciosesion-service',
      puerto: 8086,
      baseUrl:
        (env.VITE_AUTH_MICROSERVICE_URL as string | undefined) ?? `${API_GATEWAY_URL}/auth`,
      activo: MICROSERVICIOS_ACTIVOS,
      recursoPrincipal: '',
      healthUrl: 'http://localhost:18086/actuator/health',
      swaggerUrl: 'http://localhost:18086/doc/swagger-ui.html',
      baseDatos: 'iniciosesion_db',
    },
    usuarios: {
      nombre: 'registro-usuarios-service',
      artifactId: 'registro-usuarios-service',
      puerto: 8081,
      baseUrl:
        (env.VITE_USERS_MICROSERVICE_URL as string | undefined) ?? `${API_GATEWAY_URL}/usuarios`,
      activo: MICROSERVICIOS_ACTIVOS,
      recursoPrincipal: '/personal-y-clientes',
      healthUrl: 'http://localhost:18081/actuator/health',
      swaggerUrl: 'http://localhost:18081/doc/swagger-ui.html',
      baseDatos: 'usuarios_db',
    },
    productos: {
      nombre: 'catalogo-inventario-service',
      artifactId: 'catalogo-inventario-service',
      puerto: 8087,
      baseUrl:
        (env.VITE_PRODUCTS_MICROSERVICE_URL as string | undefined) ?? `${API_GATEWAY_URL}/productos`,
      activo: MICROSERVICIOS_ACTIVOS,
      recursoPrincipal: '',
      healthUrl: 'http://localhost:18087/actuator/health',
      swaggerUrl: 'http://localhost:18087/doc/swagger-ui.html',
      baseDatos: 'productos_db',
    },
    pedidos: {
      nombre: 'pedidos-service',
      artifactId: 'pedidos-service',
      puerto: 8089,
      baseUrl:
        (env.VITE_ORDERS_MICROSERVICE_URL as string | undefined) ?? `${API_GATEWAY_URL}/pedidos`,
      activo: MICROSERVICIOS_ACTIVOS,
      recursoPrincipal: '/cliente',
      healthUrl: 'http://localhost:18089/actuator/health',
      swaggerUrl: 'http://localhost:18089/doc/swagger-ui.html',
      baseDatos: 'pedidos_db',
    },
    contacto: {
      nombre: 'contacto-service',
      artifactId: 'contacto-service',
      puerto: 8088,
      baseUrl:
        (env.VITE_MESSAGES_MICROSERVICE_URL as string | undefined) ?? `${API_GATEWAY_URL}/contacto`,
      activo: MICROSERVICIOS_ACTIVOS,
      recursoPrincipal: '/mensajes',
      healthUrl: 'http://localhost:18088/actuator/health',
      swaggerUrl: 'http://localhost:18088/doc/swagger-ui.html',
      baseDatos: 'contacto_db',
    },
    pagos: {
      nombre: 'pagos-service',
      artifactId: 'pagos-service',
      puerto: 8085,
      baseUrl:
        (env.VITE_PAYMENTS_MICROSERVICE_URL as string | undefined) ?? `${API_GATEWAY_URL}/pagos`,
      activo: MICROSERVICIOS_ACTIVOS,
      recursoPrincipal: '',
      healthUrl: 'http://localhost:18085/actuator/health',
      swaggerUrl: 'http://localhost:18085/doc/swagger-ui.html',
      baseDatos: 'pagos_db',
    },
  } satisfies Record<string, EndpointMicroservicio>,
} as const;
