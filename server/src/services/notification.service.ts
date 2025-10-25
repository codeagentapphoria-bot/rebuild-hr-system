/**
 * Notification Service
 * 
 * This service handles notifications for various HR Management System operations.
 */

import { emailService } from './email/email.service';

export class NotificationService {
  /**
   * Send leave request notification to department head
   */
  async sendLeaveRequestNotification(leaveRequest: any): Promise<void> {
    try {
      // Get department head information
      const departmentHead = await this.getDepartmentHead(leaveRequest.user_id);
      
      if (departmentHead) {
        // Send email notification to department head
        await emailService.sendLeaveRequestNotification({
          departmentHeadEmail: departmentHead.email,
          employeeName: leaveRequest.employee_name,
          leaveType: leaveRequest.leave_type,
          startDate: leaveRequest.start_date,
          endDate: leaveRequest.end_date,
          totalDays: leaveRequest.total_days,
          reason: leaveRequest.reason,
          requestId: leaveRequest.id
        });
        
        console.log(`📧 Email notification sent to Department Head: New leave request from ${leaveRequest.employee_name}`);
      }
    } catch (error) {
      console.error('Error sending leave request notification:', error);
    }
  }

  /**
   * Send HR review notification
   */
  async sendHRReviewNotification(leaveRequest: any): Promise<void> {
    try {
      // Get HR users
      const hrUsers = await this.getHRUsers();
      
      for (const hrUser of hrUsers) {
        // Send email notification to HR
        await emailService.sendHRReviewNotification({
          hrEmail: hrUser.email,
          employeeName: leaveRequest.employee_name,
          leaveType: leaveRequest.leave_type,
          startDate: leaveRequest.start_date,
          endDate: leaveRequest.end_date,
          departmentHeadName: leaveRequest.department_head_name,
          requestId: leaveRequest.id
        });
        
        console.log(`📧 Email notification sent to HR: Leave request approved by department head from ${leaveRequest.employee_name}`);
      }
    } catch (error) {
      console.error('Error sending HR review notification:', error);
    }
  }

  /**
   * Send approval notification to employee
   */
  async sendApprovalNotification(leaveRequest: any): Promise<void> {
    try {
      // Send email notification to employee
      await emailService.sendLeaveApprovalNotification({
        employeeEmail: leaveRequest.employee_email,
        employeeName: leaveRequest.employee_name,
        leaveType: leaveRequest.leave_type,
        startDate: leaveRequest.start_date,
        endDate: leaveRequest.end_date,
        approvedBy: leaveRequest.approved_by,
        comments: leaveRequest.approval_comments
      });
      
      console.log(`📧 Email notification sent to Employee: Your leave request has been approved`);
    } catch (error) {
      console.error('Error sending approval notification:', error);
    }
  }

  /**
   * Send denial notification to employee
   */
  async sendDenialNotification(leaveRequest: any): Promise<void> {
    try {
      // Send email notification to employee
      await emailService.sendLeaveDenialNotification({
        employeeEmail: leaveRequest.employee_email,
        employeeName: leaveRequest.employee_name,
        leaveType: leaveRequest.leave_type,
        startDate: leaveRequest.start_date,
        endDate: leaveRequest.end_date,
        deniedBy: leaveRequest.denied_by,
        reason: leaveRequest.denial_reason
      });
      
      console.log(`📧 Email notification sent to Employee: Your leave request has been denied`);
    } catch (error) {
      console.error('Error sending denial notification:', error);
    }
  }

  /**
   * Send overtime request notification to department head
   */
  async sendOvertimeRequestNotification(overtimeRequest: any): Promise<void> {
    try {
      // Get department head information
      const departmentHead = await this.getDepartmentHead(overtimeRequest.user_id);
      
      if (departmentHead) {
        // Send email notification to department head
        await emailService.sendOvertimeRequestNotification({
          departmentHeadEmail: departmentHead.email,
          employeeName: overtimeRequest.employee_name,
          date: overtimeRequest.date,
          requestedHours: overtimeRequest.requested_hours,
          reason: overtimeRequest.reason,
          requestId: overtimeRequest.id
        });
        
        console.log(`📧 Email notification sent to Department Head: New overtime request from ${overtimeRequest.employee_name}`);
      }
    } catch (error) {
      console.error('Error sending overtime request notification:', error);
    }
  }

  /**
   * Send time correction request notification to department head
   */
  async sendTimeCorrectionNotification(timeCorrectionRequest: any): Promise<void> {
    try {
      // Get department head information
      const departmentHead = await this.getDepartmentHead(timeCorrectionRequest.user_id);
      
      if (departmentHead) {
        // Send email notification to department head
        await emailService.sendTimeCorrectionNotification({
          departmentHeadEmail: departmentHead.email,
          employeeName: timeCorrectionRequest.employee_name,
          date: timeCorrectionRequest.date,
          correctionType: timeCorrectionRequest.correction_type,
          requestedTime: timeCorrectionRequest.requested_time,
          reason: timeCorrectionRequest.reason,
          requestId: timeCorrectionRequest.id
        });
        
        console.log(`📧 Email notification sent to Department Head: New time correction request from ${timeCorrectionRequest.employee_name}`);
      }
    } catch (error) {
      console.error('Error sending time correction notification:', error);
    }
  }

  /**
   * Send payroll notification
   */
  async sendPayrollNotification(payrollPeriod: any): Promise<void> {
    try {
      // Get department heads
      const departmentHeads = await this.getDepartmentHeads();
      
      for (const departmentHead of departmentHeads) {
        // Send email notification to department head
        await emailService.sendPayrollNotification({
          departmentHeadEmail: departmentHead.email,
          periodName: payrollPeriod.period_name,
          departmentName: departmentHead.department_name,
          employeeCount: payrollPeriod.employee_count,
          totalAmount: payrollPeriod.total_amount
        });
        
        console.log(`📧 Email notification sent to Department Head: Payroll generated for ${payrollPeriod.period_name}`);
      }
    } catch (error) {
      console.error('Error sending payroll notification:', error);
    }
  }

  /**
   * Get department head for a user
   */
  private async getDepartmentHead(userId: string): Promise<any> {
    try {
      // TODO: Implement database query to get department head
      return null;
    } catch (error) {
      console.error('Error getting department head:', error);
      return null;
    }
  }

  /**
   * Get HR users
   */
  private async getHRUsers(): Promise<any[]> {
    try {
      // TODO: Implement database query to get HR users
      return [];
    } catch (error) {
      console.error('Error getting HR users:', error);
      return [];
    }
  }

  /**
   * Get department heads
   */
  private async getDepartmentHeads(): Promise<any[]> {
    try {
      // TODO: Implement database query to get department heads
      return [];
    } catch (error) {
      console.error('Error getting department heads:', error);
      return [];
    }
  }
}

// Export singleton instance
export const notificationService = new NotificationService();
