import { query, transaction } from './connection';
import fs from 'fs';
import path from 'path';

/**
 * Database Migration System
 * 
 * This module handles database schema migrations, version tracking,
 * and ensures the database is always up to date with the latest schema.
 */

interface Migration {
  version: string;
  description: string;
  up: string;
  down: string;
  appliedAt?: Date;
}

interface MigrationResult {
  success: boolean;
  version: string;
  message: string;
  error?: string;
}

/**
 * Migration Management Class
 */
class MigrationManager {
  private migrationsPath: string;
  private currentVersion: string | null = null;

  constructor(migrationsPath: string = './database/migrations') {
    this.migrationsPath = migrationsPath;
  }

  /**
   * Initialize migration system
   * Creates schema_versions table if it doesn't exist
   */
  async initialize(): Promise<void> {
    try {
      // Ensure required extensions for UUIDs exist
      await query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`);
      await query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);

      // Create schema_versions table aligned with canonical baseline (UUID id)
      await query(`
        CREATE TABLE IF NOT EXISTS schema_versions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          version VARCHAR(20) NOT NULL UNIQUE,
          description TEXT,
          applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Get current schema version
      const result = await query(`
        SELECT version FROM schema_versions 
        ORDER BY applied_at DESC 
        LIMIT 1
      `);

      this.currentVersion = result.rows.length > 0 ? result.rows[0].version : null;
      
      console.log(`Migration system initialized. Current version: ${this.currentVersion || 'none'}`);
    } catch (error) {
      console.error('Failed to initialize migration system:', error);
      throw error;
    }
  }

  /**
   * Get all available migrations from filesystem
   */
  async getAvailableMigrations(): Promise<Migration[]> {
    const migrations: Migration[] = [];
    
    try {
      const files = fs.readdirSync(this.migrationsPath)
        .filter(file => file.endsWith('.sql'))
        .sort();

      for (const file of files) {
        const filePath = path.join(this.migrationsPath, file);
        const content = fs.readFileSync(filePath, 'utf8');
        
        // Extract version from filename (e.g., "01_initial_schema.sql" -> "1.0.0")
        const version = this.extractVersionFromFilename(file);
        
        // Split content into up and down migrations
        const { up, down } = this.parseMigrationContent(content);
        
        migrations.push({
          version,
          description: this.extractDescriptionFromContent(content),
          up,
          down,
        });
      }
    } catch (error) {
      console.error('Failed to read migration files:', error);
      throw error;
    }

    return migrations;
  }

  /**
   * Get applied migrations from database
   */
  async getAppliedMigrations(): Promise<Migration[]> {
    try {
      const result = await query(`
        SELECT version, description, applied_at 
        FROM schema_versions 
        ORDER BY applied_at ASC
      `);

      return result.rows.map((row: any) => ({
        version: row.version,
        description: row.description,
        up: '',
        down: '',
        appliedAt: row.applied_at,
      }));
    } catch (error) {
      console.error('Failed to get applied migrations:', error);
      throw error;
    }
  }

  /**
   * Get pending migrations (not yet applied)
   */
  async getPendingMigrations(): Promise<Migration[]> {
    const available = await this.getAvailableMigrations();
    const applied = await this.getAppliedMigrations();
    const appliedVersions = new Set(applied.map(m => m.version));

    return available.filter(migration => !appliedVersions.has(migration.version));
  }

