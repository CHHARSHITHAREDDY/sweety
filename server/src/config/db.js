const { Pool, types } = require('pg');
const { env } = require('./env');

// Return PostgreSQL DATE columns (OID 1082) as raw 'YYYY-MM-DD' strings
// to avoid timezone shifts when serializing dates.
types.setTypeParser(1082, (value) => value);

function createPool(connectionString = env.databaseUrl) {
  return new Pool({
    connectionString,
  });
}

const pool = createPool();

module.exports = { pool, createPool };
