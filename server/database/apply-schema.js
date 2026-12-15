/**
 * Applies the PostgreSQL schema to the database in DATABASE_URL.
 *
 *   bun database/apply-schema.js
 *
 * Safe to run more than once: every statement uses IF NOT EXISTS.
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

function candidateUrls() {
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error('DATABASE_URL is not set');
  const urls = [base];
  // Supabase pooler hosts differ per project age: aws-0- and aws-1-.
  const alt = base.replace('aws-0-', 'aws-1-');
  if (alt !== base) urls.push(alt);
  return urls;
}

async function connect() {
  const errors = [];
  for (const url of candidateUrls()) {
    const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
    try {
      await client.connect();
      const { rows } = await client.query('select version()');
      const host = new URL(url).host;
      console.log(`connected via ${host}: ${rows[0].version.split(',')[0]}`);
      return { client, url };
    } catch (error) {
      errors.push(`${new URL(url).host}: ${error.message}`);
      try { await client.end(); } catch (_) {}
    }
  }
  throw new Error('could not connect:\n' + errors.join('\n'));
}

async function main() {
  const { client, url } = await connect();
  try {
    const schema = fs.readFileSync(path.join(__dirname, 'schema.pg.sql'), 'utf8');
    await client.query(schema);
    console.log('schema applied');

    const { rows } = await client.query(
      `select table_name from information_schema.tables
        where table_schema = 'public' and table_type = 'BASE TABLE'
        order by table_name`
    );
    console.log(`tables (${rows.length}): ${rows.map((r) => r.table_name).join(', ')}`);
    console.log('DATABASE_URL host that worked: ' + new URL(url).host);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
