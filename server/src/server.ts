/**
 * HR Management System Server Entry Point
 * 
 * This file starts the Express.js server and handles server lifecycle events.
 */

import app from './app';
import { config } from './config/environment';
import { testConnection } from './config/database/connection';

const PORT = config.server.port;
const HOST = config.server.host;

/**
 * Start the server
 */
async function startServer() {
  try {
    // Test database connection before starting server
    console.log('Testing database connection...');
    await testConnection();
    console.log('✅ Database connection successful');

    // Start the server
    app.listen(PORT, HOST, () => {
      console.log('🚀 HR Management System Server Started');
      console.log(`📍 Server running on http://${HOST}:${PORT}`);
      console.log(`🌍 Environment: ${config.server.nodeEnv}`);
      console.log(`📊 Database: ${config.database.name}@${config.database.host}:${config.database.port}`);
      console.log(`⏰ Started at: ${new Date().toISOString()}`);
      console.log('📋 Available endpoints:');
      console.log('  - GET  /health - Health check');
      console.log('  - POST /api/auth/login - User login');
      console.log('  - POST /api/auth/logout - User logout');
      console.log('  - POST /api/auth/refresh-token - Refresh token');
      console.log('  - GET  /api/auth/profile - Get user profile');
      console.log('  - GET  /api/departments - Department management');
      console.log('  - GET  /api/employees - Employee management');
      console.log('  - GET  /api/id-cards - ID card management');
      console.log('  - GET  /api/attendance - Attendance management');
      console.log('  - GET  /api/overtime - Overtime management');
      console.log('  - GET  /api/time-corrections - Time correction management');
      console.log('  - GET  /api/leave-types - Leave type management');
      console.log('  - GET  /api/leave-requests - Leave request management');
      console.log('  - GET  /api/employee-leave-balances - Employee leave balance management');
      console.log('  - GET  /api/benefit-categories - Benefit category management');
      console.log('  - GET  /api/benefit-types - Benefit type management');
      console.log('  - GET  /api/employee-benefits - Employee benefit management');
      console.log('  - GET  /api/deduction-categories - Deduction category management');
      console.log('  - GET  /api/deduction-types - Deduction type management');
      console.log('  - GET  /api/employee-deductions - Employee deduction management');
      console.log('  - GET  /api/protected - Protected route example');
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

/**
 * Graceful shutdown handler
 */
function gracefulShutdown(signal: string) {
  console.log(`\n${signal} received, shutting down gracefully...`);
  
  // Close server
  process.exit(0);
}

// Handle graceful shutdown
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the server
startServer();
