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
  // ADMINISTRATOR
  {
    name: 'manage_users',
    description: 'Gestionar usuarios',
    role: 'ADMINISTRATOR',
  },
  {
    name: 'manage_roles',
    description: 'Gestionar roles',
    role: 'ADMINISTRATOR',
  },
  {
    name: 'manage_permissions',
    description: 'Gestionar permisos',
    role: 'ADMINISTRATOR',
  },
  // ORGANIZER
  { name: 'create_event', description: 'Crear evento', role: 'ORGANIZER' },
  { name: 'edit_event', description: 'Editar evento', role: 'ORGANIZER' },
  { name: 'delete_event', description: 'Eliminar evento', role: 'ORGANIZER' },
  // BUYER
  { name: 'buy_ticket', description: 'Comprar boleto', role: 'BUYER' },
  { name: 'view_purchases', description: 'Ver compras', role: 'BUYER' },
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
  await client.connect();

  // Limpia tablas (opcional, solo para desarrollo)
  console.log('🧹 Limpiando tablas...');
  await client.query('DELETE FROM user_roles');
  await client.query('DELETE FROM role_permissions');
  await client.query('DELETE FROM permissions');
  await client.query('DELETE FROM roles');
  await client.query('DELETE FROM users');

  // Crea roles
  const roleIds = {};
  console.log('🔨 Insertando roles...');
  for (const role of roles) {
    try {
      const res = await client.query(
        'INSERT INTO roles (name, description) VALUES ($1, $2) RETURNING id',
        [role.name, role.description],
      );
      roleIds[role.name] = res.rows[0].id;
      console.log(`✅ Rol insertado: ${role.name} (ID: ${res.rows[0].id})`);
    } catch (err) {
      console.error(`❌ Error insertando rol ${role.name}:`, err.message);
    }
  }

  // Crea permisos y los asocia a roles
  const permissionIds = {};
  console.log('🔨 Insertando permisos...');
  for (const perm of permissions) {
    try {
      const res = await client.query(
        'INSERT INTO permissions (name, description) VALUES ($1, $2) RETURNING id',
        [perm.name, perm.description],
      );
      permissionIds[perm.name] = res.rows[0].id;
      await client.query(
        'INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2)',
        [roleIds[perm.role], res.rows[0].id],
      );
      console.log(
        `✅ Permiso insertado: ${perm.name} (ID: ${res.rows[0].id}) para rol ${perm.role}`,
      );
    } catch (err) {
      console.error(`❌ Error insertando permiso ${perm.name}:`, err.message);
    }
  }

  // Crea usuarios y los asocia a roles
  console.log('🔨 Insertando usuarios...');
  for (const user of users) {
    try {
      const passwordHash = await bcrypt.hash(user.password, 10);
      const res = await client.query(
        'INSERT INTO users (first_name, last_name, email, password_hash) VALUES ($1, $2, $3, $4) RETURNING id',
        [user.firstName, user.lastName, user.email, passwordHash],
      );
      const userId = res.rows[0].id;
      await client.query(
        'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)',
        [userId, roleIds[user.role]],
      );
      console.log(
        `✅ Usuario insertado: ${user.email} (ID: ${userId}) con rol ${user.role}`,
      );
    } catch (err) {
      console.error(`❌ Error insertando usuario ${user.email}:`, err.message);
    }
  }

  await client.end();
  console.log('✅ Seed completado correctamente');
}

seed().catch((err) => {
  console.error('Error en el seed:', err);
  client.end();
});
