require('dotenv').config();
const app = require('./app');
const connectDatabase = require('./config/database');
const scheduleArchiveJob = require('./services/archiveJob');

const port = Number(process.env.PORT) || 5000;

if (!process.env.JWT_SECRET) {
  console.error('Unable to start server: JWT_SECRET is required');
  process.exitCode = 1;
} else {
  connectDatabase()
    .then(() => {
      scheduleArchiveJob();
      app.listen(port, () => {
        console.log(`Lost and Found API listening on port ${port}`);
      });
    })
    .catch((error) => {
      console.error('Unable to start server:', error.message);
      process.exitCode = 1;
    });
}
