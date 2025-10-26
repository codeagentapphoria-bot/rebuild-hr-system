/**
 * Payroll Scheduler Service
 * 
 * This service handles automatic payroll generation scheduling using cron jobs.
 * It automatically generates payroll at the end of each month as configured.
 */

import * as cron from 'node-cron';
import { config } from '../config/environment';
import { query } from '../config/database/connection';
import { payrollGenerationService } from './payroll-generation.service';
import { notificationService } from './notification.service';

export class PayrollSchedulerService {
  private cronJob: cron.ScheduledTask | null = null;
  private isRunning = false;

  /**
   * Start the payroll scheduler
   */
  start(): void {
    if (this.isRunning) {
      console.log('⚠️  Payroll scheduler is already running');
      return;
    }

    // Check if automatic payroll generation is enabled
    if (!config.payroll.autoGenerate) {
      console.log('ℹ️  Automatic payroll generation is disabled');
      return;
    }

    // Parse generation time (format: HH:MM)
    const [hours, minutes] = config.payroll.generationTime.split(':').map(Number);
    
    // Since node-cron doesn't support 'L' for last day of month,
    // we'll use a daily check at the specified time and verify if it's the last day
    const cronExpression = `${minutes} ${hours} * * *`; // Daily at specified time

    console.log(`🕐 Setting up payroll scheduler for last day of month at ${config.payroll.generationTime}`);
    console.log(`📅 Cron expression: ${cronExpression} (daily check)`);

    this.cronJob = cron.schedule(cronExpression, async () => {
      // Check if today is the last day of the month
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      // If tomorrow is a different month, today is the last day
      if (today.getMonth() !== tomorrow.getMonth()) {
        console.log('📅 Today is the last day of the month, executing payroll generation...');
        await this.executePayrollGeneration();
      } else {
        console.log(`📅 Today is not the last day of the month (${today.getDate()}), skipping payroll generation`);
      }
    }, {
      scheduled: false,
      timezone: 'Asia/Manila' // Adjust timezone as needed
    });

    // Start the cron job
    this.cronJob.start();
    this.isRunning = true;

    console.log('✅ Payroll scheduler started successfully');
    this.logNextExecution();
  }

  /**
   * Stop the payroll scheduler
   */
  stop(): void {
    if (this.cronJob) {
      this.cronJob.stop();
      this.cronJob = null;
    }
    this.isRunning = false;
    console.log('⏹️  Payroll scheduler stopped');
  }

  /**
   * Execute payroll generation
   */
  private async executePayrollGeneration(): Promise<void> {
    try {
      console.log('🚀 Starting automatic payroll generation...');
      
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth() + 1; // getMonth() returns 0-11
      
      // Calculate start and end dates for the current month
      const startDate = new Date(year, month - 1, 1); // First day of month
      const endDate = new Date(year, month, 0); // Last day of month
      
      const periodName = `${year}-${month.toString().padStart(2, '0')}`;
      
      console.log(`📊 Generating payroll for period: ${periodName}`);
      console.log(`📅 Date range: ${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`);

      // Get a system user ID (use the first HR user or create a system user)
      const systemUserId = await this.getSystemUserId();
      
      // Generate payroll
      const result = await payrollGenerationService.generatePayroll({
        period_name: periodName,
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        created_by: systemUserId
      });

      if (result.success) {
        console.log('✅ Automatic payroll generation completed successfully');
        console.log(`📋 Period ID: ${result.data?.id}`);
        
        // Send notification to HR
        await this.sendNotification('success', {
          periodName,
          periodId: result.data?.id,
          message: 'Payroll generated successfully'
        });
      } else {
        console.error('❌ Automatic payroll generation failed:', result.message);
        
        // Send error notification to HR
        await this.sendNotification('error', {
          periodName,
          message: result.message || 'Payroll generation failed'
        });
      }

    } catch (error) {
      console.error('💥 Error in automatic payroll generation:', error);
      
      // Send error notification to HR
      await this.sendNotification('error', {
        periodName: 'Unknown',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }

  /**
   * Send notification about payroll generation
   */
  private async sendNotification(type: 'success' | 'error', data: any): Promise<void> {
    try {
      if (type === 'success' && data.periodId) {
        // Send success notification using existing payroll notification method
        await notificationService.sendPayrollNotification({
          id: data.periodId,
          period_name: data.periodName,
          employee_count: 0, // Will be updated by the actual generation
          total_amount: 0 // Will be updated by the actual generation
        });
      } else {
        // For errors, just log them since there's no specific error notification method
        console.error(`❌ Payroll generation failed for ${data.periodName}: ${data.message}`);
      }

    } catch (error) {
      console.error('Failed to send payroll notification:', error);
    }
  }

  /**
   * Log next execution time
   */
  private logNextExecution(): void {
    if (this.isRunning) {
      // Calculate next execution time manually
      const now = new Date();
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0); // Last day of next month
      const [hours, minutes] = config.payroll.generationTime.split(':').map(Number);
      nextMonth.setHours(hours, minutes, 0, 0);
      
      console.log(`⏰ Next payroll generation scheduled for: ${nextMonth.toLocaleString()}`);
    }
  }

  /**
   * Get scheduler status
   */
  getStatus(): { isRunning: boolean; nextExecution?: Date } {
    let nextExecution: Date | undefined;
    
    if (this.isRunning) {
      // Calculate next execution time manually
      const now = new Date();
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0); // Last day of next month
      const [hours, minutes] = config.payroll.generationTime.split(':').map(Number);
      nextMonth.setHours(hours, minutes, 0, 0);
      nextExecution = nextMonth;
    }
    
    return {
      isRunning: this.isRunning,
      nextExecution
    };
  }

  /**
   * Get system user ID for payroll generation
   */
  private async getSystemUserId(): Promise<string> {
    try {
      // Try to get the first HR user
      const hrUsers = await query(
        `SELECT id FROM users WHERE role = 'hr' AND is_active = true LIMIT 1`,
        []
      );
      
      if (hrUsers.rows.length > 0) {
        return hrUsers.rows[0].id;
      }
      
      // If no HR users, get any active user
      const anyUser = await query(
        `SELECT id FROM users WHERE is_active = true LIMIT 1`,
        []
      );
      
      if (anyUser.rows.length > 0) {
        return anyUser.rows[0].id;
      }
      
      // Fallback: create a system user ID (this should not happen in normal operation)
      console.warn('⚠️  No active users found, using fallback system ID');
      return '00000000-0000-0000-0000-000000000000';
      
    } catch (error) {
      console.error('Error getting system user ID:', error);
      // Fallback system ID
      return '00000000-0000-0000-0000-000000000000';
    }
  }

  /**
   * Manually trigger payroll generation (for testing)
   */
  async triggerManualGeneration(): Promise<void> {
    console.log('🔧 Manual payroll generation triggered');
    await this.executePayrollGeneration();
  }
}

// Export singleton instance
export const payrollSchedulerService = new PayrollSchedulerService();
