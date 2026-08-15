const { Pool } = require('pg');
const pgvector = require('pgvector/pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

pool.on('connect', async (client) => {
  await pgvector.registerTypes(client);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool: pool
};
