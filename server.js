'use strict';

require('dotenv').config();

const app = require('./src/app');
const { connectDB, disconnectDB } = require('./src/config/database');

const PORT = parseInt(process.env.PORT || '3000', 10);

async function start() {
  await connectDB();

  const server = app.listen(PORT, () => {
    console.log(`VitaCare Plus API running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
    console.log(`   Health check: http://localhost:${PORT}/health`);
  });

  const shutdown = async (signal) => {
    console.log(`\n${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      console.log('Server closed. Database disconnected.');
      process.exit(0);
    });

    setTimeout(() => {
      console.error('Forced exit after timeout');
      process.exit(1);
    }, 10_000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  });

  process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    shutdown('uncaughtException');
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
