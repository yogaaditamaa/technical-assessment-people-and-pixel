import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

// Enforce UTF-8 client encoding for PostgreSQL on Windows
process.env.PGCLIENTENCODING = 'utf-8';

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const query = (text: string, params?: any[]) => pool.query(text, params);