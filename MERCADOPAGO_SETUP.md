# 🛒 MercadoPago Integration - Setup Guide

Este documento explica cómo configurar y probar la integración de pagos con MercadoPago Checkout Pro.

---

## 📋 Prerequisitos

1. ✅ Cuenta de MercadoPago creada
2. ✅ Credenciales de TEST obtenidas
3. ✅ Variables de entorno configuradas

---

## 🔧 Paso 1: Configurar Variables de Entorno

### **Obtener Credenciales de MercadoPago**

1. Ir a: https://www.mercadopago.com/developers/panel/credentials
2. Seleccionar **"Credenciales de prueba"**
3. Copiar:
   - **Access Token** (ej: `TEST-1234567890-abcdef-1234567890-abcdef`)
   - **Public Key** (ej: `TEST-abcdef-1234567890`)

### **Actualizar archivo `.env`**

Añade estas variables a tu archivo `.env`:

```env
# MercadoPago - Payment Gateway
MP_ACCESS_TOKEN=TEST-TU-ACCESS-TOKEN-AQUI
MP_PUBLIC_KEY=TEST-TU-PUBLIC-KEY-AQUI
MP_CURRENCY_ID=COP

# URLs for payment redirects and webhooks
FRONTEND_URL=http://localhost:3001
BACKEND_URL=http://localhost:3000
```

**⚠️ IMPORTANTE:**
- Usa las credenciales de **TEST** (empiezan con `TEST-`)
- El `BACKEND_URL` debe ser una URL pública para webhooks (ver paso 2)

---

## 🌐 Paso 2: Exponer Backend con ngrok (Para Testing Local)

MercadoPago necesita enviar webhooks a una URL **públicamente accesible**. En desarrollo local, usa **ngrok**:

### **Instalar ngrok**

```bash
npm install -g ngrok
```

### **Exponer el puerto 3000**

```bash
ngrok http 3000
```

Verás algo como:
```
Forwarding   https://abc123def456.ngrok.io -> http://localhost:3000
```

### **Actualizar BACKEND_URL**

Copia la URL de ngrok (ej: `https://abc123def456.ngrok.io`) y actualiza tu `.env`:

```env
BACKEND_URL=https://abc123def456.ngrok.io
```

**⚠️ Importante:** Cada vez que reinicies ngrok, la URL cambia. Debes actualizar `.env` y reiniciar el servidor.

---

## 🚀 Paso 3: Iniciar el Servidor

```bash
npm run start:dev
```

Verifica que:
- ✅ El servidor inicie sin errores
- ✅ Las entidades `carts`, `cart_items`, `payments` se sincronicen en la BD
- ✅ Los endpoints estén disponibles en Swagger: http://localhost:3000/docs

---

## 🧪 Paso 4: Probar el Flujo Completo

### **4.1. Autenticarse**

```bash
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "your-password"
}
```

Guarda el `access_token` de la respuesta.

### **4.2. Crear un Evento** (si no existe)

```bash
POST http://localhost:3000/api/events
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json

{
  "title": "Concierto Shakira",
  "description": "Tour El Dorado",
  "date": "2025-12-31T20:00:00Z",
  "status": "ACTIVE",
  "categoryId": "uuid-categoria",
  "venueId": "uuid-venue",
  "organizerId": "uuid-organizador"
}
```

### **4.3. Crear Tipos de Ticket**

```bash
POST http://localhost:3000/api/events/{eventId}/ticket-types
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json

{
  "name": "VIP",
  "description": "Acceso VIP con meet & greet",
  "price": 150000,
  "quantity": 100
}
```

Crea también tipos "General" y "Preferencial" con diferentes precios.

### **4.4. Añadir Items al Carrito**

```bash
POST http://localhost:3000/api/carts/items
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json

{
  "eventId": "uuid-del-evento",
  "ticketTypeId": "uuid-vip",
  "quantity": 2
}
```

Añade más tipos de tickets:

```bash
POST http://localhost:3000/api/carts/items
Authorization: Bearer YOUR_ACCESS_TOKEN

{
  "eventId": "uuid-del-evento",
  "ticketTypeId": "uuid-general",
  "quantity": 3
}
```

### **4.5. Ver el Carrito**

```bash
GET http://localhost:3000/api/carts
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Respuesta esperada:
```json
[
  {
    "id": "cart-uuid",
    "event": {
      "id": "event-uuid",
      "title": "Concierto Shakira"
    },
    "items": [
      {
        "ticketType": { "name": "VIP", "price": 150000 },
        "quantity": 2,
        "subtotal": 300000
      },
      {
        "ticketType": { "name": "General", "price": 50000 },
        "quantity": 3,
        "subtotal": 150000
      }
    ],
    "totalAmount": 450000
  }
]
```

### **4.6. Iniciar Checkout con MercadoPago**

```bash
POST http://localhost:3000/api/carts/{cartId}/checkout/mercadopago
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Respuesta esperada:
```json
{
  "preferenceId": "123456789-abc-def",
  "initPoint": "https://www.mercadopago.com/mco/checkout/start?pref_id=...",
  "sandboxInitPoint": "https://sandbox.mercadopago.com/mco/checkout/start?pref_id=...",
  "cartId": "cart-uuid"
}
```

### **4.7. Completar el Pago**

