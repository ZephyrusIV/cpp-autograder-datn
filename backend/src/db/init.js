import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool } from './pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sqlDir = path.resolve(__dirname, '../../sql');

const SAMPLE_USERS = [
  {
    username: 'admin',
    fullName: 'Giảng viên Quản trị',
    password: 'Admin@123',
    role: 'admin',
  },
  {
    username: 'student',
    fullName: 'Nguyễn Văn A',
    password: 'Student@123',
    role: 'student',
  },
];

async function seedUsers(client) {
  for (const user of SAMPLE_USERS) {
    const passwordHash = await bcrypt.hash(user.password, 10);
    await client.query(
      `INSERT INTO users (username, full_name, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (username) DO NOTHING`,
      [user.username, user.fullName, passwordHash, user.role]
    );
  }
  console.log('Seeded default admin and student accounts (idempotent).');
}

async function initDatabase() {
  const client = await pool.connect();
  try {
    const files = (await fs.readdir(sqlDir)).filter((f) => f.endsWith('.sql')).sort();
    await client.query('BEGIN');
    for (const file of files) {
      const sql = await fs.readFile(path.join(sqlDir, file), 'utf8');
      await client.query(sql);
      console.log(`Executed ${file}`);
    }
    await seedUsers(client);
    await client.query('COMMIT');
    console.log('Database initialization completed.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

initDatabase().catch((error) => {
  console.error('Database initialization failed:', error);
  process.exit(1);
});
