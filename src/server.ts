import app from './app';
import { env } from './config/env';
import { connectDB, closeDB } from './config/db';
import { reminderScheduler } from './reminders/scheduler';
import { logger } from './config/logger';

const PORT = env.PORT;

async function startServer() {
  try {
    // 1. Establish Database Connection
    await connectDB();

    // 2. Start Scheduled Cron Jobs
    reminderScheduler.start();

    // 3. Bind HTTP Port and Listen
    const server = app.listen(PORT, () => {
      logger.info(`🚀 Server running in ${env.NODE_ENV} mode on port ${PORT}`);
      logger.info(`📖 Interactive API Docs available at http://localhost:${PORT}/docs`);
    });

    // 4. Configure Graceful Shutdown Routine
    const shutdown = async (signal: string) => {
      logger.info(`\nReceived ${signal}. Starting graceful shutdown...`);
      
      // Stop accepting new requests
      server.close(() => {
        logger.info('HTTP server closed.');
      });

      // Terminate scheduled cron loops
      reminderScheduler.stop();

      // Shutdown Database connections
      await closeDB();

      logger.info('Shutdown clean. Exiting process.');
      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

  } catch (error) {
    logger.error('Fatal initialization error:', { error });
    process.exit(1);
  }
}

startServer();
