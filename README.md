# TicketHub - API REST de Gestión de Eventos y Boletos

[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/JN7GBKlS)

Este proyecto implementa una API REST completa para la gestión de eventos, boletos y compras, desarrollada con **NestJS**, **TypeORM** y **PostgreSQL**. La API incluye autenticación JWT, autorización basada en roles y permisos (RBAC), autenticación de dos factores (2FA), y está completamente documentada con **Swagger**.

## 👥 Integrantes

- Juan Manuel Díaz Moreno - A00394477
- Santiago Valencia García - A00395902
- William Joseph Verdesoto Velez - A00395664
- Esteban Gaviria Zambrano - A00396019

---

## Reporte

[Ver Reporte](./docs/REPORT.md)
---

## 📋 Tabla de Contenidos

1. [Descripción General](#-descripción-general)
2. [Requisitos Previos](#-requisitos-previos)
3. [Instalación](#-instalación)
4. [Configuración](#️-configuración)
5. [Ejecución](#-ejecución)
6. [Arquitectura](#-arquitectura)
7. [Persistencia de Datos](#-persistencia-de-datos)
8.  [Pruebas](#-pruebas)
9.  [API y Documentación](#-api-y-documentación)
10. [Scripts Útiles](#️-scripts-útiles)

---

## 📖 Descripción General

TicketHub es una plataforma completa para la gestión de eventos y venta de boletos que incluye:

- **Sistema de autenticación robusto** con JWT y 2FA (TOTP)
- **Autorización basada en roles y permisos** (RBAC) con múltiples niveles de acceso
- **Gestión completa de eventos** con estados (borrador, activo, cancelado, finalizado)
- **Sistema de boletos** con códigos únicos y validación
- **Carrito de compra** con expiración automática y gestión por evento
- **Integración de pagos** con Stripe Checkout y webhooks
- **Gestión de compras** con control de inventario
- **Administración de venues y categorías**
- **API RESTful** completamente documentada con Swagger
- **Persistencia en PostgreSQL** con TypeORM
- **Validación exhaustiva** de datos con class-validator
- **Pruebas E2E** completas que cubren todos los flujos

---

## 📦 Requisitos Previos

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

## 🚀 Instalación

1. Clona el repositorio:

```bash
git clone <REPO_URL> nestjs-nexus
cd nestjs-nexus
```

2. Instala las dependencias:

```bash
npm install
```

3. Levanta la base de datos con Docker:

```bash
docker compose up -d
```

4. Verifica que PostgreSQL esté corriendo:

```bash
docker compose ps
docker logs tickethub_postgres
```

---

## ⚙️ Configuración

### Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto basándote en `.env.example`:

```env
# Server
PORT=3000
NODE_ENV=development

# Database - PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_USER=user
DB_PASSWORD=password
DB_NAME=tickethub_nest

# Auth
JWT_SECRET=un_secreto_muy_seguro
JWT_EXPIRES_IN=1d

# Stripe - Payment Gateway
STRIPE_SECRET_KEY=sk_test_your_secret_key
STRIPE_PUBLIC_KEY=pk_test_your_public_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# URLs for payment redirects and webhooks
FRONTEND_URL=http://localhost:3001
BACKEND_URL=http://localhost:3000

# Swagger
SWAGGER_ENABLED=true
```

### Base de Datos

El proyecto utiliza **PostgreSQL**. La configuración de Docker Compose ya está lista:

```yaml
services:
  postgres:
    image: postgres:15
    container_name: tickethub_postgres
    ports:
      - '5432:5432'
    environment:
      POSTGRES_USER: user
      POSTGRES_PASSWORD: password
      POSTGRES_DB: tickethub_nest
```

---

## 🏃 Ejecución

### Modo Desarrollo (recomendado)

```bash
npm run start:dev
```

La aplicación estará disponible en:

- **API Base:** `http://localhost:3000/api`
- **Swagger UI:** `http://localhost:3000/docs`

### Modo Producción

```bash
npm run build
npm run start:prod
```

### Poblar la Base de Datos (Seed)

Para inicializar la base de datos con datos de prueba (usuarios, roles, permisos, eventos):

```bash
npm run seed
```

Esto creará:
- Permisos básicos del sistema
- Roles (Admin, Organizer, Buyer, Staff)
- Usuarios de prueba
- Categorías y venues de ejemplo
- Eventos de prueba

**Nota:** Para probar pagos con Stripe, consulta la [Guía de Configuración de Stripe](./STRIPE_SETUP_GUIDE.md).

---

## 🏗 Arquitectura

### Estructura del Proyecto

```
nestjs-nexus/
├── src/
│   ├── main.ts                    # Punto de entrada
│   ├── app.module.ts              # Módulo raíz
│   ├── common/                    # Guards, decorators, interceptors
│   │   ├── guards/
│   │   │   ├── jwt-auth.guard.ts
│   │   │   └── permissions.guard.ts
│   │   └── decorators/
│   │       ├── user.decorator.ts
│   │       └── permissions.decorator.ts
│   ├── modules/
│   │   ├── auth/                  # Autenticación y 2FA
│   │   ├── users/                 # Gestión de usuarios
│   │   ├── roles/                 # Gestión de roles
│   │   ├── permissions/           # Gestión de permisos
│   │   ├── events/                # Gestión de eventos y tipos de boletos
│   │   ├── tickets/               # Gestión de boletos
│   │   ├── carts/                 # Carrito de compra
│   │   ├── payments/              # Integración Stripe
│   │   ├── purchases/             # Gestión de compras
│   │   ├── venues/                # Gestión de venues
│   │   ├── event-categories/      # Categorías de eventos
│   │   └── seed/                  # Servicio de inicialización
│   └── scripts/
│       └── seed.ts                # Script de población de datos
├── test/
│   ├── app.e2e-spec.ts           # Pruebas end-to-end
│   └── jest-e2e.json             # Configuración de Jest E2E
├── docker-compose.yml             # Configuración de PostgreSQL
├── .env.example                   # Variables de entorno de ejemplo
└── package.json
```

### Patrón de Módulos

Cada módulo sigue una estructura consistente:

```
module/
├── entities/                 # Entidades TypeORM
│   ├── entity.entity.ts
│   └── join-table.entity.ts (si aplica)
├── dtos/                    # Data Transfer Objects
│   ├── create-module.dto.ts
│   ├── update-module.dto.ts
│   └── response-module.dto.ts
├── mappers/                 # Transformación Entity ↔ DTO
│   └── module.mapper.ts
├── module.controller.ts     # Controlador REST
├── module.service.ts        # Lógica de negocio
└── module.module.ts         # Configuración del módulo
```

### Tecnologías Principales

**Framework y Core:**
- NestJS 11 - Framework backend
- TypeScript 5.7 - Lenguaje
- Node.js 20+ - Runtime

**Base de Datos:**
- PostgreSQL 15 - Base de datos relacional
- TypeORM 0.3 - ORM

**Autenticación y Seguridad:**
- Passport JWT - Estrategia de autenticación
- bcrypt - Hash de contraseñas
- otplib - Generación de códigos TOTP para 2FA
- qrcode - Generación de códigos QR para 2FA
- helmet - Seguridad HTTP

**Validación y Transformación:**
- class-validator - Validación de DTOs
- class-transformer - Transformación de datos

**Documentación:**
- Swagger/OpenAPI - Documentación de API

**Testing:**
- Jest - Framework de pruebas
- Supertest - Pruebas HTTP

---

## 💾 Persistencia de Datos

### Base de Datos: PostgreSQL 15

La API utiliza **PostgreSQL** como sistema de gestión de base de datos relacional, con **TypeORM** como ORM.

#### Modelo de Datos

![Modelo de Datos](./docs/tickethub-datamodel.jpg)

#### Seed de Datos

El proyecto incluye un servicio de seed para poblar la base de datos con datos iniciales:

**Ubicación:** `src/modules/seed/seed.service.ts`

**Ejecutar seed:**
```bash
npm run seed
```

**Datos creados:**
- 20+ permisos del sistema
- 3 roles (Admin, Organizer, Buyer)
- 4 usuarios de prueba con diferentes roles
- 4 categorías de eventos
- 2 venues
- 3 eventos de ejemplo con tipos de boletos

---

## 🧪 Pruebas

### Estrategia de Testing

El proyecto implementa una estrategia de testing exhaustiva con enfoque en **pruebas end-to-end (E2E)** que validan flujos completos de la aplicación.

### Pruebas End-to-End

**Ubicación:** `test/app.e2e-spec.ts`

Las pruebas E2E cubren **461 líneas de código** y validan todos los flujos críticos de la aplicación.

#### Ejecución de Pruebas

```bash
# Pruebas E2E completas
npm run test:e2e

# Pruebas unitarias (si se implementan)
npm run test

# Pruebas con coverage
npm run test:cov

# Pruebas en modo watch
npm run test:watch
```

#### Resultados de las Pruebas

Para ejecutar las pruebas y ver los resultados:

```bash
npm run test:e2e
```

**Salida esperada:**

```
PASS  test/app.e2e-spec.ts
  App E2E Tests
    1. Authentication Module
      ✓ should login Admin (XX ms)
      ✓ should login Organizer 1 (XX ms)
      ✓ should login Organizer 2 (XX ms)
      ✓ should login Buyer (XX ms)
      ✓ should fail to login with wrong password (XX ms)
    2. Admin-Only Management (Permissions, Roles, Users)
      ✓ should forbid Buyer from accessing Permissions (XX ms)
      ✓ Admin should create a new Permission (XX ms)
      ... (todos los tests pasan)
    3. Venues and Categories Management
      ✓ Organizer should be forbidden from creating a Venue (XX ms)
      ... (todos los tests pasan)
    4. Full Event Lifecycle and Purchase Flow
      ✓ Organizer 1 should create an Event (XX ms)
      ... (todos los tests pasan)

Test Suites: 1 passed, 1 total
Tests:       XX passed, XX total
```

---

## 📚 API y Documentación

### Swagger (OpenAPI)

La API está completamente documentada con **Swagger/OpenAPI 3.0**.

**Acceso a la documentación:**

```
http://localhost:3000/docs
```

### Autenticación en Swagger

Para probar endpoints protegidos:

1. Hacer login en `POST /api/auth/login`
2. Copiar el `access_token` de la respuesta
3. Hacer clic en el botón "Authorize" en la parte superior
4. Ingresar: `Bearer {access_token}`
5. Hacer clic en "Authorize"

### Endpoints por Módulo

#### Auth

| Método | Endpoint | Descripción | Autenticación |
|--------|----------|-------------|---------------|
| POST | `/api/auth/register` | Registrar nuevo usuario | No |
| POST | `/api/auth/login` | Login básico | No |
| POST | `/api/auth/login-2fa` | Login con 2FA | No |
| POST | `/api/auth/refresh` | Refrescar tokens | No |
| POST | `/api/auth/logout` | Cerrar sesión | Sí |
| GET | `/api/auth/setup-2fa` | Configurar 2FA | Sí |
| POST | `/api/auth/enable-2fa` | Habilitar 2FA | Sí |
| POST | `/api/auth/disable-2fa` | Deshabilitar 2FA | Sí |
| POST | `/api/auth/verify-2fa` | Verificar código 2FA | Sí |

#### Users

| Método | Endpoint | Descripción | Permisos |
|--------|----------|-------------|----------|
| GET | `/api/users` | Listar usuarios | `users:read` |
| GET | `/api/users/:id` | Obtener usuario | `users:read` |
| POST | `/api/users` | Crear usuario | `users:create` |
| PATCH | `/api/users/:id` | Actualizar usuario | `users:update` |
| DELETE | `/api/users/:id` | Eliminar usuario | `users:delete` |

#### Roles

| Método | Endpoint | Descripción | Permisos |
|--------|----------|-------------|----------|
| GET | `/api/roles` | Listar roles | `roles:read` |
| GET | `/api/roles/:id` | Obtener rol | `roles:read` |
| POST | `/api/roles` | Crear rol | `roles:create` |
| PATCH | `/api/roles/:id` | Actualizar rol | `roles:update` |
| DELETE | `/api/roles/:id` | Eliminar rol | `roles:delete` |

#### Permissions

| Método | Endpoint | Descripción | Permisos |
|--------|----------|-------------|----------|
| GET | `/api/permissions` | Listar permisos | `permissions:read` |
| GET | `/api/permissions/:id` | Obtener permiso | `permissions:read` |
| POST | `/api/permissions` | Crear permiso | `permissions:create` |
| PATCH | `/api/permissions/:id` | Actualizar permiso | `permissions:update` |
| DELETE | `/api/permissions/:id` | Eliminar permiso | `permissions:delete` |

#### Events

| Método | Endpoint | Descripción | Permisos |
|--------|----------|-------------|----------|
| GET | `/api/events` | Listar eventos | `events:read` |
| GET | `/api/events/:id` | Obtener evento | `events:read` |
| POST | `/api/events` | Crear evento | `events:create` |
| PATCH | `/api/events/:id` | Actualizar evento | `events:update` + ownership |
| DELETE | `/api/events/:id` | Eliminar evento | `events:delete` + ownership |
| PATCH | `/api/events/:id/status` | Cambiar estado | `events:approve` |
| GET | `/api/events/:id/ticket-types` | Listar tipos de boletos | `events:read` |
| POST | `/api/events/:id/ticket-types` | Crear tipo de boleto | `events:update` + ownership |
| PATCH | `/api/events/:eventId/ticket-types/:id` | Actualizar tipo de boleto | `events:update` + ownership |
| DELETE | `/api/events/:eventId/ticket-types/:id` | Eliminar tipo de boleto | `events:update` + ownership |

#### Tickets

| Método | Endpoint | Descripción | Permisos |
|--------|----------|-------------|----------|
| GET | `/api/tickets/:ticketCode` | Obtener boleto | `tickets:read` |
| POST | `/api/tickets/validate/:ticketCode` | Validar boleto | `VALIDATE_TICKET` (STAFF/ORGANIZER/ADMIN) |

#### Carts

| Método | Endpoint | Descripción | Permisos |
|--------|----------|-------------|----------|
| POST | `/api/carts/items` | Añadir ítem al carrito | Autenticado |
| GET | `/api/carts` | Ver mis carritos activos | Autenticado |
| PATCH | `/api/carts/items/:id` | Actualizar cantidad de ítem | Autenticado |
| DELETE | `/api/carts/items/:id` | Remover ítem del carrito | Autenticado |
| DELETE | `/api/carts/:id` | Vaciar carrito completo | Autenticado |
| POST | `/api/carts/:id/checkout` | Checkout directo (sin pago) | Autenticado |
| POST | `/api/carts/:id/checkout/stripe` | Crear sesión de pago Stripe | Autenticado |

#### Payments (Webhooks)

| Método | Endpoint | Descripción | Permisos |
|--------|----------|-------------|----------|
| POST | `/api/webhooks/stripe` | Webhook de Stripe | Público (firmado por Stripe) |

#### Purchases

| Método | Endpoint | Descripción | Permisos |
|--------|----------|-------------|----------|
| GET | `/api/purchases` | Listar compras propias | `purchases:read` |
| GET | `/api/purchases/:id` | Obtener compra | `purchases:read` + ownership |
| POST | `/api/purchases` | Crear compra | `purchases:create` |

#### Venues

| Método | Endpoint | Descripción | Permisos |
|--------|----------|-------------|----------|
| GET | `/api/venues` | Listar venues | Público |
| GET | `/api/venues/:id` | Obtener venue | Público |
| POST | `/api/venues` | Crear venue | `venues:create` |
| PATCH | `/api/venues/:id` | Actualizar venue | `venues:update` |
| DELETE | `/api/venues/:id` | Eliminar venue | `venues:delete` |

#### Event Categories

| Método | Endpoint | Descripción | Permisos |
|--------|----------|-------------|----------|
| GET | `/api/event-categories` | Listar categorías | Público |
| GET | `/api/event-categories/:id` | Obtener categoría | Público |
| POST | `/api/event-categories` | Crear categoría | `event-categories:create` |
| PATCH | `/api/event-categories/:id` | Actualizar categoría | `event-categories:update` |
| DELETE | `/api/event-categories/:id` | Eliminar categoría | `event-categories:delete` |

## 🛠️ Scripts Útiles

### Desarrollo

```bash
# Modo desarrollo con hot-reload
npm run start:dev

# Modo debug
npm run start:debug

# Modo producción
npm run build
npm run start:prod
```

### Base de Datos

```bash
# Iniciar PostgreSQL
docker compose up -d

# Detener PostgreSQL
docker compose down

# Ver logs de PostgreSQL
docker logs tickethub_postgres

# Verificar estado
docker compose ps

# Poblar base de datos
npm run seed
```

### Testing

```bash
# Pruebas E2E
npm run test:e2e

# Pruebas unitarias
npm run test

# Pruebas en modo watch
npm run test:watch

# Coverage
npm run test:cov

# Modo debug de tests
npm run test:debug
```

### Calidad de Código

```bash
# Linter (ESLint con auto-fix)
npm run lint

# Formateo de código (Prettier)
npm run format
```

### Docker

```bash
# Levantar servicios
docker compose up -d

# Detener servicios
docker compose down

# Ver logs
docker compose logs -f

# Eliminar volúmenes (limpieza completa)
docker compose down -v
```

---

## 📝 Notas Adicionales

### Seguridad

- Las contraseñas se hashean con bcrypt (10 rounds)
- JWT con refresh tokens
- Helmet para headers de seguridad HTTP
- Validación estricta de inputs (class-validator)
- CORS configurado
- 2FA opcional con TOTP

### Convenciones de Código

- **Commits:** `<type>(<scope>): <message>`
  - Ejemplo: `feat(events): add ticket type management`
- **Ramas:** `feature/<nombre>`, `bugfix/<nombre>`
- **Código:** ESLint + Prettier
- **Naming:** camelCase para variables, PascalCase para clases

### Contribución

Para contribuir al proyecto:

1. Crea una rama: `git checkout -b feature/mi-feature`
2. Realiza cambios y commits
3. Ejecuta tests: `npm run test:e2e`
4. Ejecuta linter: `npm run lint`
5. Push: `git push origin feature/mi-feature`
6. Crea Pull Request a `develop`

---

**Desarrollado con ❤️ por el equipo de TicketHub**
