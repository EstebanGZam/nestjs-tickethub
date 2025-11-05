# INFORME DETALLADO DE LA API (TicketHub)

Este informe describe de forma exhaustiva las funcionalidades implementadas en la API TicketHub. Se documentan todos los endpoints expuestos por los módulos, incluyendo rutas, método HTTP, propósito, parámetros (ruta, query, body), validaciones y respuestas esperadas. Asimismo, se explica en profundidad la arquitectura de autenticación, autorización basada en permisos y roles, persistencia de datos y el flujo completo de Autenticación de Dos Factores (2FA) con TOTP y códigos de respaldo.

---

## 1. Arquitectura General

La API se construye sobre NestJS usando TypeScript y principios de arquitectura modular. Cada módulo encapsula controladores, servicios, DTOs, entidades y mapeadores. Se emplea TypeORM para la persistencia con PostgreSQL. La documentación interactiva se genera mediante Swagger y los DTOs están validados con `class-validator` y transformados con `class-transformer`.

Componentes clave:

- Controladores: Exponen endpoints REST, aplican guards y decoradores Swagger.
- Servicios: Contienen lógica de negocio y coordinan operaciones transaccionales.
- Entidades: Definen el modelo relacional (usuarios, roles, permisos, eventos, venues, categorías, ticket types, tickets, compras).
- DTOs: Validan entrada/salida y aíslan el contrato público.
- Guards y Decoradores: Implementan autenticación JWT y autorización por permisos (`JwtAuthGuard`, `PermissionsGuard`, `@RequirePermission`).
- Estrategias: `JwtStrategy` valida tokens y enriquece el contexto de request con roles y permisos.
- Seguridad: Bcrypt para hashing de contraseñas y refresh tokens, TOTP (otplib) y códigos de respaldo para 2FA.

---

## 2. Autenticación y Autorización

Esta sección detalla exhaustivamente los mecanismos de autenticación (tokens), segundo factor (2FA) y control de acceso (roles y permisos) implementados.

### 2.1 Modelo de Tokens y Flujo de Inicio de Sesión

Se utilizan dos tipos de tokens JWT diferenciados:

| Tipo          | Claims (principales) | Expiración | Persistencia servidor          | Revocación                  | Uso                          |
| ------------- | -------------------- | ---------- | ------------------------------ | --------------------------- | ---------------------------- |
| Access Token  | sub, email, roles    | 15 min     | No (stateless)                 | Expira                      | Header Authorization: Bearer |
| Refresh Token | sub, email           | 7 días     | Hash bcrypt (refreshTokenHash) | Eliminando/overwriting hash | Body `/auth/refresh`         |

Proceso:

1. Credenciales recibidas (email, password).
2. `AuthService.validateUser` obtiene el usuario y compara `password` con `passwordHash` usando bcrypt (cost parametrizable para resiliencia a fuerza bruta).
3. Si el usuario tiene `twoFactorEnabled` y el intento es por `/auth/login` (sin TOTP), responde: `{ requires2FA: true }` y detiene la emisión de tokens (previene sesiones parciales).
4. Se genera Access Token con payload mínimo (no incluye permisos concretos para permitir cambios inmediatos en server side RBAC).
5. Se genera Refresh Token con aún menos claims (principio de minimización de datos).
6. El refresh token se hashea y se guarda (no se almacena en claro) para permitir revocación individual.
7. Respuesta entrega ambos tokens al cliente.

Decisiones clave:

- Minimizar claims reduce superficie de filtración si el token se expone.
- No se cachean permisos dentro del JWT para evitar inconsistencias tras cambios de roles.
- Hash de refresh token mitiga impacto si la base de datos se ve comprometida.

### 2.2 Validación de Access Token

1. El cliente envía Authorization Bearer.
2. `JwtAuthGuard` activa `JwtStrategy`.
3. `JwtStrategy.validate(payload)` busca el usuario y carga sus roles + permisos (consultas relacionales).
4. Se agregan permisos en un `Set` (deduplicación) y se vinculan a `request.user`.
5. Si el usuario fue deshabilitado/eliminado, la petición falla sin necesidad de invalidar tokens existentes.

### 2.3 Rotación Segura de Refresh Tokens

Ruta: `/auth/refresh`

