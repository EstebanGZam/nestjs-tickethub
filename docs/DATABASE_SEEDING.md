# 🌱 Database Seeding Guide

This guide explains how to populate your database with initial test data using the seeding system.

## 📋 Table of Contents
1. [Quick Start](#quick-start)
2. [What Gets Seeded](#what-gets-seeded)
3. [How It Works](#how-it-works)
4. [Troubleshooting](#troubleshooting)

---

## Quick Start

### Prerequisites
Make sure your PostgreSQL database is running:
```bash
docker compose up -d
```

### Run the Seeder
Execute the seed command from your terminal:
```bash
npm run seed
```

**Expected Output:**
```
🌱 Starting database seeding...
[SeedService] Clearing existing data...
[SeedService] Seeding permissions...
[SeedService] Created 28 permissions
[SeedService] Seeding roles...
[SeedService] Assigning permissions to ADMINISTRATOR role...
[SeedService] Assigning permissions to ORGANIZER role...
[SeedService] Assigning permissions to BUYER role...
[SeedService] Assigning permissions to STAFF role...
[SeedService] Created 4 roles with permissions
[SeedService] Seeding users...
[SeedService] Created 6 users (1 admin, 2 organizers, 2 buyers, 1 staff)
[SeedService] Seeding event categories...
[SeedService] Created 5 event categories
[SeedService] Seeding venues...
[SeedService] Created 4 venues
[SeedService] Seeding events...
[SeedService] Created 4 events
[SeedService] Seeding ticket types...
[SeedService] Created 9 ticket types
[SeedService] Database seeding completed!
✅ Seeding completed successfully!
📊 Summary:
{
  "permissions": 28,
  "roles": 4,
  "users": 6,
  "categories": 5,
  "venues": 4,
  "events": 4,
  "message": "Database seeded successfully"
}
```

---

## What Gets Seeded

### 1. **Permissions (28 total)**
All system permissions for RBAC:
- Event permissions (VIEW_EVENTS, CREATE_EVENT, UPDATE_EVENT, DELETE_EVENT, etc.)
- Ticket type permissions (MANAGE_TICKET_TYPES)
- Ticket validation permissions (VALIDATE_TICKET)
- Venue permissions (VIEW_VENUES, CREATE_VENUE, UPDATE_VENUE, DELETE_VENUE)
- Event category permissions (VIEW_EVENT_CATEGORIES, CREATE_EVENT_CATEGORY, etc.)
- Purchase permissions (PURCHASE_TICKET, VIEW_PURCHASES, VIEW_ALL_PURCHASES, etc.)
- User management permissions (VIEW_USERS, CREATE_USER, UPDATE_USER, DELETE_USER, ASSIGN_ROLES)
- Role and permission management (MANAGE_ROLES, MANAGE_PERMISSIONS)

### 2. **Roles (4 total)**
Four roles with specific permission assignments:

| Role | Permissions | Description |
|------|-------------|-------------|
| **ADMINISTRATOR** | All 28 permissions | Full system access |
| **ORGANIZER** | 9 permissions | Can create and manage their own events |
| **BUYER** | 5 permissions | Can view events and purchase tickets |
| **STAFF** | 2 permissions | Can validate tickets at event entrance |

### 3. **Users (6 total)**
Test users with different roles:

| Email | Role | Name | Password |
|-------|------|------|----------|
| `admin@tickethub.com` | ADMINISTRATOR | Admin System | `Password123!` |
| `organizer@tickethub.com` | ORGANIZER | Carlos Organizer | `Password123!` |
| `maria.events@tickethub.com` | ORGANIZER | Maria Events | `Password123!` |
| `buyer@tickethub.com` | BUYER | Juan Perez | `Password123!` |
| `ana.garcia@tickethub.com` | BUYER | Ana Garcia | `Password123!` |
| `staff@tickethub.com` | STAFF | Pedro Validator | `Password123!` |

### 4. **Event Categories (5 total)**
- Concierto (Concerts and live shows)
- Deportes (Sports events)
- Teatro (Theater performances)
- Comedia (Stand-up comedy shows)
- Conferencia (Conferences and corporate events)

### 5. **Venues (4 total)**
- Movistar Arena (15,000 capacity)
- Estadio Deportivo (48,000 capacity)
- Teatro Municipal (1,500 capacity)
- Centro de Convenciones (5,000 capacity)

### 6. **Events (4 total)**
Sample events with different statuses:
- "Concierto de Salsa - Grupo Niche" (ACTIVE)
- "America vs Deportivo Cali - Clásico Vallecaucano" (ACTIVE)
- "Festival de Jazz" (PRE_SALE)
- "Hamlet - Obra de Teatro" (DRAFT)

### 7. **Ticket Types**
Three ticket types for each active/pre-sale event:
- General (50,000 COP, 1000 available)
- VIP (150,000 COP, 200 available)
- Preferente (80,000 COP, 500 available)

---

## How It Works

### Architecture

The seeding system consists of three components:

1. **SeedService** (`src/modules/seed/seed.service.ts`)
   - Contains all seeding logic
   - Clears existing data before seeding
   - Creates entities in dependency order

2. **Seed Script** (`src/scripts/seed.ts`)
   - Standalone script that runs independently
   - Uses NestFactory to create application context
   - Executes SeedService and exits

3. **NPM Script** (defined in `package.json`)
   ```json
   "seed": "ts-node -r tsconfig-paths/register src/scripts/seed.ts"
   ```

### Execution Flow

```
npm run seed
    ↓
ts-node executes src/scripts/seed.ts
    ↓
Creates NestJS application context
    ↓
Gets SeedService instance
    ↓
Calls seedService.seed()
    ↓
    ├─ Clear existing data
    ├─ Seed permissions
    ├─ Seed roles (with permission assignments)
    ├─ Seed users (with role assignments)
    ├─ Seed event categories
    ├─ Seed venues
    ├─ Seed events
    └─ Seed ticket types
    ↓
Close application context
    ↓
Exit process
```

### Data Clearing

**⚠️ WARNING:** The seeder clears ALL existing data before seeding:
- Ticket types
- Events
- Venues
- Event categories
- User-role assignments
- Role-permission assignments
- Users
- Roles
- Permissions

If you want to keep existing data, comment out the `clearDatabase()` call in `seed.service.ts` (line 46).

---

## Troubleshooting

### Error: "ECONNREFUSED" or "Connection refused"
**Problem:** Database is not running.

**Solution:**
```bash
docker compose up -d
docker compose ps  # Verify PostgreSQL container is running
```

### Error: "relation does not exist"
**Problem:** Database tables haven't been created yet.

**Solution:** Start the application once to let TypeORM create the schema:
```bash
npm run start:dev
# Wait for "Nest application successfully started"
# Press Ctrl+C to stop
npm run seed
```

Alternatively, ensure `synchronize: true` is set in your TypeORM configuration (for development only).

### Error: "Cannot find module" or TypeScript errors
**Problem:** Dependencies not installed or TypeScript compilation issue.

**Solution:**
```bash
npm install
npm run build
npm run seed
```

### Seed runs but data doesn't appear
**Problem:** Connecting to wrong database.

**Solution:** Check your `.env` file:
```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=your_user
DB_PASSWORD=your_password
DB_NAME=tickethub_nest
```

### Want to re-seed without restarting the app?
Just run the seed command again:
```bash
npm run seed
```
The seeder will clear and repopulate all data automatically.

---

## Advanced Usage

### Modify Seed Data

Edit `src/modules/seed/seed.service.ts` to customize:
- User credentials
- Event details
- Venue information
- Permission assignments

### Add Custom Seeders

Create new private methods in `SeedService`:
```typescript
private async seedCustomData(): Promise<void> {
  // Your custom seeding logic
}
```

Then call it from the main `seed()` method:
```typescript
async seed(): Promise<{ message: string; summary: object }> {
  // ... existing code
  await this.seedCustomData();
  // ... existing code
}
```

---

## Integration with Testing

The seed script is perfect for:
- **Manual testing**: Reset database to known state
- **E2E tests**: Populate test database before running tests
- **CI/CD pipelines**: Setup test environment
- **Demos**: Quick setup with realistic data

---

## Security Notes

1. **Development Only**: The seed command is intended for development and testing environments only.
2. **Default Passwords**: All seeded users use the password `Password123!` - never use this in production.
3. **Data Clearing**: The seeder clears all data - never run in production.

---
