/**
 * SQLite connection with automatic driver selection.
 *
 * Order of preference:
 *   1. better-sqlite3  - the production driver used by Node.js (per project spec)
 *   2. node:sqlite     - built into Node 22+, used when native modules are unavailable
 *   3. bun:sqlite      - used when the API runs on Bun
 *
 * All three expose a compatible prepare/run/get/all API, so the rest of the
 * code never needs to know which driver is active.
 */
const fs = require('fs');
const path = require('path');

const config = require('../config');

function resolveDbFile() {
  const fromEnv = process.env.DB_FILE;
  if (fromEnv) return path.resolve(fromEnv);
  return config.dbFile;
}

function loadDriver() {
  const requested = String(process.env.DB_DRIVER || '').toLowerCase();

  const factories = {
    'better-sqlite3': () => {
      const Database = require('better-sqlite3');
      return (file) => new Database(file);
    },
    'node:sqlite': () => {
      const { DatabaseSync } = require('node:sqlite');
      return (file) => new DatabaseSync(file);
    },
    'bun:sqlite': () => {
      const { Database } = require('bun:sqlite');
      return (file) => new Database(file);
    },
  };

  const order = requested && factories[requested]
    ? [requested]
    : ['better-sqlite3', 'node:sqlite', 'bun:sqlite'];

  for (const name of order) {
    try {
      const create = factories[name]();
      return { name, create };
    } catch (error) {
      // Driver not installed for this runtime - try the next one.
    }
  }

  throw new Error(
    'No SQLite driver found. Install better-sqlite3 (`npm install better-sqlite3`) or use Node 22+ / Bun.'
  );
}

const driver = loadDriver();
const dbFile = resolveDbFile();

fs.mkdirSync(path.dirname(dbFile), { recursive: true });

const db = driver.create(dbFile);

// Pragmas that keep behaviour consistent across all three drivers.
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA busy_timeout = 5000;');

/**
 * Runs `fn` inside a transaction. Supports the drivers that expose
 * `db.transaction()` as well as those that only expose exec().
 */
function transaction(fn) {
  if (typeof db.transaction === 'function') {
    return db.transaction(fn)();
  }

  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch (rollbackError) {
      // ignore rollback failures
    }
    throw error;
  }
}

/** Returns an ISO-8601 UTC timestamp, used for all updated_at writes. */
function nowIso() {
  return new Date().toISOString();
}

module.exports = { db, driver: driver.name, dbFile, transaction, nowIso };