1. Se valida firma y expiración del refresh token entrante.
2. Se recupera `refreshTokenHash` del usuario.
3. `bcrypt.compare` verifica correspondencia.
4. Tokens nuevos se generan y el nuevo refresh token se hashea reemplazando el anterior (rotación).
5. Falla en cualquier paso → `401 Unauthorized` (sin mensajes granulares) para evitar vector de enumeración.

### 2.4 Logout

`/auth/logout` establece `refreshTokenHash = null`. Cualquier refresh subsecuente con token antiguo falla. El access token vigente expira naturalmente. Para revocación inmediata de access tokens se podría agregar un store de invalidación temporal (Redis) con su jti.

### 2.5 Two-Factor Authentication (2FA) – TOTP + Backup Codes

Implementación basada en RFC 6238 (TOTP) usando `otplib` y códigos de respaldo de un solo uso.

Elementos:

- Secret base32 único por usuario.
- URL otpauth compatible (QR) para apps Authenticator.
- Códigos de respaldo (5) de 8 caracteres hex (uppercase) generados con `crypto.randomBytes`.

Fases:

1. SETUP (`GET /auth/setup-2fa`): Genera secret + backup codes; persiste secret y lista (serializada) sin habilitar todavía.
2. ENABLE (`POST /auth/enable-2fa`): Verifica primer TOTP; si válido, `twoFactorEnabled=true`.
3. LOGIN Fase 1 (`POST /auth/login`): Si 2FA activo → `{ requires2FA: true }`.
4. LOGIN Fase 2 (`POST /auth/login-2fa`): Incluye `totpCode` o backup code; valida y emite tokens.
5. VERIFY (`POST /auth/verify-2fa`): Comprobación puntual.
6. DISABLE (`POST /auth/disable-2fa`): Valida TOTP o backup; si backup se consume (eliminación irreversible de la lista).

Verificación:

- TOTP: `authenticator.verify({ token, secret })` (ventana estándar de 30s; sin ajuste de drift todavía).
- Backup: Se normaliza (uppercase), se busca y se elimina si coincide.

Protecciones:

- No se distinguen causas de error específicas (tiempo vs código incorrecto).
- Secret no vuelve a exponerse tras enable (principio de exposición mínima).
- Códigos de respaldo one-shot mitigan pérdida del generador TOTP.

### 2.6 Autorización Basada en Roles y Permisos

Modelo RBAC jerárquico:

1. Usuario ↔ Roles (N:N)
2. Roles ↔ Permisos (N:N)
3. En cada request autenticada se calculan permisos efectivos (agregación + deduplicación).
4. Decorador `@RequirePermission(...)` registra metadata; `PermissionsGuard` verifica que todos los permisos requeridos estén presentes.

Ventajas:

- Cambios en permisos se reflejan inmediatamente (no incrustados en JWT).
- Facilita auditoría (consultando tablas cruzadas).
- Escalable hacia ABAC agregando guards con contexto (hora, propietario, estado recurso).

### 2.7 Resumen de Permisos Clave

- Usuarios: CREATE_USER, VIEW_USERS, UPDATE_USER, DELETE_USER
- Roles/Permisos: MANAGE_ROLES, MANAGE_PERMISSIONS
- Eventos: CREATE_EVENT, VIEW_EVENTS, UPDATE_EVENT, DELETE_EVENT, CHANGE_EVENT_STATUS, APPROVE_EVENT
- Categorías: CREATE_EVENT_CATEGORY, VIEW_EVENT_CATEGORIES, UPDATE_EVENT_CATEGORY, DELETE_EVENT_CATEGORY
- Venues: CREATE_VENUE, VIEW_VENUES, UPDATE_VENUE, DELETE_VENUE
- Tickets / Tipos: MANAGE_TICKET_TYPES, VALIDATE_TICKET
- Compras: PURCHASE_TICKET, VIEW_PURCHASES

**Nuevo Rol STAFF:** Rol especializado para personal de entrada que valida tickets en eventos. Permisos: VIEW_EVENTS, VALIDATE_TICKET.

### 2.8 Estrategias de Escalabilidad y Hardening

- Cache de permisos con TTL corto para reducir queries bajo alta carga.
- Auditoría de decisiones de autorización (registro de denegaciones y cambios de rol).
- Integración con OPA / Policy-as-Code para reglas complejas.
- Incluir `jti` en tokens y mantener registro para invalidaciones selectivas.