  /**
   * Apply a single migration
   */
  async applyMigration(migration: Migration): Promise<MigrationResult> {
    try {
      // Skip if this migration version is already recorded
      const existing = await query(`SELECT 1 FROM schema_versions WHERE version = $1`, [migration.version]);
      if (existing.rows.length > 0) {
        return {
          success: true,
          version: migration.version,
          message: `Migration ${migration.version} already applied, skipping`,
        };
      }

      await transaction(async (client) => {
        // Execute the migration SQL
        await client.query(migration.up);
        
        // Record the migration in schema_versions
        await client.query(`
          INSERT INTO schema_versions (version, description) 
          VALUES ($1, $2)
        `, [migration.version, migration.description]);
      });

      console.log(`Migration ${migration.version} applied successfully`);
      
      return {
        success: true,
        version: migration.version,
        message: `Migration ${migration.version} applied successfully`,
      };
    } catch (error) {
      console.error(`Failed to apply migration ${migration.version}:`, error);
      
      return {
        success: false,
        version: migration.version,
        message: `Failed to apply migration ${migration.version}`,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Rollback a single migration
   */
  async rollbackMigration(migration: Migration): Promise<MigrationResult> {
    try {
      await transaction(async (client) => {
        // Execute the rollback SQL
        await client.query(migration.down);
        
        // Remove the migration record
        await client.query(`
          DELETE FROM schema_versions 
          WHERE version = $1
        `, [migration.version]);
      });

      console.log(`Migration ${migration.version} rolled back successfully`);
      
      return {
        success: true,
        version: migration.version,
        message: `Migration ${migration.version} rolled back successfully`,
      };
    } catch (error) {
      console.error(`Failed to rollback migration ${migration.version}:`, error);
      
      return {
        success: false,
        version: migration.version,
        message: `Failed to rollback migration ${migration.version}`,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Apply all pending migrations
   */
  async migrate(): Promise<MigrationResult[]> {
    const results: MigrationResult[] = [];
    const pendingMigrations = await this.getPendingMigrations();

    if (pendingMigrations.length === 0) {
      console.log('No pending migrations found');
      return results;
    }

    console.log(`Found ${pendingMigrations.length} pending migrations`);

    for (const migration of pendingMigrations) {
      const result = await this.applyMigration(migration);
      results.push(result);
      
      if (!result.success) {
        console.error(`Migration failed: ${result.error}`);
        break; // Stop on first failure
      }
    }

    return results;
  }

  /**
   * Rollback to a specific version
   */
  async rollbackTo(version: string): Promise<MigrationResult[]> {
    const results: MigrationResult[] = [];
    const appliedMigrations = await this.getAppliedMigrations();
    
    // Get migrations to rollback (in reverse order)
    const migrationsToRollback = appliedMigrations
      .filter(m => m.version > version)
      .reverse();

    for (const migration of migrationsToRollback) {
      const result = await this.rollbackMigration(migration);
      results.push(result);
      
      if (!result.success) {
        console.error(`Rollback failed: ${result.error}`);
        break; // Stop on first failure
      }
    }

    return results;
  }

  /**
   * Get migration status
   */
  async getStatus(): Promise<{
    currentVersion: string | null;
    pendingMigrations: number;
    appliedMigrations: number;
    totalMigrations: number;
  }> {
    const pending = await this.getPendingMigrations();
    const applied = await this.getAppliedMigrations();
    const available = await this.getAvailableMigrations();

    return {
      currentVersion: this.currentVersion,
      pendingMigrations: pending.length,
      appliedMigrations: applied.length,
      totalMigrations: available.length,
    };
  }

  /**
   * Extract version from filename
   */
  private extractVersionFromFilename(filename: string): string {
    // Extract version from filename like "01_initial_schema.sql"
    const match = filename.match(/^(\d+)_/);
    if (match) {
      const num = parseInt(match[1] || '0', 10);
      return `1.${num}.0`;
    }
    return '1.0.0';
  }

  /**
   * Extract description from migration content
   */
  private extractDescriptionFromContent(content: string): string {
    // Look for comment with description
    const match = content.match(/--\s*Description:\s*(.+)/i);
    if (match) {
      return match[1]?.trim() || 'Database migration';
    }
    
    // Fallback to filename-based description
    return 'Database migration';
  }

  /**
   * Parse migration content into up and down SQL
   */
  private parseMigrationContent(content: string): { up: string; down: string } {
    // For now, treat the entire content as the "up" migration
    // In a more sophisticated system, you might have separate up/down sections
    return {
      up: content,
      down: '-- Rollback not implemented',
    };
  }
}

// Create migration manager instance
const migrationManager = new MigrationManager();

// Export functions for easy use
export const initializeMigrations = () => migrationManager.initialize();
export const migrate = () => migrationManager.migrate();
export const rollbackTo = (version: string) => migrationManager.rollbackTo(version);
export const getStatus = () => migrationManager.getStatus();
export const getPendingMigrations = () => migrationManager.getPendingMigrations();
export const getAppliedMigrations = () => migrationManager.getAppliedMigrations();

// CLI interface for running migrations
export const runMigrations = async (): Promise<void> => {
  try {
    console.log('Initializing migration system...');
    await initializeMigrations();
    
    console.log('Running migrations...');
    const results = await migrate();
    
    console.log('Migration results:');
    results.forEach(result => {
      if (result.success) {
        console.log(`✅ ${result.message}`);
      } else {
        console.log(`❌ ${result.message}: ${result.error}`);
      }
    });
    
    const status = await getStatus();
    console.log('\nMigration status:');
    console.log(`Current version: ${status.currentVersion || 'none'}`);
    console.log(`Applied migrations: ${status.appliedMigrations}`);
    console.log(`Pending migrations: ${status.pendingMigrations}`);
    console.log(`Total migrations: ${status.totalMigrations}`);
    
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
};

export default migrationManager;
