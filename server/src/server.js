import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { logger } from './config/logger.js';
import { createApp } from './app.js';
import { seedCatalogIfEmpty } from './seeds/seed.js';

async function startServer() {
  await connectDB();

  // Auto-seed sample catalog if database has no products yet
  await seedCatalogIfEmpty();

  const app = createApp();
  const server = app.listen(env.port, () => {
    logger.info(`TrustCart API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  logger.error('Failed to start TrustCart API', { error: err.message });
  process.exit(1);
});
