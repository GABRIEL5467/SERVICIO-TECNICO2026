# Informe de Estructura del Sistema - Servicio Técnico

Fecha: 2026-12-21  
Versión: 1.0.0  
Repositorio: https://github.com/GABRIEL5467/Servicio-Tecnico

---

## 1. Arquitectura General

El sistema es un **monorepo** dividido en dos proyectos independientes:

```
Servicio-Tecnico/
├── backend/          # API REST - Java 21 + Spring Boot 3 + Maven (puerto 8888)
├── frontend/         # SPA - React 18 + Vite + Tailwind CSS (puerto 3001 / Nginx)
├── docker-compose.yml# Solo MySQL 8 (puerto 3306)
├── .env.example      # Variables de entorno de ejemplo
├── PRODUCCION.md     # Guía de despliegue en producción
└── README.md         # Documentación rápida
```

- **Frontend** se despliega como archivos estáticos (Vite build) servidos por Nginx.
- **Backend** se ejecuta como JAR empaquetado (Spring Boot embebido Tomcat).
- **Base de datos** MySQL 8 en Docker o servidor dedicado.
- Comunicación Frontend → Backend vía HTTP/REST con autenticación JWT.

---

## 2. Backend - Estructura Técnica

### 2.1 Stack
- Lenguaje: Java 21
- Framework: Spring Boot 3.3.0
- Build: Apache Maven
- Base de datos: MySQL 8 (JPA / Hibernate)
- Seguridad: Spring Security + JWT
- Correo: Spring Mail (SMTP Gmail)
- PDF: iText (comprobante de recepción y proforma)

### 2.2 Paquetes y clases

```
backend/src/main/java/com/taller/serviciotecnico/
├── ServicioTecnicoApplication.java          # Punto de entrada Spring Boot
├── config/
│   ├── SecurityConfig.java                  # Configuración de seguridad, CORS, roles y rutas protegidas
│   ├── DataLoader.java                      # Carga inicial de usuarios y repuestos de ejemplo
│   ├── GlobalExceptionHandler.java          # Manejo global de excepciones
│   ├── JwtAuthFilter.java                   # Filtro de autenticación JWT por petición
│   ├── JwtService.java                      # Generación, validación y extracción de tokens JWT
│   └── UserDetailsServiceImpl.java          # Carga de usuarios desde BD para Spring Security
├── controller/
│   ├── AuthController.java                  # Login y registro de usuarios
│   ├── OrdenServicioController.java         # CRUD órdenes, buscar cliente, PDF, enviar PDF por email
│   ├── OrdenServicioMutationController.java # Mutaciones de órdenes (crear, editar, eliminar, cambiar estado)
│   ├── ProformaController.java              # CRUD proformas, aprobar, rechazar, eliminar, PDF
│   ├── ReportesController.java              # Reportes de ventas, productos, órdenes sin retirar
│   ├── RepuestoController.java              # CRUD de repuestos/inventario
│   ├── ToolsController.java                 # Herramientas varias
│   └── UsuarioController.java               # CRUD de usuarios
├── dto/
│   ├── ClienteBuscadoResponse.java
│   ├── DashboardStats.java
│   ├── ErrorResponse.java
│   ├── LoginRequest.java
│   ├── LoginResponse.java
│   ├── MessageResponse.java
│   ├── OrdenRepuestoItemRequest.java
│   ├── OrdenRepuestoResponse.java
│   ├── OrdenResumenDTO.java
│   ├── OrdenServicioRequest.java
│   ├── OrdenServicioResponse.java
│   ├── ProformaDetalleRequest.java
│   ├── ProformaDetalleResponse.java
│   ├── ProformaRequest.java
│   ├── ProformaResponse.java                # Incluye whatsappLink para envío por WhatsApp
│   ├── ProformaResumenDTO.java
│   ├── ReporteResumen.java
│   ├── RepuestoRequest.java
│   ├── RepuestoResponse.java
│   ├── UsuarioRequest.java
│   └── UsuarioResponse.java
├── model/
│   ├── EstadoOrden.java                     # ENUM: INGRESADA, EN_PROCESO, TERMINADA, ENTREGADA, ANULADA
│   ├── EstadoProforma.java                  # ENUM: BORRADOR, ENVIADA, APROBADA, RECHAZADA
│   ├── OrdenRepuesto.java                   # Tabla intermedia orden ↔ repuesto
│   ├── OrdenServicio.java                   # Entidad principal de orden de servicio
│   ├── Proforma.java                        # Entidad de proforma/cotización con IVA
│   ├── ProformaDetalle.java                 # Detalle de proforma (producto o mano de obra)
│   ├── Repuesto.java                        # Entidad de inventario de repuestos
│   ├── Rol.java                             # ENUM: ROLE_ADMIN, ROLE_RECEPCION, ROLE_TECNICO
│   ├── TipoDetalleProforma.java             # ENUM: MANO_DE_OBRA, REPUESTO
│   └── Usuario.java                         # Entidad de usuario del sistema
├── repository/
│   ├── OrdenServicioRepository.java
│   ├── ProformaRepository.java
│   ├── RepuestoRepository.java
│   └── UsuarioRepository.java
├── security/
│   ├── JwtAuthFilter.java
│   ├── JwtService.java
│   └── UserDetailsServiceImpl.java
└── service/
    ├── EmailService.java                    # Envío de emails (notificación orden, PDF, proforma adjunta)
    ├── OrdenServicioService.java            # Lógica de órdenes + envío email + PDF adjunto
    ├── PdfService.java                      # Generación de PDF (comprobante recepción y proforma)
    ├── ProformaService.java                 # Lógica de proformas, cálculos IVA, envío email + WhatsApp
    ├── RepuestoService.java                 # Gestión de stock de repuestos
    ├── ToolsService.java
    └── UsuarioService.java
```

