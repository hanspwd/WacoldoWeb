# 🚀 Cómo iniciar la Web (WacoldoWeb)

> 📘 Guía **completa** (backend + web, Linux y **Windows**, monitoreo y troubleshooting) en el repo
> hermano: **`../WacoldoApi/COMO_INICIAR.md`**.

## Requisitos
- **Docker encendido** (Windows: **Docker Desktop** con WSL 2 “Engine running”; Linux: `sudo systemctl start docker`).
- **Backend ya levantado** (ver `../WacoldoApi/COMO_INICIAR.md`) → API Gateway en http://localhost:18080.

## Levantar la web con Docker (no necesitas Node en el host)
```bash
cd WacoldoWeb
docker compose up --build
```
Abrir en el navegador: **http://localhost:18000**

## Modo desarrollo (solo si tienes Node 22 LTS + npm)
```bash
cd WacoldoWeb
npm install
npm run dev        # http://localhost:3000 (hot-reload)
```

## Configuración (`.env`)
```dotenv
VITE_ENABLE_MICROSERVICES=true
VITE_API_GATEWAY_URL=http://localhost:18080/api/v1
```

## Apagar
```bash
docker compose down
```

## Notas
- La SPA llama **al gateway (:8080) desde el navegador**; el backend debe estar arriba para que
  funcionen login, catálogo, pedidos y pago simulado.
- Puertos, health, Swagger, cuentas seed y problemas comunes → ver la guía completa:
  **`../WacoldoApi/COMO_INICIAR.md`**.