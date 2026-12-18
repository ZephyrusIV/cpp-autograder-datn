import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sqlDir = path.resolve(__dirname, '../../sql');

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