---

## 3. Persistencia de Datos (TypeORM) – Detalle Extendido

La capa de persistencia usa TypeORM con PostgreSQL, modelando relaciones N:N mediante tablas puente explícitas para trazabilidad y potencial de metadatos adicionales.

Relaciones Principales:

- User ↔ (UserRole) ↔ Role ↔ (RolePermission) ↔ Permission
- Event ↔ Category / Venue / TicketTypes / Purchases
- TicketType ↔ Tickets (instancias creadas al comprar)
- Purchase ↔ Tickets ↔ User ↔ Event ↔ Payment (1:1)
- Cart ↔ User / Event (constraint único user+event) ↔ CartItems ↔ TicketTypes

Prácticas y Consideraciones:

1. Claves Primarias UUID: Evitan enumeración secuencial y facilitan fusiones multi-región.
2. Normalización de permisos: Tablas intermedias permiten añadir campos como `assignedAt` futuro.
3. Hashing Seguro: Bcrypt para contraseñas y refresh tokens (sal aleatoria por instancia).
4. DTO Mapping: Minimiza fuga de campos internos (hashes, secretos, flags internos).
5. Consistencia de Tickets: Generación de tickets tras validar stock garantiza inmutabilidad de la compra.

---

## 4. Descripción de Endpoints por Módulo

### 4.1 Auth

Base: `/auth`

1. `POST /auth/login` – Inicia sesión con email y contraseña.
   - Body: `{ email, password }` (LoginDto)
   - Respuesta 200: `{ access_token, refresh_token }` o `{ requires2FA: true }`
   - Errores: 400 credenciales inválidas.
2. `POST /auth/register` – Registra nuevo usuario.
   - Body: `{ firstName, lastName, email, password, roleIds? }` (RegisterDto)
   - Respuesta 201: `ResponseUserDto`
   - Errores: 400 validación, 409 email duplicado.
3. `POST /auth/refresh` – Renueva tokens usando refresh token válido.
   - Body: `{ refresh_token }`
   - Respuesta 200: `{ access_token, refresh_token }`
   - Errores: 401 inválido/expirado.
4. `POST /auth/logout` – Invalida el refresh token.
   - Auth: JWT
   - Respuesta 200: `{ message }`
5. `POST /auth/login-2fa` – Completa login con segundo factor.
   - Body: `{ email, password, totpCode? }`
   - Respuesta 200: tokens.
   - Errores: 400 credenciales o código inválido.
6. `GET /auth/setup-2fa` – Genera secret, QR y backup codes.
   - Auth: JWT
   - Respuesta 200: `{ secret, qrCodeUrl, backupCodes[] }`
7. `POST /auth/enable-2fa` – Habilita 2FA validando TOTP.
   - Body: `{ totpCode }`
   - Respuesta 200: `{ message }`
   - Errores: 400 código inválido / ya habilitado.
8. `POST /auth/disable-2fa` – Deshabilita 2FA.
   - Body: `{ code }`
   - Respuesta 200: `{ message }`
9. `POST /auth/verify-2fa` – Verifica código (diagnóstico).
   - Body: `{ code }`
   - Respuesta 200: `{ isValid }`

### 4.2 Users

Base: `/users`
Permisos: creación, lectura, actualización, eliminación según PermissionEnum.

1. `POST /users` – Crea usuario (ADMIN).
   - Body: `CreateUserDto`.
   - Respuesta 201: `ResponseUserDto`.
   - Errores: 400 validación, 409 email duplicado.
2. `GET /users` – Lista usuarios (ADMIN).
   - Respuesta 200: `[ResponseUserDto]`.
3. `GET /users/:id` – Obtiene usuario por ID.
   - Param: `id` (UUID)
   - Respuesta 200 / 404.
4. `GET /users/email/:email` – Busca por email.
   - Respuesta 200 / 404.
5. `PATCH /users/:id` – Actualiza (ADMIN).
   - Body: `UpdateUserDto` (campos opcionales)
   - Respuesta 200 / 400 / 404 / 409.
6. `DELETE /users/:id` – Elimina (ADMIN).
   - Respuesta 204 / 404.

### 4.3 Roles

Base: `/roles` (ADMIN con MANAGE_ROLES)

