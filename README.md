# Tienda Web (E-Commerce Wacoldo)

Desarrollo del **Frontend** de una tienda online y su respectivo sistema administrativo, migrado y estructurado con **React 19**, **Vite** y **TypeScript**, con jerarquía de privilegios liderada por **`super-admin`**, persistencia **100% reactiva** y una capa de servicios desacoplada lista para **Microservicios REST**.

## Jerarquía de Roles, Reactividad y Preparación para Microservicios

1. **Rol Maestro `super-admin` (Administrador de Administradores):**
   - Cuenta raíz: **`superadmin@duoc.cl`** / **`super123`** (RUT: `99.999.999-9`, etiqueta de rol: `super-admin`).
   - **Exclusividad en Gestión de Roles Administrativos:** Es el **único** usuario con acceso a `/admin/usuarios` y `/admin/usuario-form` para crear, editar o revocar credenciales de **`Administrador`** y **`Vendedor`**.
   - **Separación Estricta entre Roles y Clientes:** Desde el panel administrativo **no se crean clientes de compra**; `super-admin` administra exclusivamente roles internos (`Administrador` y `Vendedor`), mientras que los clientes se registran por su propia cuenta en el formulario público (`/registro`).
   - **Restricción al Resto del Personal (`Administrador` y `Vendedor`):** Se les removieron las funciones de *"Nuevo personal admin"*, creación de usuarios/clientes y acceso al mantenedor de roles. Su alcance se limita estrictamente a la gestión operativa del catálogo e inventario (`/admin` y `/admin/productos`).
   - **Vista Interna Completa Exclusiva para `super-admin`:** Solo `super-admin` puede visualizar en el Dashboard el detalle interno completo del sistema:
     - Valorización financiera del inventario y métricas globales de cuentas.
     - Estado interno de los 5 microservicios (`ms-auth-usuarios`, `ms-usuarios-roles`, `ms-catalogo-inventario`, `ms-carrito-pedidos`, `ms-contacto-mensajes`), modo de operación (`REST` vs `LocalStorage Reactivo`), URLs y timeouts.
     - Claves activas de persistencia en `localStorage` (`tienda_usuarios`, `tienda_usuario_actual`, `tienda_productos`, `tienda_carrito`, `tienda_mensajes`).
     - Nómina completa de roles internos con credenciales y cambio rápido de sesión (*"Usar"*).
     - Auditoría de solo lectura de clientes registrados en la tienda y bandeja de mensajes de contacto.

2. **Persistencia Reactiva en Tiempo Real:**
   - Al registrar o editar un `Administrador` o `Vendedor` desde `/admin/usuario-form` (como `super-admin`), los cambios se normalizan y persisten **de forma síncrona e inmediata** en `localStorage` (`tienda_usuarios`) y en el estado global de React (`AuthContext`), emitiendo eventos reactivos (`wacoldo:storage-sync` y `storage`) que actualizan todas las vistas en vivo sin recargar la página.
   - **Panel de Credenciales Reactivo en `/login`:** La vista de inicio de sesión consume en tiempo real la lista de cuentas administrativas activas (`super-admin`, `Administrador` y `Vendedor`) desde `AuthContext` para autocompletar credenciales con un clic.
   - **Asistente de RUT Chileno (Módulo 11):** Incluye cálculo y sugerencia automática del dígito verificador (`Autocompletar DV`) para agilizar el registro cumpliendo con la validación Módulo 11.
   - **Descuento Reactivo de Stock:** Al confirmar un pedido en `/carrito`, el inventario de `ProductContext` descuenta automáticamente las unidades compradas y actualiza las alertas de *Stock Crítico* en el Dashboard.

3. **Arquitectura Lista para Microservicios (`src/config/microservices.ts` y `src/services/`):**
   - Configuración centralizada de endpoints por dominio mediante variables de entorno (`.env` / `.env.example`):
     - `ms-auth-usuarios` (`VITE_AUTH_MICROSERVICE_URL`)
     - `ms-usuarios-roles` (`VITE_USERS_MICROSERVICE_URL`)
     - `ms-catalogo-inventario` (`VITE_PRODUCTS_MICROSERVICE_URL`)
     - `ms-carrito-pedidos` (`VITE_ORDERS_MICROSERVICE_URL`)
     - `ms-contacto-mensajes` (`VITE_MESSAGES_MICROSERVICE_URL`)
   - Cliente HTTP desacoplado (`src/services/httpClient.ts`) con control de timeout (`AbortController`) y *fallback* transparente al almacenamiento local reactivo mientras `VITE_ENABLE_MICROSERVICES=false`.

