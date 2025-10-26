/**
 * HR Management System Server Entry Point
 * 
 * This file starts the Express.js server and handles server lifecycle events.
 */

import app from './app';
import { config } from './config/environment';
import { testConnection } from './config/database/connection';
import { payrollSchedulerService } from './services/payroll-scheduler.service';

const PORT = config.server.port;
const HOST = config.server.host;

/**
 * Start the server
 */
async function startServer() {
  try {
    console.log('🚀 Starting HR Management System Server...');
    console.log('📋 Environment variables loaded');
    console.log('🔧 Testing database connection...');
    
    // Test database connection before starting server
    await testConnection();
    console.log('✅ Database connection successful');

    // Start the server
    app.listen(PORT, HOST, () => {
      console.log('🚀 HR Management System Server Started');
      console.log(`📍 Server running on http://${HOST}:${PORT}`);
      console.log(`🌍 Environment: ${config.server.nodeEnv}`);
      console.log(`📊 Database: ${config.database.name}@${config.database.host}:${config.database.port}`);
      console.log(`⏰ Started at: ${new Date().toISOString()}`);
      
      // Start payroll scheduler
      console.log('🕐 Starting payroll scheduler...');
      payrollSchedulerService.start();
      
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
    console.error('❌ Failed to start server:');
    console.error('Error details:', error);
    if (error instanceof Error) {
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    }
    process.exit(1);
  }
}

/**
 * Graceful shutdown handler
 */
function gracefulShutdown(signal: string) {
  console.log(`\n${signal} received, shutting down gracefully...`);
  
  // Stop payroll scheduler
  console.log('⏹️  Stopping payroll scheduler...');
  payrollSchedulerService.stop();
  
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
