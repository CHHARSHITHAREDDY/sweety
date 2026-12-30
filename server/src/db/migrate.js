const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

async function migrate(targetPool = pool) {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  await targetPool.query(sql);
}

if (require.main === module) {
  migrate()
    .then(() => {
      console.log('Database schema migrated successfully.');
      return pool.end();
    })
    .catch((err) => {
      console.error('Migration failed:', err.message);
      pool.end().finally(() => process.exit(1));
    });
}

module.exports = { migrate };
