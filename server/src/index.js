const { env, validateEnv } = require('./config/env');
const { pool } = require('./config/db');
const { createApp } = require('./app');

async function start() {
  validateEnv();

  try {
    await pool.query('SELECT 1');
    console.log('Connected to PostgreSQL database.');
  } catch (err) {
    console.error('Failed to connect to PostgreSQL:', err.message);
    process.exit(1);
  }

  const app = createApp(pool);
  app.listen(env.port, () => {
    console.log(`Sweety API listening on http://localhost:${env.port}`);
  });
}

start();
