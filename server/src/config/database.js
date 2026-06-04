const mongoose = require('mongoose');
const logger = require('../utils/logger');

const connectDB = async () => {
  // Try to connect to MongoDB Atlas first
  const mongoURI = process.env.MONGODB_URI;
  const localMongoURI = process.env.MONGODB_LOCAL_URI || 'mongodb://localhost:27017/schoolmanager';

  try {
    if (!mongoURI) {
      logger.warn('MONGODB_URI is not defined, using local MongoDB');
      return await connectToMongoDB(localMongoURI, 'Local');
    }

    logger.info('Attempting to connect to MongoDB Atlas...');
    return await connectToMongoDB(mongoURI, 'Atlas');

  } catch (error) {
    logger.error('Error connecting to MongoDB Atlas:', error.message);
    logger.info('Falling back to local MongoDB...');

    try {
      return await connectToMongoDB(localMongoURI, 'Local');
    } catch (localError) {
      logger.error('Error connecting to local MongoDB:', localError.message);
      logger.error('\nPlease ensure MongoDB is installed and running locally:');
      logger.error('  - Install: https://www.mongodb.com/docs/manual/installation/');
      logger.error('  - Start: sudo systemctl start mongod (Linux)');
      process.exit(1);
    }
  }
};

const connectToMongoDB = async (uri, label, attempt = 0) => {
  const options = {
    maxPoolSize: 50,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    family: 4,
  };

  const conn = await mongoose.connect(uri, options);

  logger.info(`MongoDB ${label} Connected: ${conn.connection.host}`);

  mongoose.connection.once('error', (err) => {
    logger.error(`MongoDB ${label} connection error:`, err);
    if (err.message.includes('ECONNREFUSED')) {
      const backoff = Math.min(1000 * Math.pow(2, attempt), 30000);
      logger.info(`Reconnecting in ${backoff}ms (attempt ${attempt + 1})...`);
      setTimeout(() => connectToMongoDB(uri, label, attempt + 1), backoff);
    }
  });

  mongoose.connection.on('disconnected', () => {
    logger.info(`MongoDB ${label} disconnected`);
  });

  process.on('SIGINT', async () => {
    await mongoose.connection.close();
    logger.info('MongoDB connection closed through app termination');
    process.exit(0);
  });

  return conn;
};

module.exports = connectDB;
