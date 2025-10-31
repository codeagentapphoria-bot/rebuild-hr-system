/**
 * HR Management System Server Entry Point
 * 
 * This file starts the Express.js server and handles server lifecycle events.
 */

import app from './app';
import { config } from './config/environment';
import { testConnection } from './config/database/connection';
import { payrollSchedulerService } from './services/payroll-scheduler.service';
import { kioskPhotoCleanupService } from './services/kiosk-photo-cleanup.service';
import logger from './utils/logger';

const PORT = config.server.port;
const HOST = config.server.host;

/**
 * Start the server
 */
async function startServer() {
  try {
    logger.info('Starting HR Management System Server...');
    logger.info('Environment variables loaded');
    logger.info('Testing database connection...');
    
    // Test database connection before starting server
    await testConnection();
    logger.info('Database connection successful');

    // Start the server
    app.listen(PORT, HOST, () => {
      logger.info('HR Management System Server Started');
      logger.info(`Server running on http://${HOST}:${PORT}`);
      logger.info(`Environment: ${config.server.nodeEnv}`);
      logger.info(`Database: ${config.database.name}@${config.database.host}:${config.database.port}`);
      logger.info(`Started at: ${new Date().toISOString()}`);
      
      // Start payroll scheduler
      logger.info('Starting payroll scheduler...');
      payrollSchedulerService.start();
      
      // Start kiosk photo cleanup scheduler
      logger.info('Starting kiosk photo cleanup scheduler...');
      kioskPhotoCleanupService.start();
    });

  } catch (error) {
    logger.error('Failed to start server', { error });
    if (error instanceof Error) {
      logger.error('Error message', { message: error.message, stack: error.stack });
    }
    process.exit(1);
  }
}

/**
 * Graceful shutdown handler
 */
function gracefulShutdown(signal: string) {
  logger.info(`${signal} received, shutting down gracefully...`);
  
  // Stop payroll scheduler
  logger.info('Stopping payroll scheduler...');
  payrollSchedulerService.stop();
  
  // Stop kiosk photo cleanup scheduler
  logger.info('Stopping kiosk photo cleanup scheduler...');
  kioskPhotoCleanupService.stop();
  
  // Close server
  process.exit(0);
}

// Handle graceful shutdown
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', { error });
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection', { promise, reason });
  process.exit(1);
});

// Start the server
startServer();
