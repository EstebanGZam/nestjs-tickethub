[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/JN7GBKlS)

Este proyecto implementa la API REST de gestión de eventos, boletos y compras, desarrollada en **NestJS**, conectada a **MongoDB**, y documentada con **Swagger**.
Está basado en la misma lógica que la versión Node anterior, pero con la estructura modular y robusta de Nest.

---

## 0. Requisitos previos

Antes de comenzar, asegúrate de tener instalados:

- **Node.js** v20+
- **npm** (o yarn/pnpm)
- **Docker** y **Docker Compose**
- **Git**

Verifica tus versiones:


node -v
npm -v
docker -v
docker compose version

-----

## 1. Instalación del proyecto

Clona el repositorio y entra en la carpeta del proyecto:

git clone <REPO_URL> nestjs-nexus
cd nestjs-nexus
npm install

-----

## 2. Variables de entorno

Crea un archivo `.env` en la raíz del proyecto con el siguiente contenido:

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


Si quieres usar la misma base de datos del proyecto Node, cambia el valor de `MONGO_URI` a: `MONGO_URI=mongodb://localhost:27017/ticketsdb`

-----

## 3. Configuración de la base de datos con Docker

### Opción A — Usando docker-compose (recomendado)

Crea un archivo `docker-compose.yml` en la raíz del proyecto:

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

Luego levanta los servicios:

docker compose up -d
docker compose ps

MongoDB disponible en → `mongodb://localhost:27017`
UI (opcional): Mongo Express en → `http://localhost:8081`

### Opción B — Sin compose (comando directo)

docker run -d --name tickets_mongo -p 27017:27017 -v mongo_data:/data/db mongo:7

-----

## 4. Ejecutar el servidor

Modo desarrollo (con hot-reload):

npm run start:dev

Deberías ver:

Nest application successfully started
Server running on http://localhost:3000/api | Swagger: http://localhost:3000/docs

-----

## 5. Documentación (Swagger)

Una vez corriendo la app:

  - Base URL: `http://localhost:3000/api`
  - Swagger UI: `http://localhost:3000/docs`

En Postman, crea una variable de entorno `baseUrl = http://localhost:3000/api`

-----

## 6. Dependencias principales (ya instaladas)

### Core

  - @nestjs/common
  - @nestjs/core
  - @nestjs/platform-express
  - @nestjs/config

### Seguridad y autenticación

  - helmet
  - @nestjs/jwt
  - @nestjs/passport
  - passport
  - passport-jwt
  - bcrypt

### Base de datos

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

-----

## 7. Scripts útiles

# Dev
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

-----

## 8. Flujo de trabajo para el equipo

1.  **Pull del repositorio principal**

    git pull origin main

2.  **Crea tu rama de feature**

    git checkout -b feature/<modulo-o-tarea>

3.  **Configura tu entorno**
      - Copia el archivo `.env.example` a `.env`
      - Asegúrate de tener Mongo levantado (`docker compose up -d`)
4.  **Desarrolla tu módulo**
      - Sigue el patrón de módulos (users, events, tickets, purchases, auth)
5.  **Ejecuta tests y lint antes de hacer commit**

    npm run lint
    npm run test

6.  **Commit siguiendo convención**

    git commit -m "feature(auth): implement login and jwt strategy"

7.  **Push y PR**

    git push origin feature/<modulo-o-tarea>


-----

## 9. Estructura esperada del proyecto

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

-----

## 10. Solución de problemas

  - **Error: Mongo no se conecta**

      - Asegúrate de que Docker está corriendo.
      - Verifica los contenedores:

        docker compose ps
        docker logs tickets_mongo --tail=100

      - Si usas WSL2, prueba con `MONGO_URI=mongodb://host.docker.internal:27017/tickets_nest`

  - **Error de puerto ocupado**


    PORT=3001 npm run start:dev


  - **Swagger no carga**

      - Asegúrate de tener en `.env`: `SWAGGER_ENABLED=true`

  - **Error de JWT**

      - Agrega o corrige en `.env`: `JWT_SECRET=super_secret_change_me`



chore(setup): initialize nestjs project with mongodb config and base modules