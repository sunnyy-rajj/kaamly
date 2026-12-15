const jwt = require('jsonwebtoken');
const config = require('../config');

/** Signs a JWT for a user row. */
function signToken(user) {
  return jwt.sign(
    { sub: String(user.id), role: user.role, email: user.email },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

/** Verifies a JWT and returns its payload (throws when invalid/expired). */
function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret);
}

module.exports = { signToken, verifyToken };