### 2.3 Recursos estáticos (backend)
```
backend/src/main/resources/
├── application.properties                   # Configuración principal (dev/local)
├── application-local.properties             # Perfil local
├── logo.png                                 # Logo para PDF
├── logo.webp
└── logo2.webp
```

### 2.4 Reglas de seguridad (SecurityConfig)
| Ruta | Métodos | Roles permitidos |
|------|---------|------------------|
| `/api/usuarios/**` | Todos | `ROLE_ADMIN` |
| `/api/reportes/**` | Todos | `ROLE_ADMIN`, `ROLE_RECEPCION` |
| `/api/dashboard/**` | Todos | `ROLE_ADMIN`, `ROLE_RECEPCION` |
| `/api/proformas/{id}` (reject/delete) | DELETE, PUT rechazar | `ROLE_ADMIN`, `ROLE_RECEPCION` |
| Resto de `/api/**` | Según endpoint | Autenticado (cualquier rol) |

---

## 3. Frontend - Estructura Técnica

### 3.1 Stack
- Lenguaje: JavaScript (React 18)
- Build tool: Vite 5
- Estilos: Tailwind CSS (dark mode por clase `dark`)
- Rutas: React Router DOM
- Estado: React Context (Auth, Theme)
- HTTP: Axios (baseURL `http://localhost:8888/api` con interceptor de token)

### 3.2 Estructura de carpetas

