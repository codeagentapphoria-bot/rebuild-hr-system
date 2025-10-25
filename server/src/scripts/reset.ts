#!/usr/bin/env ts-node

/**
 * Database Reset Script
 * 
 * This script resets the database by clearing all data and
 * re-running migrations and seeds.
 * 
 * Usage:
 *   npm run db:reset
 *   ts-node src/scripts/reset.ts
 */

import { reset } from '../config/database';

async function main() {
  try {
    console.log('🔄 Starting database reset...');
    await reset();
    console.log('✅ Database reset completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database reset failed:', error);
    process.exit(1);
  }
}

// Run the reset
main();
