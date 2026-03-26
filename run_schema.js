const { Client } = require('pg');
const fs = require('fs');

async function main() {
  const schemaPath = '/Users/mac/.gemini/antigravity/brain/f6eeb728-b553-494a-833c-625139396401/supabase_schema.sql';
  const schema = fs.readFileSync(schemaPath, 'utf8');

  // use POSTGRES_URL_NON_POOLING from .env.local
  const client = new Client({
    connectionString: 'postgres://postgres.wdjkyvjkbjogosyjqgrj:kKKe6wIR991Nac2W@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require',
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();
    console.log('Connected to PG');
    await client.query(schema);
    console.log('✅ Schema applied successfully!');
  } catch (err) {
    console.error('Error applying schema:', err);
  } finally {
    await client.end();
  }
}

main();
