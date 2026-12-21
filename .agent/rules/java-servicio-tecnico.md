# Reglas del Proyecto: Servicio Técnico (Java 21 + Spring Boot 3 + React + Vite)

## Stack
- **Backend:** Java 21, Spring Boot 3, Spring Data JPA, MySQL 8, Spring Security stateless con JWT, OpenPDF para generación de PDF.
- **Frontend:** React 18 + Vite + Tailwind CSS + React Router + Axios.
- **Base de datos:** MySQL 8 en `localhost:3306/servicio_tecnico`.
- **Puerto backend:** `8888`.
- **Puerto frontend:** `3001`.
- **CORS:** Habilitado para `http://localhost:3001` y `http://localhost:5173`.

## Seguridad
- Roles: `ROLE_ADMIN`, `ROLE_RECEPCION`, `ROLE_TECNICO`.
- Contraseñas hasheadas con `BCryptPasswordEncoder`.
- Credenciales por defecto en `application-local.properties` o variables de entorno.
- JWT stateless con `Authorization: Bearer <token>`.
- Endpoint auth: `POST /api/auth/login`.

## Inventario
- El consumo de repuestos en órdenes debe ser `@Transactional`.
- Validar stock disponible antes de consumir.
- Rechazar con error `409 Conflict` si el stock no alcanza.

## Proformas
- Módulo de cotización previa asociado a una orden de servicio.
- Detalle de mano de obra, repuestos cotizados, IVA configurable (`15%` por defecto).
- Validez en días.
- Estados: `BORRADOR`, `ENVIADA`, `APROBADA`, `RECHAZADA`.
- Al aprobar una proforma, trasladar ítems a la orden activa descontando stock de forma transaccional.

## PDFs (OpenPDF)
1. `GET /api/ordenes/{id}/pdf` — Comprobante de recepción, formato A5, `Content-Disposition: inline`.
2. `GET /api/proformas/{id}/pdf` — Documento formal de proforma/cotización, formato A4 con desglose de precios, IVA, totales y validez, `Content-Disposition: inline`.

## Frontend SPA
- React + Vite en puerto `3001` (`host: true` para acceso desde localhost y host).
- React Router + Axios apuntando a `http://localhost:8888/api`.
- Interceptor JWT para todas las peticiones autenticadas.
- Protección de rutas por rol (`ROLE_ADMIN`, `ROLE_RECEPCION`, `ROLE_TECNICO`).
- Descarga/vista de PDFs mediante petición autenticada (`Blob` + `URL.createObjectURL`).
- Pantalla de Login con botones rápidos de autocompletado para los 3 roles en local.
- Vistas: Tablero de Órdenes, Registro de Recepción, Gestión de Inventario, Constructor/Vista de Proformas, botones para abrir ambos PDFs en nueva pestaña.

## Base de datos y Entidades
- Entidades JPA: `Usuario`, `Repuesto`, `OrdenServicio`, `OrdenRepuesto`, `Proforma`, `ProformaDetalle`.
- `CommandLineRunner` que cree usuarios de prueba si la base está vacía:
  - `admin@taller.local` / `admin123` (ROLE_ADMIN)
  - `recepcion@taller.local` / `admin123` (ROLE_RECEPCION)
  - `tecnico@taller.local` / `admin123` (ROLE_TECNICO)
- Algunos repuestos de ejemplo.

## Manejo de errores
- `@RestControllerAdvice` global con respuestas JSON limpias para `401`, `403`, `404`, `409`.

## Arranque local
- `docker-compose.yml` para levantar MySQL 8 con volumen local.
- Backend: `mvn spring-boot:run` (perfil `local`).
- Frontend: `npm run dev` (puerto `3001`).
- `.env.example` con variables de entorno de ejemplo.
