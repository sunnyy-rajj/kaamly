const fs = require('fs');
const path = require('path');

const { db, driver, dbFile } = require('./connection');

/** Applies the schema (idempotent) and returns the connection. */
function initDatabase() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schema);
  return db;
}

module.exports = { db, driver, dbFile, initDatabase, ...require('./connection') };
