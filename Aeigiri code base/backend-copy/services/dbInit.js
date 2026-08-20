import { db } from '../db/index.js';
import pool from './database.js';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Initialize the database schema using Drizzle migrations and ensure
 * all required Area Manager columns exist on the PostgreSQL 'users' table.
 */
export async function initializeSchema() {
  try {
    console.log('🔄 Checking database schema and column alignment...');

    // 1. Ensure user_role enum includes 'area_manager'
    await pool.query(`
      DO $$ 
      BEGIN
        IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
          ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'area_manager';
        END IF;
      END $$;
    `);

    // 2. Ensure all Area Manager columns exist on the 'users' table and articles table
    await pool.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS email text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS mobile_number text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS gender text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS dob text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_photo text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS state text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS district text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS city_taluk text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS assigned_area text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS employee_id text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS designation text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS joining_date text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS account_status text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS office_address text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS pending_profile text;
      ALTER TABLE articles ADD COLUMN IF NOT EXISTS created_by_id uuid;
    `);

    // Clean up any test/dummy pending profile entries in database
    await pool.query(`UPDATE users SET pending_profile = NULL WHERE pending_profile LIKE '%Sam%' OR pending_profile LIKE '%01234567890%';`).catch(() => {});
    await pool.query(`UPDATE users SET district = '', city_taluk = '' WHERE district = 'Bengaluru Urban' AND city_taluk = 'Bengaluru North' AND (assigned_area IS NULL OR assigned_area NOT LIKE '%Bengaluru%');`).catch(() => {});

    console.log('✅ PostgreSQL users table columns aligned successfully');

    // 3. Run Drizzle migrations
    try {
      await migrate(db, { migrationsFolder: path.join(__dirname, '../migrations') });
      console.log('✅ Database schema is up to date');
    } catch (migErr) {
      console.log('ℹ️ Drizzle migration note:', migErr.message);
    }
  } catch (error) {
    console.error('❌ Failed to initialize database schema:', error.message);
  }
}

export default {
  initializeSchema,
};
