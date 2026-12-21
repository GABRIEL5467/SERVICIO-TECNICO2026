# Servicio Técnico - Monorepo Local

## Estructura
```
/backend              -> API REST Java 21 + Spring Boot 3 + Maven (puerto 8888)
/frontend             -> SPA React + Vite + Tailwind CSS (puerto 3001)
docker-compose.yml    -> MySQL 8 local
.env.example          -> Variables de entorno de ejemplo
.agent/rules/         -> Reglas obligatorias del proyecto
```

## Credenciales de prueba (locales)
| Usuario | Rol | Email | Contraseña |
|---------|-----|-------|------------|
| Admin | `ROLE_ADMIN` | `admin@taller.local` | `admin123` |
| Recepcion | `ROLE_RECEPCION` | `recepcion@taller.local` | `admin123` |
| Tecnico | `ROLE_TECNICO` | `tecnico@taller.local` | `admin123` |

## Puertos activos
- Backend: `http://localhost:8888`
- Frontend: `http://localhost:3001`
- MySQL: `localhost:3306`

## Arranque rápido

### 1. Levantar MySQL (Docker)
```bash
docker compose up -d
```

### 2. Backend (Java 21 + Maven)
```bash
cd backend
mvn -B clean package -DskipTests
mvn spring-boot:run -Dspring-boot.run.profiles=local
```

### 3. Frontend (Node + Vite)
```bash
cd frontend
npm install
npm run dev
```

### 4. Abrir en el navegador
- Frontend: `http://localhost:3001`
- API: `http://localhost:8888/api`

## Módulos implementados
- Login con JWT y roles (Admin, Recepcion, Tecnico).
- CRUD de Órdenes de Servicio con comprobante de recepción PDF (A5).
- Gestión de Inventario de Repuestos con descuento transaccional de stock (409 si no hay stock).
- Módulo de Proformas (cotizaciones) con IVA 15%, validez, estados y PDF comercial (A4).
- Aprobación de proforma que traslada ítems a la orden activa descontando stock.
- SPA con protección de rutas por rol y descarga de PDFs autenticada.
