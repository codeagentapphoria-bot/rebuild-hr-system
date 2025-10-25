#!/usr/bin/env ts-node

/**
 * Database Seeding Script
 * 
 * This script seeds the database with initial data including
 * default configurations, sample users, and test data.
 * 
 * Usage:
 *   npm run db:seed
 *   ts-node src/scripts/seed.ts
 */

import { runSeeds } from '../config/database';

async function main() {
  try {
    console.log('🌱 Starting database seeding...');
    await runSeeds();
    console.log('✅ Database seeding completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database seeding failed:', error);
    process.exit(1);
  }
}

// Run the seeding
main();
