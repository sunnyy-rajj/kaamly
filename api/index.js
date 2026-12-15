/**
 * Vercel serverless entry point.
 *
 * Vercel routes every request (see vercel.json) into this function and Express
 * performs its own routing, so the whole REST API runs as a single Function.
 */
const app = require('../server/app');

module.exports = app;
