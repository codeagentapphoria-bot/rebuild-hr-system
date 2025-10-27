import { query, transaction } from './connection';
import fs from 'fs';
import path from 'path';

/**
 * Database Seeder
 * 
 * This module handles seeding the database with initial data,
 * including default configurations, sample users, and test data.
 */

interface SeedResult {
  success: boolean;
  file: string;
  message: string;
  error?: string;
}

/**
 * Database Seeder Class
 */
class DatabaseSeeder {
  private seedsPath: string;

  constructor(seedsPath: string = './database/seeds') {
    this.seedsPath = seedsPath;
  }

  /**
   * Run all seed files
   */
  async seed(): Promise<SeedResult[]> {
    const results: SeedResult[] = [];
    
    try {
      console.log('Starting database seeding...');
      
      // Get all seed files
      const seedFiles = this.getSeedFiles();
      
      if (seedFiles.length === 0) {
        console.log('No seed files found');
        return results;
      }

      console.log(`Found ${seedFiles.length} seed files`);

      // Run each seed file
      for (const file of seedFiles) {
        const result = await this.runSeedFile(file);
        results.push(result);
        
        if (!result.success) {
          console.error(`Seed file ${file} failed: ${result.error}`);
          break; // Stop on first failure
        }
      }

      console.log('Database seeding completed');
      
    } catch (error) {
      console.error('Database seeding failed:', error);
      throw error;
    }

    return results;
  }

  /**
   * Run a specific seed file
   */
  async runSeedFile(filename: string): Promise<SeedResult> {
    try {
      const filePath = path.join(this.seedsPath, filename);
      const content = fs.readFileSync(filePath, 'utf8');
      
      console.log(`Running seed file: ${filename}`);
      
      // Execute the seed SQL
      await query(content);
      
      console.log(`Seed file ${filename} executed successfully`);
      
      return {
        success: true,
        file: filename,
        message: `Seed file ${filename} executed successfully`,
      };
      
    } catch (error) {
      console.error(`Failed to run seed file ${filename}:`, error);
      
      return {
        success: false,
        file: filename,
        message: `Failed to run seed file ${filename}`,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get all seed files in order
   */
  private getSeedFiles(): string[] {
    try {
      const files = fs.readdirSync(this.seedsPath)
        .filter(file => file.endsWith('.sql'))
        .sort(); // Sort to ensure proper order

      return files;
    } catch (error) {
      console.error('Failed to read seed files directory:', error);
      return [];
    }
  }

  /**
   * Check if seeding is needed
   */
  async isSeedingNeeded(): Promise<boolean> {
    try {
      // Check if basic data exists
      const result = await query(`
        SELECT COUNT(*) as count FROM users WHERE role = 'hr'
      `);
      
      return result.rows[0].count === '0';
    } catch (error) {
      console.error('Failed to check if seeding is needed:', error);
      return true; // Assume seeding is needed if check fails
    }
  }

  /**
   * Clear all seed data (for testing)
   */
  async clearSeedData(): Promise<void> {
    try {
      console.log('Clearing seed data...');
      
      await transaction(async (client) => {
        // Clear in reverse order of dependencies
        await client.query('DELETE FROM payroll_history');
        await client.query('DELETE FROM payroll_deductions');
        await client.query('DELETE FROM payroll_benefits');
        await client.query('DELETE FROM payroll_records');
        await client.query('DELETE FROM payroll_periods');
        await client.query('DELETE FROM overtime_requests');
        await client.query('DELETE FROM time_correction_requests');
        await client.query('DELETE FROM attendance_records');
        await client.query('DELETE FROM leave_requests');
        await client.query('DELETE FROM employee_leave_balances');
        await client.query('DELETE FROM employee_deductions');
        await client.query('DELETE FROM employee_benefits');
        await client.query('DELETE FROM id_cards');
        await client.query('DELETE FROM users WHERE role != \'hr\'');
        await client.query('UPDATE users SET department_id = NULL WHERE role = \'hr\'');
        await client.query('DELETE FROM departments');
      });
      
      console.log('Seed data cleared successfully');
      
    } catch (error) {
      console.error('Failed to clear seed data:', error);
      throw error;
    }
  }

  /**
   * Reset database to initial state
   */
  async reset(): Promise<void> {
    try {
      console.log('Resetting database...');
      
      await this.clearSeedData();
      await this.seed();
      
      console.log('Database reset completed');
      
    } catch (error) {
      console.error('Database reset failed:', error);
      throw error;
    }
  }

  /**
   * Get seeding status
   */
  async getStatus(): Promise<{
    isSeeded: boolean;
    userCount: number;
    departmentCount: number;
    leaveTypeCount: number;
    benefitTypeCount: number;
    deductionTypeCount: number;
  }> {
    try {
      const [
        userResult,
        departmentResult,
        leaveTypeResult,
        benefitTypeResult,
        deductionTypeResult,
      ] = await Promise.all([
        query('SELECT COUNT(*) as count FROM users'),
        query('SELECT COUNT(*) as count FROM departments'),
        query('SELECT COUNT(*) as count FROM leave_types'),
        query('SELECT COUNT(*) as count FROM benefit_types'),
        query('SELECT COUNT(*) as count FROM deduction_types'),
      ]);

      return {
        isSeeded: parseInt(userResult.rows[0].count) > 0,
        userCount: parseInt(userResult.rows[0].count),
        departmentCount: parseInt(departmentResult.rows[0].count),
        leaveTypeCount: parseInt(leaveTypeResult.rows[0].count),
        benefitTypeCount: parseInt(benefitTypeResult.rows[0].count),
        deductionTypeCount: parseInt(deductionTypeResult.rows[0].count),
      };
    } catch (error) {
      console.error('Failed to get seeding status:', error);
      throw error;
    }
  }
}

// Create seeder instance
const databaseSeeder = new DatabaseSeeder();

// Export functions for easy use
export const seed = () => databaseSeeder.seed();
export const runSeedFile = (filename: string) => databaseSeeder.runSeedFile(filename);
export const isSeedingNeeded = () => databaseSeeder.isSeedingNeeded();
export const clearSeedData = () => databaseSeeder.clearSeedData();
export const reset = () => databaseSeeder.reset();
export const getStatus = () => databaseSeeder.getStatus();

// CLI interface for running seeds
export const runSeeds = async (): Promise<void> => {
  try {
    console.log('Checking if seeding is needed...');
    const needed = await isSeedingNeeded();
    
    if (!needed) {
      console.log('Database appears to be already seeded');
      return;
    }
    
    console.log('Running database seeds...');
    const results = await seed();
    
    console.log('Seed results:');
    results.forEach(result => {
      if (result.success) {
        console.log(`✅ ${result.message}`);
      } else {
        console.log(`❌ ${result.message}: ${result.error}`);
      }
    });
    
    const status = await getStatus();
    console.log('\nSeeding status:');
    console.log(`Users: ${status.userCount}`);
    console.log(`Departments: ${status.departmentCount}`);
    console.log(`Leave Types: ${status.leaveTypeCount}`);
    console.log(`Benefit Types: ${status.benefitTypeCount}`);
    console.log(`Deduction Types: ${status.deductionTypeCount}`);
    
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
};

export default databaseSeeder;
