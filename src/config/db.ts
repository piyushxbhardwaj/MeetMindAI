import mongoose from 'mongoose';
import { env } from './env';
import { logger } from './logger';

export async function connectDB(): Promise<void> {
  const options = {
    autoIndex: true,
  };

  try {
    logger.info('Connecting to MongoDB...');
    await mongoose.connect(env.MONGO_URI, options);
    logger.info('✅ MongoDB connected successfully');
  } catch (error) {
    logger.error('❌ MongoDB connection error:', { error });
    // Retry connection after 5 seconds in production, or exit
    if (env.NODE_ENV === 'production') {
      logger.info('Retrying MongoDB connection in 5 seconds...');
      setTimeout(connectDB, 5000);
    } else {
      process.exit(1);
    }
  }

  mongoose.connection.on('error', (err) => {
    logger.error('MongoDB runtime connection error:', { error: err });
  });

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected');
  });
}

export async function closeDB(): Promise<void> {
  logger.info('Closing MongoDB connection...');
  await mongoose.disconnect();
  logger.info('MongoDB connection closed');
}
