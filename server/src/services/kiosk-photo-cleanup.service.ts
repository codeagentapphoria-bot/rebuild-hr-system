/**
 * Kiosk Photo Cleanup Service
 * 
 * This service handles automatic kiosk photo cleanup scheduling using cron jobs.
 * It automatically removes old kiosk photos at a scheduled time to free up disk space.
 */

import * as cron from 'node-cron';
import { config } from '../config/environment';
import * as fs from 'fs/promises';
import * as path from 'path';
import logger from '../utils/logger';

export class KioskPhotoCleanupService {
  private cronJob: cron.ScheduledTask | null = null;
  private isRunning = false;

  /**
   * Start the kiosk photo cleanup scheduler
   */
  start(): void {
    if (this.isRunning) {
      logger.warn('⚠️  Kiosk photo cleanup scheduler is already running');
      return;
    }

    // Check if automatic cleanup is enabled
    if (!config.kioskPhoto?.autoCleanup) {
      logger.info('ℹ️  Automatic kiosk photo cleanup is disabled');
      return;
    }

    // Parse cleanup time (format: HH:MM, default to 18:00)
    const cleanupTime = config.kioskPhoto.cleanupTime || '18:00';
    const [hours, minutes] = cleanupTime.split(':').map(Number);
    
    // Daily cleanup at specified time
    const cronExpression = `${minutes} ${hours} * * *`;

    logger.info(`🕐 Setting up kiosk photo cleanup scheduler for daily at ${cleanupTime}`);
    logger.info(`📅 Cron expression: ${cronExpression}`);

    this.cronJob = cron.schedule(cronExpression, async () => {
      logger.info('📸 Starting daily kiosk photo cleanup...');
      await this.executePhotoCleanup();
    }, {
      scheduled: false,
      timezone: config.server.timezone
    });

    // Start the cron job
    this.cronJob.start();
    this.isRunning = true;

    logger.info('✅ Kiosk photo cleanup scheduler started successfully');
    this.logNextExecution();
  }

  /**
   * Stop the kiosk photo cleanup scheduler
   */
  stop(): void {
    if (this.cronJob) {
      this.cronJob.stop();
      this.cronJob = null;
    }
    this.isRunning = false;
    logger.info('⏹️  Kiosk photo cleanup scheduler stopped');
  }

  /**
   * Execute kiosk photo cleanup
   */
  private async executePhotoCleanup(): Promise<void> {
    try {
      logger.info('🚀 Starting kiosk photo cleanup process...');
      
      // Get cleanup configuration
      const retentionDays = config.kioskPhoto?.retentionDays || 30;
      const kioskPhotoDir = path.join(process.cwd(), 'uploads', 'kiosk-photos');
      
      // Check if directory exists
      try {
        await fs.access(kioskPhotoDir);
      } catch (error) {
        logger.warn(`📁 Kiosk photo directory does not exist: ${kioskPhotoDir}`);
        return;
      }

      // Calculate cutoff date (keep photos newer than this date)
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
      
      logger.info(`📅 Cleanup parameters:`);
      logger.info(`   - Directory: ${kioskPhotoDir}`);
      logger.info(`   - Retention days: ${retentionDays}`);
      logger.info(`   - Cutoff date: ${cutoffDate.toISOString()}`);

      // Read all files in the directory
      const files = await fs.readdir(kioskPhotoDir);
      
      if (files.length === 0) {
        logger.info('📭 No kiosk photos found to clean');
        return;
      }

      let deletedCount = 0;
      let keptCount = 0;
      let errorCount = 0;
      let totalSizeDeleted = 0;

      // Process each file
      for (const file of files) {
        const filePath = path.join(kioskPhotoDir, file);
        
        try {
          // Get file stats
          const stats = await fs.stat(filePath);
          
          // Skip if it's a directory
          if (stats.isDirectory()) {
            continue;
          }

          // Check if file is older than retention period
          if (stats.mtime < cutoffDate) {
            // Delete the old file
            await fs.unlink(filePath);
            deletedCount++;
            totalSizeDeleted += stats.size;
            logger.debug(`🗑️  Deleted old photo: ${file} (${this.formatFileSize(stats.size)})`);
          } else {
            keptCount++;
          }
        } catch (error) {
          errorCount++;
          logger.error(`❌ Error processing file ${file}:`, error);
        }
      }

      // Log summary
      logger.info('✅ Kiosk photo cleanup completed');
      logger.info(`📊 Cleanup summary:`);
      logger.info(`   - Files deleted: ${deletedCount}`);
      logger.info(`   - Files kept: ${keptCount}`);
      logger.info(`   - Errors: ${errorCount}`);
      logger.info(`   - Total size freed: ${this.formatFileSize(totalSizeDeleted)}`);

      if (deletedCount > 0) {
        logger.info(`💾 Successfully freed up ${this.formatFileSize(totalSizeDeleted)} of disk space`);
      }

    } catch (error) {
      logger.error('💥 Error in kiosk photo cleanup:', error);
    }
  }

  /**
   * Log next execution time
   */
  private logNextExecution(): void {
    if (this.isRunning) {
      // Calculate next execution time
      const now = new Date();
      const cleanupTime = config.kioskPhoto?.cleanupTime || '18:00';
      const [hours, minutes] = cleanupTime.split(':').map(Number);
      
      const nextExecution = new Date(now);
      nextExecution.setHours(hours, minutes, 0, 0);
      
      // If the time has already passed today, schedule for tomorrow
      if (nextExecution <= now) {
        nextExecution.setDate(nextExecution.getDate() + 1);
      }
      
      logger.info(`⏰ Next kiosk photo cleanup scheduled for: ${nextExecution.toLocaleString()}`);
    }
  }

  /**
   * Get scheduler status
   */
  getStatus(): { isRunning: boolean; nextExecution?: Date } {
    let nextExecution: Date | undefined;
    
    if (this.isRunning) {
      // Calculate next execution time
      const now = new Date();
      const cleanupTime = config.kioskPhoto?.cleanupTime || '18:00';
      const [hours, minutes] = cleanupTime.split(':').map(Number);
      
      nextExecution = new Date(now);
      nextExecution.setHours(hours, minutes, 0, 0);
      
      // If the time has already passed today, schedule for tomorrow
      if (nextExecution <= now) {
        nextExecution.setDate(nextExecution.getDate() + 1);
      }
    }
    
    return {
      isRunning: this.isRunning,
      nextExecution
    };
  }

  /**
   * Format file size in human-readable format
   */
  private formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Manually trigger photo cleanup (for testing)
   */
  async triggerManualCleanup(): Promise<void> {
    logger.info('🔧 Manual kiosk photo cleanup triggered');
    await this.executePhotoCleanup();
  }
}

// Export singleton instance
export const kioskPhotoCleanupService = new KioskPhotoCleanupService();

