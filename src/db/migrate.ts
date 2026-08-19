import fs from 'fs';
import path from 'path';
import { Client } from 'pg';
import { pool } from './index';
import dotenv from 'dotenv';

dotenv.config();

export async function runMigrations() {
  const dbUrl = process.env.DATABASE_URL || 'postgres://root@localhost:5432/media_monitoring';
  
  let targetDbName = 'media_monitoring';
  let postgresUrl = 'postgres://root@localhost:5432/postgres';

  try {
    const parsedUrl = new URL(dbUrl);
    targetDbName = parsedUrl.pathname.replace(/^\//, '') || 'media_monitoring';
    const auth = parsedUrl.username ? `${parsedUrl.username}${parsedUrl.password ? ':' + parsedUrl.password : ''}@` : '';
    postgresUrl = `${parsedUrl.protocol}//${auth}${parsedUrl.hostname}:${parsedUrl.port || 5432}/postgres`;
  } catch (e) {
  }

  // Create DB if missing
  const rootClient = new Client({ connectionString: postgresUrl });
  try {
    await rootClient.connect();
    const checkRes = await rootClient.query(
      `SELECT 1 FROM pg_database WHERE datname = $1;`,
      [targetDbName]
    );

    if (checkRes.rowCount === 0) {
      console.log(`⏳ Membuat database "${targetDbName}"...`);
      await rootClient.query(`CREATE DATABASE "${targetDbName}";`);
      console.log(`✅ Database "${targetDbName}" berhasil dibuat.`);
    }
  } catch (err: any) {
  } finally {
    await rootClient.end().catch(() => {});
  }

  // Run schema.sql
  try {
    const schemaPath = path.join(__dirname, '../../schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');
    console.log('⏳ Menjalankan migrasi database...');
    await pool.query(sql);
    console.log('✅ Migrasi database berhasil dijalankan.');
  } catch (error) {
    console.error('❌ Gagal menjalankan migrasi:', error);
  }
}

if (require.main === module) {
  runMigrations()
    .then(() => pool.end())
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}