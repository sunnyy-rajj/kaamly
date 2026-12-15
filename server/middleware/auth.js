const { db } = require('../database');
const ApiError = require('../utils/ApiError');
const { verifyToken } = require('../utils/jwt');
const { mapUser } = require('../utils/mappers');

const USER_COLUMNS =
  'id, email, role, full_name, phone, avatar_url, language, status, created_at, updated_at';

async function findUserById(id) {
  const row = await db.prepare(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`).get(id);
  return row ? mapUser(row) : null;
}

function readToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

/** Requires a valid token; attaches the current user to req.user. */
async function authenticate(req, res, next) {
  const token = readToken(req);
  if (!token) return next(ApiError.unauthorized());

  try {
    const payload = verifyToken(token);
    const user = await findUserById(Number(payload.sub));
    if (!user) return next(ApiError.unauthorized('Your account could not be found'));
    if (user.status === 'blocked') {
      return next(ApiError.forbidden('Your account has been blocked. Please contact KAAMLY support.'));
    }
    req.user = user;
    return next();
  } catch (error) {
    return next(ApiError.unauthorized('Your session has expired. Please sign in again.'));
  }
}

/** Attaches req.user when a token is present, but never blocks the request. */
async function optionalAuth(req, res, next) {
  const token = readToken(req);
  if (!token) return next();

  try {
    const payload = verifyToken(token);
    const user = await findUserById(Number(payload.sub));
    if (user && user.status !== 'blocked') req.user = user;
  } catch (error) {
    // ignore invalid tokens on public endpoints
  }

  return next();
}

/** Role guard, used after authenticate(). */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden(`This area is only available to ${roles.join(' / ')} accounts`));
    }
    return next();
  };
}

module.exports = { authenticate, optionalAuth, authorize, findUserById, USER_COLUMNS };
