# Tienda Web (E-Commerce Wacoldo)

Desarrollo del **Frontend** de una tienda online y su respectivo sistema administrativo, migrado y estructurado con **React 19**, **Vite** y **TypeScript**, con persistencia **100% reactiva** y una capa de servicios desacoplada lista para **Microservicios REST**.

## Novedades de Reactividad y Preparación para Microservicios

1. **Registro y Persistencia Reactiva de Personal Administrativo (`Administrador` / `Vendedor`) y Clientes:**
   - Al crear o editar usuarios desde el mantenedor administrativo (`/admin/usuario-form`) o desde el formulario público de registro (`/registro`), los cambios se normalizan y persisten **de forma síncrona e inmediata** en `localStorage` (`tienda_usuarios`) y en el estado global de React (`AuthContext`), emitiendo eventos reactivos (`wacoldo:storage-sync` y `storage`) que actualizan todas las vistas en vivo sin recargar la página.
   - **Panel de Credenciales Reactivo en `/login`:** La vista de inicio de sesión consume en tiempo real la lista de cuentas activas (`personalAdministrativo` y `clientes`) desde `AuthContext`. Cualquier nuevo `Administrador` o `Vendedor` registrado aparece inmediatamente disponible para iniciar sesión o autocompletar sus credenciales con un clic.
   - **Cambio Rápido de Sesión ("Usar cuenta"):** Desde `/admin/usuarios`, el administrador puede probar el acceso y los permisos de cualquier cuenta recién creada con un solo clic, o activar la casilla *"Iniciar sesión automáticamente con esta cuenta al guardar"* en el formulario de creación.
   - **Asistente de RUT Chileno (Módulo 11):** Incluye cálculo y sugerencia automática del dígito verificador (`Autocompletar DV`) para agilizar las pruebas de registro cumpliendo estrictamente con la validación Módulo 11.
   - **Descuento Reactivo de Stock:** Al confirmar un pedido en `/carrito`, el inventario de `ProductContext` descuenta automáticamente las unidades compradas y actualiza las alertas de *Stock Crítico* en el Dashboard.

2. **Arquitectura Lista para Microservicios (`src/config/microservices.ts` y `src/services/`):**
   - Configuración centralizada de endpoints por dominio mediante variables de entorno (`.env` / `.env.example`):
     - `ms-auth-usuarios` (`VITE_AUTH_MICROSERVICE_URL`)
     - `ms-usuarios-roles` (`VITE_USERS_MICROSERVICE_URL`)
     - `ms-catalogo-inventario` (`VITE_PRODUCTS_MICROSERVICE_URL`)
     - `ms-carrito-pedidos` (`VITE_ORDERS_MICROSERVICE_URL`)
     - `ms-contacto-mensajes` (`VITE_MESSAGES_MICROSERVICE_URL`)
   - Cliente HTTP desacoplado (`src/services/httpClient.ts`) con control de timeout (`AbortController`) y *fallback* transparente al almacenamiento local reactivo mientras `VITE_ENABLE_MICROSERVICES=false`.

## Tecnologías Utilizadas

- **React 19**: Componentes funcionales, hooks (`useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`), Context API para estado global reactivo (`AuthContext`, `ProductContext`, `CartContext`, `ToastContext`).
- **TypeScript**: Tipado estático riguroso para modelos de datos (`Usuario`, `Producto`, `ItemCarrito`, `RespuestaMicroservicio`), validaciones y contratos de servicio.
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
    │   ├── users.ts                  # Semilla inicial de usuarios y tipos de rol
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
    │   ├── AuthContext.tsx           # Estado global reactivo de sesión, login, registro y mantenedor de personal/usuarios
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
        ├── Login.tsx                 # Inicio de sesión con panel reactivo de cuentas administrativas y clientes
        ├── Register.tsx              # Registro reactivo de clientes y personal administrativo con validador RUT
        ├── About.tsx                 # Información de la empresa y equipo
        ├── Blogs.tsx                 # Lista de casos y noticias
        ├── BlogDetail.tsx            # Detalle de artículos
        ├── Contact.tsx               # Formulario de contacto sincronizado con el Dashboard
        └── admin/
            ├── Dashboard.tsx         # Estadísticas en vivo, nómina de personal administrativo, mensajes y stock crítico
            ├── AdminProducts.tsx     # Mantenedor de productos con alerta de stock crítico
            ├── AdminProductForm.tsx  # Formulario de creación/edición de productos
            ├── AdminUsers.tsx        # Mantenedor de usuarios con filtros por rol y botón "Usar cuenta"
            └── AdminUserForm.tsx     # Formulario de creación/edición de personal administrativo y clientes
```

## Reglas de Negocio y Validaciones (TypeScript)

- **Identidad (RUT / RUN chileno):** Validación completa según el algoritmo Módulo 11 para el cálculo del dígito verificador (`0-9` y `K`). Admite formatos con puntos y guion (`12.345.678-5`), con guion (`12345678-5`) y continuos (`123456785`), con autoformateo al salir del campo (`blur`), botón de autocompletado de dígito verificador (`Autocompletar DV`) y validación de unicidad.
- **Correos Electrónicos:** Requeridos, máx. 100 caracteres y solo dominios institucionales/comerciales permitidos: `@duoc.cl`, `@profesor.duoc.cl` y `@gmail.com`.
- **Contraseñas:** Requeridas, entre 4 y 10 caracteres, con confirmación coincidente.
- **Productos:** Código mín. 3, nombre máx. 100, descripción opcional máx. 500, precio positivo con decimales (`0 = Gratis`), stock entero positivo y alerta dinámica de *Stock Crítico*.
- **Usuarios y Personal Administrativo:** Nombre máx. 50, apellidos máx. 100, dirección máx. 300, rol (`Administrador` / `Vendedor` / `Cliente`) y selectores dinámicos de Región y Comuna.
- **Roles:**
  - `Administrador`: Acceso total (Dashboard, Productos y Usuarios).
  - `Vendedor`: Acceso administrativo comercial (Dashboard y Productos).
  - `Cliente`: Acceso a la tienda pública.

## Cuentas Semilla Iniciales (y Creación Reactiva)

- **Administrador base:** `admin@duoc.cl` / `admin123`
- **Vendedor base:** `vendedor@duoc.cl` / `vende123`
- **Nuevas cuentas administrativas o clientes:** Cualquier cuenta registrada en `/registro` o en `/admin/usuario-form` queda persistida de inmediato en `localStorage` (`tienda_usuarios`) y aparece automáticamente listada en el panel de acceso rápido de `/login` y en el Dashboard administrativo.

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