## Tecnologías Utilizadas

- **React 19**: Componentes funcionales, hooks (`useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`), Context API para estado global reactivo (`AuthContext`, `ProductContext`, `CartContext`, `ToastContext`).
- **TypeScript**: Tipado estático riguroso para modelos de datos (`Usuario`, `TipoUsuario`, `Producto`, `ItemCarrito`, `RespuestaMicroservicio`), validaciones y contratos de servicio.
- **Vite 8**: Servidor de desarrollo con Hot Module Replacement (HMR) y empaquetador de producción con *code-splitting* (`React.lazy` + `Suspense`).
- **React Router DOM 7**: Enrutamiento declarativo para vistas públicas, navegación protegida por rol (`ProtectedRoute`) y subrutas administrativas con `<Outlet />`.
- **Bootstrap 5 & CSS Modular**: Sistema de diseño propio en `src/styles/` (`theme.css`, `base.css`, `layout.css`, `components.css`, `pages.css`, `admin.css`) y componentes UI bajo el patrón **Composite** (`ActionGroup`, `ActionBar`).

## Estructura del Proyecto

```text
├── index.html                        # Punto de entrada de la aplicación Vite
├── .env.example                      # Variables de entorno para conexión a Microservicios
├── vite.config.ts                    # Configuración de Vite y alias @/
├── tsconfig.json                     # Configuración del compilador TypeScript
├── package.json                      # Dependencias y scripts de ejecución
├── public/                           # Archivos estáticos y multimedia (/img/...)
└── src/
    ├── main.tsx                      # Montaje de la aplicación React
    ├── App.tsx                       # Enrutador principal, lazy loading y proveedores de contexto
    ├── config/
    │   ├── navigation.ts             # Rutas de navegación pública y administrativa por rol
    │   └── microservices.ts          # Configuración de API Gateway y endpoints de microservicios
    ├── types/
    │   └── index.ts                  # Interfaces de dominio y contratos de respuesta
    ├── data/
    │   ├── index.ts                  # Punto de exportación de datos semilla
    │   ├── users.ts                  # Semilla inicial de usuarios (incluye super-admin) y tipos de rol
    │   ├── products.ts               # Semilla inicial de catálogo y categorías
    │   ├── coupons.ts                # Cupones de descuento disponibles
    │   ├── blogs.ts                  # Artículos del blog
    │   ├── images.ts                 # Catálogo de imágenes locales disponibles
    │   └── storageKeys.ts            # Claves de persistencia en Web Storage
    ├── services/
    │   ├── storage.ts                # Lectura/escritura JSON y bus de eventos reactivo (misma pestaña y multi-pestaña)
    │   ├── httpClient.ts             # Cliente HTTP con timeout y fallback para microservicios REST
    │   ├── userService.ts            # Servicio de normalización y persistencia reactiva de usuarios y sesiones
    │   ├── productService.ts         # Servicio de catálogo, inventario y sincronización con microservicio
    │   └── messages.ts               # Servicio reactivo de mensajes de contacto
    ├── utils/
    │   ├── validaciones.ts           # Reglas de negocio, RUT Módulo 11 y autocompletado de DV
    │   ├── regionesComunas.ts        # 16 regiones de Chile y sus comunas asociadas
    │   └── cn.ts                     # Utilidad para composición condicional de clases CSS
    ├── hooks/
    │   ├── useForm.ts                # Hook reactivo de formularios con referencia síncrona y foco automático en errores
    │   └── usePageTitle.ts           # Actualización dinámica del título del documento
    ├── context/
    │   ├── AuthContext.tsx           # Estado global reactivo de sesión y control de permisos exclusivos de super-admin
    │   ├── ProductContext.tsx        # Estado global reactivo de productos y descuento de stock
    │   ├── CartContext.tsx           # Estado global de carrito, cupones y totales
    │   └── ToastContext.tsx          # Sistema de notificaciones flotantes
    ├── components/
    │   ├── ProtectedRoute.tsx        # Guardián de rutas administrativas según rol activo
    │   ├── forms/                    # Bloques reutilizables de formulario (FormSection, FormGrid, RegionComunaFields)
    │   ├── layout/                   # Navbar, Footer, AdminSidebar, ScrollToTop
    │   ├── product/                  # ProductCard, ProductBadges, CatalogFilters
    │   ├── cart/                     # CartItemRow, CartSummary
    │   └── ui/                       # Componentes base y patrón Composite (ActionGroup, Button, DataTable, Field, etc.)
    ├── layouts/
    │   ├── PublicLayout.tsx          # Estructura general de la tienda pública
    │   └── AdminLayout.tsx           # Estructura del panel administrativo
    └── pages/
        ├── Home.tsx                  # Portada principal con producto destacado y novedades
        ├── Products.tsx              # Catálogo con filtro dinámico por categoría y búsqueda
        ├── ProductDetail.tsx         # Ficha de producto, selector de cantidad y relacionados
        ├── Cart.tsx                  # Carrito de compras, cupones y confirmación con descuento de stock
        ├── Login.tsx                 # Inicio de sesión con panel reactivo de roles administrativos
        ├── Register.tsx              # Registro público exclusivo para clientes de la tienda
        ├── About.tsx                 # Información de la empresa y equipo
        ├── Blogs.tsx                 # Lista de casos y noticias
        ├── BlogDetail.tsx            # Detalle de artículos
        ├── Contact.tsx               # Formulario de contacto sincronizado con el Dashboard
        └── admin/
            ├── Dashboard.tsx         # Vista operativa de catálogo + panel interno completo exclusivo para super-admin
            ├── AdminProducts.tsx     # Mantenedor de productos con alerta de stock crítico
            ├── AdminProductForm.tsx  # Formulario de creación/edición de productos
            ├── AdminUsers.tsx        # Mantenedor de roles (Administrador / Vendedor) exclusivo para super-admin
            └── AdminUserForm.tsx     # Formulario de asignación de roles administrativos exclusivo para super-admin
```

