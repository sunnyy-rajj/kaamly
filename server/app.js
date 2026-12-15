const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const config = require('./config');
const { initDatabase } = require('./database');
const { seedDatabase } = require('./database/seed');
const apiRoutes = require('./routes');
const { notFound, errorHandler } = require('./middleware/error');

// 1. Database: create the schema, then load demo data when the DB is empty.
initDatabase();
if (config.seedOnStart) {
  seedDatabase({ force: false });
}

if (process.env.VERCEL && !process.env.JWT_SECRET) {
  console.warn(
    '[kaamly] JWT_SECRET is not set. The bundled development secret is public — set JWT_SECRET in the Vercel project before sharing this deployment.'
  );
}

const app = express();

// 2. Core middleware
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || config.clientOrigins.includes(origin)) return callback(null, true);
      return callback(null, true); // local development: allow any localhost origin
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
if (config.env !== 'test') app.use(morgan('dev'));

// 3. Uploaded images (profile photos, business logos)
app.use('/uploads', express.static(config.uploadDir, { maxAge: '7d' }));

// 4. REST API
app.use('/api', apiRoutes);

// 5. Serve the built React app when it exists (production / single-port mode).
//    On Vercel the static build is served by the platform instead, so this is skipped.
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(path.join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api|uploads).*/, (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// 6. 404 + error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
