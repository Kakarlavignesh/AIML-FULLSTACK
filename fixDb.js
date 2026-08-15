require('dotenv').config();
const { Client } = require('pg');

async function fixDb() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });

  try {
    await client.connect();
    console.log("Connected to Neon PostgreSQL");
    
    // Attempt to alter the embedding column to vector(3072)
    // First we might have to drop the column and recreate it if it contains data that can't be cast, but since it's empty or we can just alter type.
    // Altering a vector column type usually requires a USING clause or just dropping and recreating.
    // Since we don't care about old chunks right now, we can just drop and add.
    await client.query('ALTER TABLE document_chunks DROP COLUMN embedding;');
    await client.query('ALTER TABLE document_chunks ADD COLUMN embedding vector(3072);');

    console.log("Successfully updated document_chunks to use vector(3072)");
  } catch (err) {
    console.error("Error fixing DB:", err);
  } finally {
    await client.end();
  }
}

fixDb();
