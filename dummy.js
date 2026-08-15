require('dotenv').config();
const { Client } = require('pg');
const bcrypt = require('bcryptjs');

async function createDummy() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const hash = await bcrypt.hash('password123', 10);
    await client.query(
      'INSERT INTO users (email, password, display_name, first_name) VALUES ($1, $2, $3, $4)',
      ['test@example.com', hash, 'Test User', 'Test']
    );
    console.log('Dummy user created!');
  } catch (e) {
    console.error(e);
  } finally {
    await client.end();
  }
}
createDummy();
