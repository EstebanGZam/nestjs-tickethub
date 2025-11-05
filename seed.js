// seed.js
import { Client } from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const {
  DB_HOST = 'localhost',
  DB_PORT = 5432,
  DB_USER = 'user',
  DB_PASSWORD = 'password',
  DB_NAME = 'tickethub_nest',
} = process.env;

console.log('🔗 Conectando a:', { DB_HOST, DB_PORT, DB_USER, DB_NAME });

const client = new Client({
  host: DB_HOST,
  port: DB_PORT,
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
});

const roles = [
  { name: 'ADMINISTRATOR', description: 'Superusuario con acceso total.' },
  { name: 'ORGANIZER', description: 'Organizador de eventos.' },
  { name: 'BUYER', description: 'Comprador de boletos.' },
];

const permissions = [
  // --- ADMINISTRATOR ---
  // Gestión general (opcional, si lo usas para acceso a la página principal de usuarios)
  { name: 'manage_users', description: 'Gestionar usuarios (acceso general)', role: 'ADMINISTRATOR' },
  // Permisos CRUD específicos requeridos por el frontend
  { name: 'create_user', description: 'Crear nuevos usuarios', role: 'ADMINISTRATOR' },
  { name: 'read_user', description: 'Ver detalles de usuarios', role: 'ADMINISTRATOR' },
  { name: 'update_user', description: 'Editar usuarios existentes', role: 'ADMINISTRATOR' },
  { name: 'delete_user', description: 'Eliminar usuarios', role: 'ADMINISTRATOR' },

  // Otros módulos administrativos
  { name: 'manage_roles', description: 'Gestionar roles', role: 'ADMINISTRATOR' },
  { name: 'manage_permissions', description: 'Gestionar permisos', role: 'ADMINISTRATOR' },

  // --- ORGANIZER ---
  { name: 'create_event', description: 'Crear evento', role: 'ORGANIZER' },
  { name: 'edit_event', description: 'Editar evento', role: 'ORGANIZER' },
  { name: 'delete_event', description: 'Eliminar evento', role: 'ORGANIZER' },
  { name: 'view_my_events', description: 'Ver mis eventos', role: 'ORGANIZER' },

  // --- BUYER ---
  { name: 'buy_ticket', description: 'Comprar boleto', role: 'BUYER' },
  { name: 'view_purchases', description: 'Ver historial de compras', role: 'BUYER' },
  { name: 'rate_event', description: 'Calificar evento', role: 'BUYER' },
];

const users = [
  {
    firstName: 'Super',
    lastName: 'Admin',
    email: 'admin@tickethub.com',
    password: 'AdminPass123!',
    role: 'ADMINISTRATOR',
  },
  {
    firstName: 'Oscar',
    lastName: 'Organizer',
    email: 'organizer@tickethub.com',
    password: 'OrganizerPass123!',
    role: 'ORGANIZER',
  },
  {
    firstName: 'Bea',
    lastName: 'Buyer',
    email: 'buyer@tickethub.com',
    password: 'BuyerPass123!',
    role: 'BUYER',
  },
];

async function seed() {
  try {
    await client.connect();

    // Limpia tablas (en orden inverso a las dependencias FK)
    console.log('🧹 Limpiando tablas...');
    // Asegúrate de que el orden respete tus FKs.
    // Si tienes ON DELETE CASCADE configurado en la BD, algunas podrían omitirse,
    // pero es más seguro hacerlo explícito.
    await client.query('TRUNCATE TABLE user_roles CASCADE');
    await client.query('TRUNCATE TABLE role_permissions CASCADE');
    await client.query('TRUNCATE TABLE users CASCADE');
    await client.query('TRUNCATE TABLE roles CASCADE');
    await client.query('TRUNCATE TABLE permissions CASCADE');

    // Crea roles
    const roleIds = {};
    console.log('🔨 Insertando roles...');
    for (const role of roles) {
      const res = await client.query(
        'INSERT INTO roles (name, description) VALUES ($1, $2) RETURNING id',
        [role.name, role.description]
      );
      roleIds[role.name] = res.rows[0].id;
      console.log(`✅ Rol insertado: ${role.name}`);
    }

    // Crea permisos y los asocia a roles
    console.log('🔨 Insertando permisos y asociándolos...');
    for (const perm of permissions) {
      // 1. Insertar permiso
      const res = await client.query(
        'INSERT INTO permissions (name, description) VALUES ($1, $2) RETURNING id',
        [perm.name, perm.description]
      );
      const permId = res.rows[0].id;

      // 2. Asociar al rol correspondiente
      if (roleIds[perm.role]) {
        await client.query(
          'INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2)',
          [roleIds[perm.role], permId]
        );
        console.log(`✅ Permiso '${perm.name}' asignado a '${perm.role}'`);
      } else {
        console.warn(`⚠️ Rol '${perm.role}' no encontrado para permiso '${perm.name}'`);
      }
    }

    // Crea usuarios y los asocia a roles
    console.log('🔨 Insertando usuarios...');
    for (const user of users) {
      const passwordHash = await bcrypt.hash(user.password, 10);
      const res = await client.query(
        'INSERT INTO users (first_name, last_name, email, password_hash) VALUES ($1, $2, $3, $4) RETURNING id',
        [user.firstName, user.lastName, user.email, passwordHash]
      );
      const userId = res.rows[0].id;

      if (roleIds[user.role]) {
        await client.query(
          'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)',
          [userId, roleIds[user.role]]
        );
        console.log(`✅ Usuario '${user.email}' creado con rol '${user.role}'`);
      }
    }

    console.log('✅✅ SEED COMPLETADO EXITOSAMENTE ✅✅');
  } catch (err) {
    console.error('❌ Error durante el seed:', err);
  } finally {
    await client.end();
  }
}

seed();