## Documentación

La documentación del proyecto (adaptada al contexto **WacoldoWeb + WacoldoApi**) está en
[`docs/listo/`](docs/listo/README.md):

| Documento | Contenido |
|---|---|
| [Anexo 1 — Instrucciones](docs/listo/Anexo_1_Instrucciones.md) | Objetivos, alcance, arquitectura, requisitos y roles |
| [Anexo 2 — Planilla de Requerimientos](docs/listo/Anexo_2_Planilla_de_Requerimientos.md) | 114 requerimientos con criterios de aceptación |
| [Anexo 3 — Ejemplo de Planilla](docs/listo/Anexo_3_Ejemplo_Planilla_de_Requerimientos.md) | Guía de redacción |
| [Anexo 4 — ERS (IEEE 830)](docs/listo/Anexo_4_ERS.md) | Especificación completa con los 9 microservicios y anexos Web/API |
| [Anexo 5 — Manual de Usuario](docs/listo/Anexo_5_Manual_de_Usuario.md) | Inicio de sesión, registro y API Gateway (con ubicación de capturas) |
| [Anexo 6 — Mockups y Diagramas](docs/listo/mockups.md) | Navegación, arquitectura, flujos de autenticación y wireframes |

## Jerarquía de Roles y Permisos

- **`super-admin` (`SuperAdmin`):**
  - Único rol autorizado para crear, editar y eliminar cuentas de **`Administrador`** y **`Vendedor`** (`/admin/usuarios` y `/admin/usuario-form`).
  - No crea usuarios de compra (`Cliente`), manteniendo la separación de responsabilidades.
  - Único rol con visibilidad del **detalle interno completo del sistema** en `/admin` (arquitectura de microservicios, claves de `localStorage`, valorización financiera del inventario, nómina completa con claves internas, auditoría de clientes y mensajes).
- **`Administrador`:**
  - Acceso operativo al Dashboard de catálogo (`/admin`) y al mantenedor de productos (`/admin/productos`, `/admin/producto-form`).
  - **Sin acceso** a creación de personal administrativo, gestión de roles ni detalles internos del sistema.
- **`Vendedor`:**
  - Acceso operativo al Dashboard de catálogo (`/admin`) y al mantenedor de productos (`/admin/productos`, `/admin/producto-form`).
  - **Sin acceso** a creación de personal administrativo, gestión de roles ni detalles internos del sistema.
- **`Cliente`:**
  - Acceso a la tienda pública y compras en `/carrito`. Se registra únicamente desde `/registro`.

## Cuentas Semilla Iniciales

- **Super-Admin (Administrador de Administradores):** `superadmin@duoc.cl` / `super123`
- **Administrador base:** `admin@duoc.cl` / `admin123`
- **Vendedor base:** `vendedor@duoc.cl` / `vende123`

## Cómo Ejecutar el Proyecto

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Iniciar servidor de desarrollo (Vite):**
   ```bash
   npm run dev
   ```

3. **Compilar para producción (TypeScript + Vite):**
   ```bash
   npm run build
   ```

4. **Ejecutar linter:**
   ```bash
   npm run lint
   ```
