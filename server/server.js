const app = require('./app');
const config = require('./config');
const { driver, dbFile } = require('./database');

const server = app.listen(config.port, config.host, () => {
  console.log('');
  console.log('  KAAMLY API is running');
  console.log(`  -> http://${config.host}:${config.port}/api/health`);
  console.log(`  -> SQLite driver: ${driver}`);
  console.log(`  -> Database: ${dbFile}`);
  console.log('');
});

process.on('SIGTERM', () => server.close(() => process.exit(0)));
process.on('SIGINT', () => server.close(() => process.exit(0)));

module.exports = app;