```
frontend/src/
├── main.jsx                  # Punto de entrada React
├── App.jsx                   # Rutas principales y ProtectedRoute
├── index.css                 # Estilos base Tailwind + variables CSS
├── services/
│   └── api.js                # Instancia Axios con baseURL e interceptor JWT
├── context/
│   ├── AuthContext.jsx       # Estado de autenticación (login, logout, usuario)
│   └── ThemeContext.jsx      # Tema oscuro/claro (inicial dark, useLayoutEffect)
├── hooks/
│   ├── useAuth.js
│   └── usePdf.js
├── components/
│   ├── ui/                   # Componentes base shadcn-like (Button, Input, Card, Badge, Modal, Select, Table, Toast, etc.)
│   ├── Navbar.jsx            # Barra de navegación con logo condicional (claro/oscuro) y roles
│   └── ProtectedRoute.jsx    # Protección de rutas por autenticación
├── pages/
│   ├── Login.jsx             # Pantalla de login con credenciales rápidas y logo condicional
│   ├── Dashboard.jsx         # Panel principal con tarjetas de estadísticas y gráficos
│   ├── Ordenes.jsx           # CRUD de órdenes de servicio, búsqueda por cédula, repuestos, envío WhatsApp/PDF
│   ├── Proformas.jsx         # Constructor de proformas/cotizaciones con IVA, repuestos de la orden, email + WhatsApp
│   ├── Reportes.jsx          # Reportes de ventas, productos más usados, órdenes sin retirar
│   ├── Inventario.jsx / Repuestos.jsx   # Gestión de inventario de repuestos
│   ├── Usuarios.jsx          # Gestión de usuarios y roles
│   └── Tools.jsx             # Herramientas varias
└── public/
    ├── logo.webp             # Logo modo claro
    └── logo2.webp            # Logo modo oscuro
```

### 3.3 Temas y colores
- Tema por defecto: **oscuro** (`index.html` tiene `<html class="dark">`)
- `tailwind.config.js`: `darkMode: 'class'`
- Palette de acentos usados en tarjetas, badges y bordes según estado (ámbar, azul, esmeralda, índigo, pizarra, rosa, púrpura)
- Colores corporativos: azul `#2563eb` / `#1e3a8a`, texto oscuro `#0f172a`

---

## 4. Base de Datos (MySQL 8)

Tablas principales:

| Tabla | Descripción |
|-------|-------------|
| `usuarios` | Usuarios del sistema (email, password, rol, activo) |
| `ordenes_servicio` | Órdenes de servicio (cliente, cédula, teléfono, email, dirección, equipo, estado, fecha) |
| `orden_repuestos` | Repuestos asignados a una orden (cantidad, precio unitario, subtotal) |
| `repuestos` | Inventario de repuestos (nombre, código, precio, stock) |
| `proformas` | Proformas/cotizaciones (número, orden_id, subtotal, IVA %, IVA monto, total, estado, validez) |
| `proforma_detalles` | Detalles de proforma (descripción, tipo, cantidad, precio unitario, subtotal, repuesto_id) |

---

## 5. Credenciales y Accesos

### 5.1 Usuarios de prueba (seed en DataLoader)

| Rol | Email | Contraseña |
|-----|-------|------------|
| Administrador | `admin@taller.local` | `admin123` |
| Recepción | `recepcion@taller.local` | `admin123` |
| Técnico | `tecnico@taller.local` | `admin123` |

### 5.2 Correo SMTP (Gmail)

| Variable | Valor |
|----------|-------|
| `MAIL_USERNAME` | `mongaeduardo5467@gmail.com` |
| `MAIL_PASSWORD` | `fsifuwfrxsyitqyc` (contraseña de aplicación Gmail) |
| `MAIL_FROM` | `mongaeduardo5467@gmail.com` |

> ⚠️ Esta contraseña **no está en el repositorio**. Debe configurarse en el archivo `.env` local del servidor.

### 5.3 JWT

| Variable | Valor ejemplo |
|----------|---------------|
| `JWT_SECRET` | `mi-clave-secreta-super-segura-para-jwt-en-desarrollo-local` |
| `JWT_EXPIRATION` | `86400000` ms (24 horas) |

### 5.4 Puertos

| Servicio | Puerto |
|----------|--------|
| Frontend (desarrollo Vite) | `3001` / `5173` |
| Frontend (producción Nginx) | `80` / `443` |
| Backend Spring Boot | `8888` |
| MySQL | `3306` |

---

## 6. Endpoints Principales (API)

### Auth
- `POST /api/auth/login` - Autenticación y obtención de JWT
- `POST /api/auth/register` - Registro de usuario

