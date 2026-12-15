const app = require('./app');
const config = require('./config');
const { driver, dbFile } = require('./database');

let server;

app
  .ensureReady()
  .then(() => {
    server = app.listen(config.port, config.host, () => {
      console.log('');
      console.log('  KAAMLY API is running');
      console.log(`  -> http://${config.host}:${config.port}/api/health`);
      console.log(`  -> Database driver: ${driver}`);
      console.log(`  -> Database: ${dbFile}`);
      console.log('');
    });
  })
  .catch((error) => {
    console.error('[server] failed to initialize database:', error);
    process.exit(1);
  });

const shutdown = () => {
  if (server) {
    server.close(() => process.exit(0));
  } else {
    process.exit(0);
  }
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

module.exports = app;
