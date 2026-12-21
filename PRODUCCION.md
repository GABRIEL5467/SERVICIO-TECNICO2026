# Despliegue en Producción - Servicio Técnico

Guía para desplegar el sistema en un servidor Linux (Ubuntu/Debian recomendado).

## Arquitectura

- **Frontend**: React + Vite, servido por Nginx (archivos estáticos)
- **Backend**: Spring Boot 3 + Java 21, ejecutado como servicio systemd
- **Base de datos**: MySQL 8 (Docker o servidor dedicado)
- **Proxy reverso**: Nginx (puerto 80/443 → backend 8888)

---

## 1. Prerrequisitos en el servidor

```bash
# Actualizar sistema
sudo apt update && sudo apt upgrade -y

# Java 21
sudo apt install -y openjdk-21-jdk

# Maven
sudo apt install -y maven

# Node.js 18+ y npm
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Nginx
sudo apt install -y nginx

# MySQL (opcional si usas Docker)
sudo apt install -y mysql-server

# Git
sudo apt install -y git

# Certbot (SSL Let's Encrypt)
sudo apt install -y certbot python3-certbot-nginx
```

---

## 2. Clonar el repositorio

```bash
git clone https://github.com/GABRIEL5467/Servicio-Tecnico.git
cd Servicio-Tecnico
```

---

## 3. Variables de entorno de producción

Copia el archivo de ejemplo y ajusta los valores:

```bash
cp .env.example .env
nano .env
```

Variables críticas a cambiar en `.env`:

| Variable | Valor producción |
|----------|------------------|
| `MYSQL_ROOT_PASSWORD` | Contraseña segura de root |
| `MYSQL_PASSWORD` | Contraseña del usuario `servicio_tecnico` |
| `SPRING_DATASOURCE_URL` | `jdbc:mysql://localhost:3306/servicio_tecnico?...` |
| `JWT_SECRET` | Clave secreta larga y aleatoria |
| `MAIL_USERNAME` | Tu correo Gmail |
| `MAIL_PASSWORD` | Contraseña de aplicación de Gmail |
| `MAIL_FROM` | `tu-correo@gmail.com` |
| `CORS_ALLOWED_ORIGINS` | `https://tu-dominio.com` |

> Nunca subas `.env` a GitHub (está en `.gitignore`).

---

## 4. Base de datos MySQL

### Opción A: Docker Compose (recomendado para desarrollo/producción simple)

```bash
docker compose up -d
```

### Opción B: MySQL instalado directamente

```bash
sudo mysql -u root -p
CREATE DATABASE servicio_tecnico CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'servicio_tecnico'@'localhost' IDENTIFIED BY 'tu_contraseña_segura';
GRANT ALL PRIVILEGES ON servicio_tecnico.* TO 'servicio_tecnico'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

---

## 5. Backend - Build y configuración

Desde la carpeta `backend/`:

```bash
cd backend
mvn -B clean package -DskipTests
```

Esto genera: `target/servicio-tecnico-1.0.0.jar`

### application-prod.properties

Crea `backend/src/main/resources/application-prod.properties`:

```properties
spring.profiles.active=prod
server.port=8888

spring.datasource.url=${SPRING_DATASOURCE_URL}
spring.datasource.username=${SPRING_DATASOURCE_USERNAME}
spring.datasource.password=${SPRING_DATASOURCE_PASSWORD}
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=false

jwt.secret=${JWT_SECRET}
jwt.expiration=86400000

spring.mail.host=smtp.gmail.com
spring.mail.port=587
spring.mail.username=${MAIL_USERNAME}
spring.mail.password=${MAIL_PASSWORD}
spring.mail.properties.mail.smtp.auth=true
spring.mail.properties.mail.smtp.starttls.enable=true
app.mail.from=${MAIL_FROM}

cors.allowed.origins=${CORS_ALLOWED_ORIGINS}
```

### Servicio systemd

Crea `/etc/systemd/system/servicio-tecnico-backend.service`:

```ini
[Unit]
Description=Servicio Técnico Backend
After=network.target mysql.service

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/home/ubuntu/Servicio-Tecnico/backend
EnvironmentFile=/home/ubuntu/Servicio-Tecnico/.env
ExecStart=/usr/bin/java -jar -Dspring.profiles.active=prod target/servicio-tecnico-1.0.0.jar
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Iniciar y habilitar:

```bash
sudo systemctl daemon-reload
sudo systemctl enable servicio-tecnico-backend
sudo systemctl start servicio-tecnico-backend
sudo systemctl status servicio-tecnico-backend
```

Verificar que responde:

```bash
curl -I http://localhost:8888/api/ordenes
# Debe devolver 403 (sin token) o 200 si está activo
```

---

## 6. Frontend - Build y Nginx

Desde la carpeta `frontend/`:

```bash
cd frontend
npm install
npm run build
```

Esto genera la carpeta `dist/`.

Configurar Nginx para servir el frontend y proxyear al backend:

Crea `/etc/nginx/sites-available/servicio-tecnico`:

```nginx
server {
    listen 80;
    server_name tu-dominio.com www.tu-dominio.com;

    # Frontend (React build estático)
    location / {
        root /home/ubuntu/Servicio-Tecnico/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # API -> Backend Spring Boot
    location /api/ {
        proxy_pass http://localhost:8888;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Activar el sitio:

```bash
sudo ln -s /etc/nginx/sites-available/servicio-tecnico /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
```

---

## 7. SSL / HTTPS (Let's Encrypt)

```bash
sudo certbot --nginx -d tu-dominio.com -d www.tu-dominio.com
```

Sigue los pasos interactivos de Certbot. Esto configurará automáticamente HTTPS y redirección de HTTP a HTTPS.

---

## 8. Firewall (UFW)

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

---

## 9. Comandos útiles de mantenimiento

```bash
# Ver logs del backend
sudo journalctl -u servicio-tecnico-backend -f

# Reiniciar backend
sudo systemctl restart servicio-tecnico-backend

# Reiniciar nginx
sudo systemctl restart nginx

# Rebuild y desplegar frontend
cd frontend && npm run build && sudo cp -r dist/* /var/www/html/ (o tu ruta de nginx)

# Actualizar código desde GitHub
git pull origin main
cd backend && mvn -B clean package -DskipTests
sudo systemctl restart servicio-tecnico-backend
```

---

## 10. Checklist de producción

- [ ] `.env` configurado con valores reales (no commitearlo)
- [ ] MySQL accesible y base de datos creada
- [ ] Backend corriendo en `localhost:8888`
- [ ] Frontend buildado y servido por Nginx
- [ ] Nginx proxyea `/api/` al backend
- [ ] HTTPS activo con Certbot
- [ ] Firewall permite SSH, HTTP y HTTPS
- [ ] CORS configurado con tu dominio real en `CORS_ALLOWED_ORIGINS`
- [ ] Correo SMTP (Gmail con contraseña de aplicación) funcional

---

## 11. URLs de acceso en producción

| Servicio | URL |
|----------|-----|
| Frontend | `https://tu-dominio.com` |
| API Backend | `https://tu-dominio.com/api` |
| MySQL | `localhost:3306` (solo interno) |
