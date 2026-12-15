const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const rootDir = path.join(__dirname, '..');

const config = {
  env: process.env.NODE_ENV || 'development',
  host: process.env.HOST || '127.0.0.1',
  port: Number(process.env.PORT) > 0 ? Number(process.env.PORT) : 5000,
  jwtSecret: process.env.JWT_SECRET || 'kaamly-local-development-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  databaseUrl: process.env.DATABASE_URL || '',
  dbFile: process.env.DB_FILE || path.join(rootDir, 'database', 'kaamly.db'),
  uploadDir: process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.join(rootDir, 'uploads'),
  maxUploadBytes: 3 * 1024 * 1024,
  /** Allowed browser origins for CORS. Vite dev server runs on 5173. */
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  seedOnStart: process.env.SEED_ON_START !== 'false',
  /** Supabase Auth (email OTP). Empty values disable the email-code login. */
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  supabaseServiceKey: process.env.SUPABASE_SERVICE_KEY || '',
  version: '1.0.0',
};

module.exports = config;
