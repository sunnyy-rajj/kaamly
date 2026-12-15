const fs = require('fs');
const path = require('path');

const { db, driver, dbFile, withInitLock } = require('./connection');

/** Applies the schema (idempotent) and returns the connection. */
async function initDatabase() {
  const schemaName = driver === 'pg' ? 'schema.pg.sql' : 'schema.sql';
  const schemaPath = path.join(__dirname, schemaName);
  const schema = fs.readFileSync(schemaPath, 'utf8');
  await db.exec(schema);
  return db;
}

module.exports = {
  db,
  driver,
  dbFile,
  initDatabase,
  withInitLock,
  ...require('./connection'),
};