1. `POST /roles` – Crea rol.
   - Body: `{ name, description?, permissionIds[] }`
   - 201: `ResponseRoleDto`.
   - 409 nombre duplicado.
2. `GET /roles` – Lista roles.
3. `GET /roles/:id` – Rol por ID.
4. `PATCH /roles/:id` – Actualiza rol (nombre/desc/permisos).
5. `DELETE /roles/:id` – Elimina (204) (si no hay restricciones adicionales).

### 4.4 Permissions

Base: `/permissions` (ADMIN con MANAGE_PERMISSIONS)

1. `POST /permissions` – Crea permiso.
2. `GET /permissions` – Lista permisos.
3. `GET /permissions/:id` – Permiso por ID.
4. `PATCH /permissions/:id` – Actualiza permiso.
5. `DELETE /permissions/:id` – Elimina.

### 4.5 Event Categories

Base: `/event-categories`

1. `POST /event-categories` – Crea categoría (permiso CREATE_EVENT_CATEGORY).
2. `GET /event-categories` – Lista categorías (VIEW_EVENT_CATEGORIES).
3. `GET /event-categories/:id` – Categoría por ID.
4. `PATCH /event-categories/:id` – Actualiza.
5. `DELETE /event-categories/:id` – Elimina.

### 4.6 Venues

Base: `/venues`

1. `POST /venues` – Crea venue (CREATE_VENUE).
2. `GET /venues` – Lista venues (VIEW_VENUES).
3. `GET /venues/:id` – Venue por ID.
4. `PATCH /venues/:id` – Actualiza (UPDATE_VENUE).
5. `DELETE /venues/:id` – Elimina (DELETE_VENUE).

### 4.7 Events

Base: `/events`

1. `POST /events` – Crea evento (CREATE_EVENT). Estado inicial DRAFT.
2. `GET /events` – Lista según rol: BUYER (aprobados), ORGANIZER (propios), ADMIN (todos).
3. `GET /events/:id` – Reglas de visibilidad según rol.
4. `PATCH /events/:id` – Actualiza campos (UPDATE_EVENT y propiedad).
5. `PATCH /events/:id/status` – Cambia estado (CHANGE_EVENT_STATUS) con reglas de transición (validación ticket types, no revertir a DRAFT, no cambiar FINISHED/CANCELLED).
6. `DELETE /events/:id` – Elimina (DELETE_EVENT) validando ausencia de compras.

Ticket Types (sub-recursos): 7. `GET /events/:eventId/ticket-types` – Lista tipos (VIEW_EVENTS y acceso permitido). 8. `POST /events/:eventId/ticket-types` – Crea tipo (MANAGE_TICKET_TYPES y propiedad). 9. `PATCH /events/ticket-types/:typeId` – Actualiza tipo. 10. `DELETE /events/ticket-types/:typeId` – Elimina tipo. 11. `POST /events/ticket-types/:typeId/decrement-stock?qty=` – Decrementa stock (uso interno / permisos de gestión).

### 4.8 Purchases

Base: `/purchases`

1. `POST /purchases` – Crea compra (PURCHASE_TICKET) verificando stock y estado del evento.
   - Body: `{ eventId, ticketTypeId, quantity }`
   - Respuesta 201: `ResponsePurchaseDto` (incluye tickets generados).
   - Errores: stock insuficiente, evento inválido, ticket type inexistente.
2. `GET /purchases` – Historial de compras del usuario autenticado (VIEW_PURCHASES).

### 4.9 Tickets

Base: `/tickets`

1. `POST /tickets/validate/:ticketCode` – Valida ticket (VALIDATE_TICKET). Marca uso / verifica duplicados. Accesible para STAFF, ORGANIZER y ADMIN.

### 4.10 Carts

Base: `/carts`

Sistema de carrito de compra con expiración automática (1 hora). Un usuario puede tener múltiples carritos (uno por evento).

1. `POST /carts/items` – Añade ítem al carrito (o incrementa si ya existe).
   - Body: `{ eventId, ticketTypeId, quantity }`
   - Respuesta 201: Carrito con ítems actualizados.
   - Validaciones: stock disponible, evento válido, restricción un-carrito-por-evento.
2. `GET /carts` – Lista carritos activos del usuario autenticado.
   - Respuesta 200: Array de carritos con ítems y totales calculados.