### Órdenes de Servicio
- `GET /api/ordenes` - Listar órdenes (con filtros)
- `GET /api/ordenes/{id}` - Detalle de orden
- `GET /api/ordenes/cliente/buscar?cedula=...` - Buscar cliente por cédula
- `POST /api/ordenes` - Crear orden (envía email notificación + PDF adjunto automáticamente)
- `PUT /api/ordenes/{id}` - Editar orden
- `DELETE /api/ordenes/{id}` - Eliminar orden
- `PUT /api/ordenes/{id}/estado` - Cambiar estado de orden
- `GET /api/ordenes/{id}/pdf` - Descargar comprobante de recepción PDF
- `POST /api/ordenes/{id}/enviar-pdf` - Enviar PDF por email al cliente

### Proformas
- `GET /api/proformas` - Listar proformas
- `GET /api/proformas/{id}` - Detalle de proforma
- `POST /api/proformas` - Crear proforma (envía email con PDF adjunto + genera enlace WhatsApp)
- `PUT /api/proformas/{id}/aprobar` - Aprobar proforma (descuenta stock, pasa orden a EN_PROCESO)
- `PUT /api/proformas/{id}/rechazar` - Rechazar proforma
- `DELETE /api/proformas/{id}` - Eliminar proforma
- `GET /api/proformas/{id}/pdf` - Descargar proforma PDF
- `GET /api/proformas/orden/{ordenId}` - Proformas de una orden

### Reportes
- `GET /api/reportes/ventas-mes` - Ventas por mes
- `GET /api/reportes/productos-mas-usados` - Productos más usados
- `GET /api/reportes/ordenes-sin-retirar` - Órdenes sin retirar

### Repuestos / Inventario
- `GET /api/repuestos` - Listar repuestos
- `POST /api/repuestos` - Crear repuesto
- `PUT /api/repuestos/{id}` - Editar repuesto
- `DELETE /api/repuestos/{id}` - Eliminar repuesto

### Usuarios
- `GET /api/usuarios` - Listar usuarios
- `POST /api/usuarios` - Crear usuario
- `PUT /api/usuarios/{id}` - Editar usuario
- `DELETE /api/usuarios/{id}` - Eliminar usuario

---

## 7. Flujo Principal de Negocio

1. **Login**: Usuario accede con email/contraseña, recibe JWT.
2. **Crear Orden**: Recepción/Admin crea orden con datos del cliente, equipo y repuestos. Al guardar:
   - Se envía email de notificación al cliente.
   - Se genera y envía PDF del comprobante de recepción adjunto.
3. **Proforma**: Se selecciona una orden, sus repuestos se cargan automáticamente como detalles. Se calcula subtotal + IVA + total. Al crear:
   - Se envía email con PDF de la proforma adjunto.
   - Se genera enlace de WhatsApp con resumen de la proforma.
4. **Aprobar Proforma**: Descuenta stock de repuestos, cambia estado de la orden a `EN_PROCESO`.
5. **Reportes**: Admin/Recepción visualizan estadísticas de ventas, productos y órdenes pendientes.

---

## 8. Cómo Ejecutar Localmente

```bash
# 1. Clonar repositorio
git clone https://github.com/GABRIEL5467/Servicio-Tecnico.git
cd Servicio-Tecnico

# 2. Levantar MySQL (Docker)
docker compose up -d

# 3. Configurar variables de entorno
cp .env.example .env
# Editar .env con MAIL_USERNAME, MAIL_PASSWORD, MAIL_FROM, JWT_SECRET, etc.

# 4. Backend
cd backend
mvn -B clean package -DskipTests
java -jar target/servicio-tecnico-1.0.0.jar   # puerto 8888

# 5. Frontend
cd frontend
npm install
npm run dev   # puerto 3001 o 5173

# 6. Acceder
# Frontend: http://localhost:3001 (o el que indique Vite)
# API: http://localhost:8888/api
```

---

## 9. Despliegue en Producción

Consultar el archivo **PRODUCCION.md** incluido en el repositorio. Incluye:
- Instalación de Java 21, Maven, Node.js, Nginx, MySQL
- Configuración de `.env` para producción
- Backend como servicio `systemd`
- Frontend servido por Nginx con proxy reverso `/api/`
- SSL con Let's Encrypt (Certbot)
- Firewall UFW
