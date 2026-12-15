/**
 * Database connection supporting PostgreSQL (via DATABASE_URL) and SQLite.
 *
 * When DATABASE_URL is configured (e.g. Supabase Postgres in production/Vercel),
 * queries run against a shared pg Pool so all serverless instances see the same
 * data. Otherwise it falls back to SQLite (better-sqlite3 / node:sqlite / bun:sqlite).
 *
 * Both drivers expose the same async prepare/get/all/run, exec, and transaction API.
 */
const fs = require('fs');
const path = require('path');
const { AsyncLocalStorage } = require('async_hooks');

const config = require('../config');

const txStorage = new AsyncLocalStorage();

/** Returns an ISO-8601 UTC timestamp, used for all updated_at writes. */
function nowIso() {
  return new Date().toISOString();
}

/**
 * Translates SQLite-style `?` placeholders and case-insensitive `LIKE` into
 * PostgreSQL `$1, $2, ...` and `ILIKE`, leaving single-quoted literals untouched.
 */
function translateSqlForPg(sql) {
  let out = '';
  let paramIndex = 0;
  let inSingleQuote = false;
  let i = 0;

  while (i < sql.length) {
    const ch = sql[i];

    if (inSingleQuote) {
      out += ch;
      if (ch === "'") {
        if (sql[i + 1] === "'") {
          out += "'";
          i += 2;
          continue;
        }
        inSingleQuote = false;
      }
      i += 1;
      continue;
    }

    if (ch === "'") {
      inSingleQuote = true;
      out += ch;
      i += 1;
      continue;
    }

    if (ch === '?') {
      paramIndex += 1;
      out += `$${paramIndex}`;
      i += 1;
      continue;
    }

    if (
      (ch === 'L' || ch === 'l') &&
      sql.slice(i, i + 4).toLowerCase() === 'like' &&
      (i === 0 || !/[a-zA-Z0-9_]/.test(sql[i - 1])) &&
      (i + 4 >= sql.length || !/[a-zA-Z0-9_]/.test(sql[i + 4]))
    ) {
      out += 'ILIKE';
      i += 4;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

function createPgDriver(databaseUrl) {
  const { Pool } = require('pg');

  function makePool(url) {
    let isLocal = false;
    try {
      const host = new URL(url).hostname;
      isLocal = host === 'localhost' || host === '127.0.0.1';
    } catch (_) {
      isLocal = false;
    }

    return new Pool({
      connectionString: url,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000,
    });
  }

  let pool = makePool(databaseUrl);
  let poolVerified = false;

  async function ensurePool() {
    if (poolVerified) return pool;

    try {
      const client = await pool.connect();
      client.release();
      poolVerified = true;
      return pool;
    } catch (error) {
      const altUrl = databaseUrl.replace('aws-0-', 'aws-1-');
      if (altUrl !== databaseUrl) {
        try {
          await pool.end();
        } catch (_) {}
        pool = makePool(altUrl);
        const client = await pool.connect();
        client.release();
        poolVerified = true;
        return pool;
      }
      throw error;
    }
  }

  async function runQuery(sql, params = []) {
    const activeTx = txStorage.getStore();
    if (activeTx) {
      return activeTx.query(sql, params);
    }
    const activePool = await ensurePool();
    return activePool.query(sql, params);
  }

  const db = {
    prepare(sql) {
      const pgSql = translateSqlForPg(sql);
      return {
        async get(...params) {
          const result = await runQuery(pgSql, params);
          return result.rows[0];
        },
        async all(...params) {
          const result = await runQuery(pgSql, params);
          return result.rows;
        },
        async run(...params) {
          const insertMatch = pgSql.match(/^\s*INSERT\s+INTO\s+([a-zA-Z_][a-zA-Z0-9_]*)/i);
          const tableName = insertMatch ? insertMatch[1].toLowerCase() : '';
          const needsReturning =
            insertMatch &&
            !/\bRETURNING\b/i.test(pgSql) &&
            tableName !== 'worker_skills' &&
            tableName !== 'job_skills';

          const finalSql = needsReturning
            ? `${pgSql.replace(/;\s*$/, '')} RETURNING id`
            : pgSql;

          const result = await runQuery(finalSql, params);
          const id = result.rows?.[0]?.id;
          return {
            lastInsertRowid: id != null ? Number(id) : undefined,
            changes: result.rowCount || 0,
          };
        },
      };
    },
    async exec(sql) {
      await runQuery(sql);
    },
  };

  async function transaction(fn) {
    if (txStorage.getStore()) {
      return fn();
    }

    const activePool = await ensurePool();
    const client = await activePool.connect();
    try {
      await client.query('BEGIN');
      const result = await txStorage.run(client, fn);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch (_) {
        // ignore rollback failures
      }
      throw error;
    } finally {
      client.release();
    }
  }

  async function withInitLock(fn) {
    const activePool = await ensurePool();
    const client = await activePool.connect();
    try {
      await client.query('SELECT pg_advisory_lock(748291)');
      return await fn();
    } finally {
      try {
        await client.query('SELECT pg_advisory_unlock(748291)');
      } catch (_) {}
      client.release();
    }
  }

  let safeTarget = 'postgresql';
  try {
    safeTarget = `postgresql://${new URL(databaseUrl).host}`;
  } catch (_) {}

  return {
    db,
    driver: 'pg',
    dbFile: safeTarget,
    transaction,
    withInitLock,
  };
}

function createSqliteDriver() {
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

  const rawDb = driver.create(dbFile);
  rawDb.exec('PRAGMA journal_mode = WAL;');
  rawDb.exec('PRAGMA foreign_keys = ON;');
  rawDb.exec('PRAGMA busy_timeout = 5000;');

  let txDepth = 0;
  let txQueue = Promise.resolve();

  const db = {
    prepare(sql) {
      const stmt = rawDb.prepare(sql);
      return {
        async get(...params) {
          return stmt.get(...params);
        },
        async all(...params) {
          return stmt.all(...params);
        },
        async run(...params) {
          return stmt.run(...params);
        },
      };
    },
    async exec(sql) {
      rawDb.exec(sql);
    },
  };

  async function transaction(fn) {
    if (txStorage.getStore()) {
      return fn();
    }

    const runTx = async () => {
      txDepth += 1;
      rawDb.exec('BEGIN');
      try {
        const result = await txStorage.run(true, fn);
        rawDb.exec('COMMIT');
        return result;
      } catch (error) {
        try {
          rawDb.exec('ROLLBACK');
        } catch (_) {}
        throw error;
      } finally {
        txDepth -= 1;
      }
    };

    const next = txQueue.then(runTx, runTx);
    txQueue = next.catch(() => {});
    return next;
  }

  return {
    db,
    driver: driver.name,
    dbFile,
    transaction,
    withInitLock: async (fn) => fn(),
  };
}

const active = config.databaseUrl
  ? createPgDriver(config.databaseUrl)
  : createSqliteDriver();

module.exports = {
  db: active.db,
  driver: active.driver,
  dbFile: active.dbFile,
  transaction: active.transaction,
  withInitLock: active.withInitLock,
  nowIso,
};