3. `PATCH /carts/items/:id` – Actualiza cantidad exacta de un ítem.
   - Body: `{ quantity }`
   - Respuesta 200 / 400 (stock insuficiente).
4. `DELETE /carts/items/:id` – Elimina ítem del carrito. Si el carrito queda vacío, se elimina automáticamente.
5. `DELETE /carts/:id` – Vacía carrito completo.
6. `POST /carts/:id/checkout` – Checkout directo sin pago.
7. `POST /carts/:id/checkout/mercadopago` – Crea preferencia de pago en MercadoPago.
   - Respuesta 201: `{ preferenceId, initPoint, sandboxInitPoint, cartId }`

**Limpieza automática:** Cron job ejecuta cada 10 minutos eliminando carritos expirados.

### 4.11 Payments (MercadoPago Integration)

Base: `/webhooks`

Integración con MercadoPago Checkout Pro para procesamiento de pagos.

1. `POST /webhooks/mercadopago` – Webhook para notificaciones de MercadoPago.
   - Query params: `id`, `topic`, `type`
   - Maneja notificaciones de tipo `payment` y `merchant_order`.
   - Flujo:
     1. Extrae paymentId de notificación.
     2. Consulta detalles del pago en API de MercadoPago.
     3. Si pago aprobado: crea Purchase, genera Tickets, elimina Cart.
     4. Guarda registro de Payment con status, método, amount.
   - Idempotencia: Verifica si el pago ya fue procesado.

**Configuración requerida:** Variables de entorno `MP_ACCESS_TOKEN`, `MP_PUBLIC_KEY`, `MP_CURRENCY_ID`, `FRONTEND_URL`, `BACKEND_URL`.

---

## 5. Manejo de Errores y Validaciones

- Validaciones de DTO: longitud, formatos (email, UUID), fortaleza de contraseña, arrays únicos, tamaños mínimos/máximos.
- Errores semánticos: transiciones de estado inválidas, stock insuficiente, códigos 2FA incorrectos, duplicados (email, role name, permission name, venue name, category name).
- Errores se expresan con excepciones Nest estándar (`BadRequestException`, `UnauthorizedException`, `ConflictException`, `NotFoundException`, `ForbiddenException`).

---

## 6. Seguridad y Buenas Prácticas

- Hash seguro: `bcrypt` con factor de costo (ej. 12) para contraseñas y refresh tokens.
- Principio de privilegios mínimos: permisos granulares por acción.
- Defense-in-depth: Validaciones en DTO + reglas de negocio en servicios + guards.
- No se exponen hashes ni secretos en respuestas DTO.
- Rotación controlada de refresh tokens (se podría extender con invalidación global o lista negra).
- 2FA robusta con TOTP (otplib) y backup codes de un solo uso.

---

## 7. Flujo Detallado de 2FA (Ejemplo Integrado)

1. Usuario se registra / inicia sesión sin 2FA.
2. Solicita setup (`GET /auth/setup-2fa`): Recibe `secret`, `qrCodeUrl`, `backupCodes`.
3. Escanea QR en app Authenticator (Google Authenticator, Authy, etc.).
4. Envía primer código (`POST /auth/enable-2fa`). Si válido, `twoFactorEnabled = true`.
5. Siguiente login normal (`POST /auth/login`) devuelve `requires2FA: true`.
6. Cliente solicita login con código (`POST /auth/login-2fa`). El backend:
   - Verifica credenciales.
   - Verifica TOTP (ventana de tiempo implícita estándar otplib).
   - Emite tokens si válido.
7. Si el usuario pierde el generador TOTP puede usar un backup code (se consume y elimina). Posteriormente debe regenerar nuevos si se implementa endpoint adicional (opcional futuro).
8. Para desactivar (`POST /auth/disable-2fa`), debe proporcionar TOTP o backup.

---

## 8. Conclusión

La API implementa un modelo robusto de autenticación JWT con soporte de 2FA, autorización granular por permisos, y una capa de persistencia consistente que respalda operaciones de gestión de eventos y ventas de tickets. La documentación detallada y la separación de responsabilidades facilitan mantenibilidad, escalabilidad y auditoría. Este informe permite comprender integralmente el comportamiento, decisiones técnicas y flujo de seguridad del sistema.
