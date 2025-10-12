# TicketHub - API REST de Gestión de Eventos y Boletos

[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/JN7GBKlS)

Este proyecto implementa la API REST de gestión de eventos, boletos y compras, desarrollada en **NestJS**, conectada a **MongoDB**, y documentada con **Swagger**.

Está basado en la misma lógica que la versión Node anterior, pero con la estructura modular y robusta de Nest.

## 👥 Integrantes

- Juan Manuel Díaz Moreno - A00394477
- Santiago Valencia García - A00395902
- William Joseph Verdesoto Velez - A00395664
- Esteban Gaviria Zambrano - A00396019

---

## 📋 Requisitos Previos

Antes de comenzar, asegúrate de tener instalados:

- **Node.js** v20+
- **npm** (o yarn/pnpm)
- **Docker** y **Docker Compose**
- **Git**

Verifica tus versiones:

```bash
node -v
npm -v
docker -v
docker compose version
```

---

## 🚀 Instalación del Proyecto

Clona el repositorio y entra en la carpeta del proyecto:

```bash
git clone <REPO_URL> nestjs-nexus
cd nestjs-nexus
npm install
```

---

## ⚙️ Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto con el siguiente contenido:

```env
# App
NODE_ENV=development
PORT=3000

# MongoDB
MONGO_URI=mongodb://localhost:27017/tickets_nest

# Auth / JWT
JWT_SECRET=super_secret_change_me
JWT_EXPIRES_IN=1d

# Swagger
SWAGGER_ENABLED=true

# CORS
CORS_ORIGIN=*

# Rate limiting
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=100
```

> **Nota:** Si quieres usar la misma base de datos del proyecto Node, cambia el valor de `MONGO_URI` a: `mongodb://localhost:27017/ticketsdb`

---

## 🐳 Configuración de la Base de Datos con Docker

### Opción A — Usando docker-compose (recomendado)

Crea un archivo `docker-compose.yml` en la raíz del proyecto:

```yaml
services:
  mongo:
    image: mongo:7
    container_name: tickets_mongo
    ports:
      - "27017:27017"
    volumes:
      - mongo_data:/data/db
    healthcheck:
      test: ["CMD", "mongosh", "--quiet", "--eval", "db.runCommand({ ping: 1 }).ok"]
      interval: 5s
      timeout: 3s
      retries: 10

  mongo-express:
    image: mongo-express:1
    container_name: tickets_mongo_express
    ports:
      - "8081:8081"
    environment:
      ME_CONFIG_MONGODB_SERVER: mongo
      ME_CONFIG_MONGODB_ENABLE_ADMIN: "true"
    depends_on:
      - mongo

volumes:
  mongo_data:
```

Luego levanta los servicios:

```bash
docker compose up -d
docker compose ps
```

- MongoDB disponible en → `mongodb://localhost:27017`
- UI (opcional): Mongo Express en → `http://localhost:8081`

### Opción B — Sin compose (comando directo)

```bash
docker run -d --name tickets_mongo -p 27017:27017 -v mongo_data:/data/db mongo:7
```

---

## 🏃 Ejecutar el Servidor

Modo desarrollo (con hot-reload):

```bash
npm run start:dev
```

Deberías ver:

```
Nest application successfully started
Server running on http://localhost:3000/api | Swagger: http://localhost:3000/docs
```

---

## 📚 Documentación (Swagger)

Una vez corriendo la app:

- **Base URL:** `http://localhost:3000/api`
- **Swagger UI:** `http://localhost:3000/docs`

En Postman, crea una variable de entorno `baseUrl = http://localhost:3000/api`

---

## 📦 Dependencias Principales (ya instaladas)

### Core

- @nestjs/common
- @nestjs/core
- @nestjs/platform-express
- @nestjs/config

### Seguridad y Autenticación

- helmet
- @nestjs/jwt
- @nestjs/passport
- passport
- passport-jwt
- bcrypt

### Base de Datos

- @nestjs/mongoose
- mongoose

### Utilidades

- rxjs
- reflect-metadata
- class-validator
- class-transformer

### Documentación

- @nestjs/swagger
- swagger-ui-express

### Testing

- jest
- supertest
- ts-jest

---

## 🛠️ Scripts Útiles

```bash
# Desarrollo
npm run start:dev

# Build & producción
npm run build
npm run start:prod

# Linter y formato
npm run lint
npm run format

# Pruebas unitarias
npm run test
npm run test:watch
npm run test:cov

# Pruebas E2E
npm run test:e2e
```

---

## 🔄 Flujo de Trabajo para el Equipo

### 1. Pull del repositorio principal

```bash
git pull origin main
```

### 2. Crea tu rama de feature

```bash
git checkout -b feature/<modulo-o-tarea>
```

### 3. Configura tu entorno

- Copia el archivo `.env.example` a `.env`
- Asegúrate de tener Mongo levantado (`docker compose up -d`)

### 4. Desarrolla tu módulo

- Sigue el patrón de módulos (users, events, tickets, purchases, auth)

### 5. Ejecuta tests y lint antes de hacer commit

```bash
npm run lint
npm run test
```

### 6. Commit siguiendo convención

```bash
git commit -m "feature(auth): implement login and jwt strategy"
```

### 7. Push y PR

```bash
git push origin feature/<modulo-o-tarea>
```

---

## 📁 Estructura Esperada del Proyecto

```
nestjs-nexus/
├─ src/
│  ├─ app.module.ts
│  ├─ main.ts
│  ├─ common/
│  ├─ auth/
│  ├─ users/
│  ├─ events/
│  ├─ tickets/
│  └─ purchases/
├─ test/
├─ docker-compose.yml
├─ package.json
├─ .env
└─ .env.example
```

---

## 🔧 Solución de Problemas

### Error: Mongo no se conecta

- Asegúrate de que Docker está corriendo
- Verifica los contenedores:

```bash
docker compose ps
docker logs tickets_mongo --tail=100
```

- Si usas WSL2, prueba con: `MONGO_URI=mongodb://host.docker.internal:27017/tickets_nest`

### Error de puerto ocupado

```bash
PORT=3001 npm run start:dev
```

### Swagger no carga

- Asegúrate de tener en `.env`: `SWAGGER_ENABLED=true`

### Error de JWT

- Agrega o corrige en `.env`: `JWT_SECRET=super_secret_change_me`
