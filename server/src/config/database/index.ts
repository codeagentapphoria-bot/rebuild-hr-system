/**
 * Database Configuration Module
 * 
 * This module exports all database-related functionality including
 * connection management, migrations, and seeding.
 */

// Export connection functionality
export {
  getPool,
  getClient,
  query,
  transaction,
  testConnection,
  closePool,
  getPoolStats,
  healthCheck,
} from './connection';

// Export migration functionality
export {
  initializeMigrations,
  migrate,
  rollbackTo,
  getStatus as getMigrationStatus,
  getPendingMigrations,
  getAppliedMigrations,
  runMigrations,
} from './migrations';

// Export seeding functionality
export {
  seed,
  runSeedFile,
  isSeedingNeeded,
  clearSeedData,
  reset,
  getStatus as getSeedStatus,
  runSeeds,
} from './seeder';

// Export default connection for convenience
export { default as connection } from './connection';
export { default as migrations } from './migrations';
export { default as seeder } from './seeder';
