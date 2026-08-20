import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;
const NODE_ENV = process.env.NODE_ENV || 'development';
const IS_PRODUCTION = NODE_ENV === 'production';
const shouldUseDbSsl = String(process.env.DATABASE_SSL || (IS_PRODUCTION ? 'true' : 'false')).toLowerCase() === 'true';

if (!DATABASE_URL) {
  console.error('❌ DATABASE_URL is required. Set it in backend/.env before starting the server.');
  process.exit(1);
}

const { Pool } = pg;

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: shouldUseDbSsl ? { rejectUnauthorized: false } : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 15000,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client:', err);
});

export default pool;