1. **Copiar la URL** `sandboxInitPoint`
2. **Abrir en el navegador**
3. **Pagar con tarjeta de prueba:**

   | Tarjeta | Número | CVV | Fecha | Resultado |
   |---------|--------|-----|-------|-----------|
   | Mastercard | 5031 7557 3453 0604 | 123 | 11/25 | ✅ Aprobada |
   | Visa | 4509 9535 6623 3704 | 123 | 11/25 | ✅ Aprobada |
   | Mastercard | 5031 4332 1540 6351 | 123 | 11/25 | ❌ Rechazada |

   **Datos del titular:**
   - Nombre: APRO (para aprobar) o OTHE (para rechazar)
   - Apellido: Cualquiera
   - Email: test@test.com
   - DNI: 12345678

4. **Completar el pago**
5. **MercadoPago redirige** a `FRONTEND_URL/payment/success`

### **4.8. Verificar el Webhook**

En los logs del servidor deberías ver:

```
[PaymentsController] Webhook received - Topic: payment, Type: payment, ID: 12345678
[PaymentsController] Payment info fetched: Status=approved, Amount=450000
[PaymentsService] Preference created: abc123 for cart cart-uuid
[PaymentsController] Payment approved and purchase created: purchase-uuid
```

### **4.9. Verificar la Compra**

```bash
GET http://localhost:3000/api/purchases
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Deberías ver:
```json
[
  {
    "id": "purchase-uuid",
    "totalAmount": 450000,
    "status": "COMPLETED",
    "event": {
      "title": "Concierto Shakira"
    },
    "tickets": [
      { "ticketCode": "ABC12345", "ticketType": "VIP" },
      { "ticketCode": "DEF67890", "ticketType": "VIP" },
      { "ticketCode": "GHI11111", "ticketType": "General" },
      { "ticketCode": "JKL22222", "ticketType": "General" },
      { "ticketCode": "MNO33333", "ticketType": "General" }
    ]
  }
]
```

### **4.10. Verificar que el Carrito se Eliminó**

```bash
GET http://localhost:3000/api/carts
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Debería retornar array vacío: `[]`

---

## 🔍 Verificar Webhooks en MercadoPago

Puedes ver los webhooks enviados en:
https://www.mercadopago.com/developers/panel/notifications/webhooks

---

## 🐛 Troubleshooting

### **Problema: Webhook no se ejecuta**

**Causa:** BACKEND_URL no es públicamente accesible

**Solución:**
1. Verifica que ngrok esté corriendo
2. Copia la URL correcta de ngrok a `.env`
3. Reinicia el servidor NestJS

### **Problema: "Error creating payment preference"**

**Causa:** MP_ACCESS_TOKEN inválido o expirado

**Solución:**
1. Verifica que el token empiece con `TEST-`
2. Regenera el token en el panel de MercadoPago
3. Actualiza `.env`

### **Problema: Purchase no se crea después del pago**

**Causa:** Webhook falla por error en el código

**Solución:**
1. Revisa los logs del servidor para ver el error
2. Verifica que el carrito aún exista antes del pago
3. Verifica que el evento esté en estado ACTIVE

### **Problema: "Cart already contains items from event X"**

**Causa:** Intentas añadir items de un evento diferente al que ya tienes en el carrito

**Solución:**
1. Vacía el carrito: `DELETE /api/carts/{cartId}`
2. Añade items del nuevo evento

---

## 📊 Endpoints Disponibles

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/carts/items` | Añadir ítem al carrito |
| GET | `/api/carts` | Ver mis carritos activos |
| PATCH | `/api/carts/items/:id` | Actualizar cantidad de ítem |
| DELETE | `/api/carts/items/:id` | Remover ítem del carrito |
| DELETE | `/api/carts/:id` | Vaciar carrito completo |
| POST | `/api/carts/:id/checkout` | Checkout directo (sin pago) |
| **POST** | **`/api/carts/:id/checkout/mercadopago`** | **Crear preferencia de pago** |
| POST | `/api/webhooks/mercadopago` | Webhook de MercadoPago |

---

## 🔐 Notas de Seguridad

1. **Nunca** commitear el `.env` con credenciales reales
2. En producción:
   - Usar credenciales de **PRODUCCIÓN**
   - Configurar HTTPS para BACKEND_URL
   - Validar firmado de webhooks de MercadoPago
3. Implementar rate limiting en webhooks
4. Verificar siempre los montos del pago contra el carrito

---

## 📚 Referencias

- **Documentación MercadoPago:** https://www.mercadopago.com/developers/es/docs/checkout-pro
- **Tarjetas de prueba:** https://www.mercadopago.com/developers/es/docs/checkout-pro/additional-content/test-cards
- **Webhooks:** https://www.mercadopago.com/developers/es/docs/your-integrations/notifications/webhooks
- **ngrok:** https://ngrok.com/docs

---

## ✅ Checklist de Testing

- [ ] Credenciales de TEST configuradas
- [ ] ngrok corriendo y URL actualizada en `.env`
- [ ] Servidor NestJS corriendo sin errores
- [ ] Evento creado con status ACTIVE
- [ ] Tipos de ticket creados con inventario
- [ ] Carrito creado con múltiples items
- [ ] Preferencia de pago creada exitosamente
- [ ] Pago completado con tarjeta de prueba
- [ ] Webhook recibido y procesado
- [ ] Purchase creada con tickets generados
- [ ] Carrito eliminado después de compra
- [ ] Inventario de tickets decrementado

---

¡Listo para producción! 🚀
