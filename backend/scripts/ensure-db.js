require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  database: 'postgres',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

async function run() {
  const { rows } = await pool.query(
    "SELECT 1 FROM pg_database WHERE datname = $1",
    ['erp_db']
  );

  if (rows.length === 0) {
    await pool.query('CREATE DATABASE erp_db');
    console.log('CRIADO');
  } else {
    console.log('EXISTE');
  }

  await pool.end();
}

run().catch((err) => {
  console.error('ERRO:' + err.message);
  process.exit(1);
});
