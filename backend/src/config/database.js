/**
 * MongoDB Database Configuration
 * Handles connection, pooling, and graceful shutdown
 */

import mongoose from 'mongoose';
import logger from '../utils/logger.js';

/**
 * Connect to MongoDB with connection pooling and error handling
 */
const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/video-streaming';
    
    const options = {
      maxPoolSize: 10, // Maximum number of sockets
      minPoolSize: 5,  // Minimum number of sockets
      socketTimeoutMS: 45000,
      serverSelectionTimeoutMS: 5000,
      family: 4 // Use IPv4, skip trying IPv6
    };

    const conn = await mongoose.connect(mongoURI, options);

    logger.info(`✅ MongoDB Connected: ${conn.connection.host}`);
    logger.info(`📊 Database: ${conn.connection.name}`);

    // Connection event handlers
    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected. Attempting to reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB reconnected');
    });

    return conn;
  } catch (error) {
    logger.error('MongoDB connection failed:', error.message);
    // Exit process with failure
    process.exit(1);
  }
};

/**
 * Graceful shutdown of database connection
 */
export const closeDB = async () => {
  try {
    await mongoose.connection.close();
    logger.info('MongoDB connection closed through app termination');
  } catch (error) {
    logger.error('Error closing MongoDB connection:', error);
    process.exit(1);
  }
};

// Handle process termination
process.on('SIGINT', closeDB);
process.on('SIGTERM', closeDB);

export default connectDB;
