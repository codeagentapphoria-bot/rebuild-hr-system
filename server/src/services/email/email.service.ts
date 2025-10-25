/**
 * Email Service
 * 
 * This service handles email notifications for the HR Management System.
 * It provides functionality to send various types of notifications via email.
 */

import nodemailer from 'nodemailer';
import { config } from '../../config/environment';

export interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
    contentType?: string;
  }>;
}

export interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: config.email.smtp.host,
      port: config.email.smtp.port,
      secure: config.email.smtp.secure,
      auth: {
        user: config.email.smtp.user,
        pass: config.email.smtp.pass
      }
    });
  }

  /**
   * Send email notification
   */
  async sendEmail(options: EmailOptions): Promise<boolean> {
    try {
      // If mock email service is enabled, just log the email
      if (config.development.mockEmailService) {
        console.log('📧 Mock Email Service - Email would be sent:');
        console.log(`  To: ${Array.isArray(options.to) ? options.to.join(', ') : options.to}`);
        console.log(`  Subject: ${options.subject}`);
        console.log(`  Content: ${options.text || 'HTML content'}`);
        return true;
      }

      const mailOptions = {
        from: {
          name: config.email.from.name,
          address: config.email.from.address
        },
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
        attachments: options.attachments
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('📧 Email sent successfully:', result.messageId);
      return true;

    } catch (error) {
      console.error('📧 Email sending failed:', error);
      return false;
    }
  }

  /**
   * Send leave request notification to department head
   */
  async sendLeaveRequestNotification(data: {
    departmentHeadEmail: string;
    employeeName: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    totalDays: number;
    reason: string;
    requestId: string;
  }): Promise<boolean> {
    const template = this.getLeaveRequestTemplate(data);
    
    return await this.sendEmail({
      to: data.departmentHeadEmail,
      subject: template.subject,
      html: template.html,
      text: template.text
    });
  }

  /**
   * Send HR review notification
   */
  async sendHRReviewNotification(data: {
    hrEmail: string;
    employeeName: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    departmentHeadName: string;
    requestId: string;
  }): Promise<boolean> {
    const template = this.getHRReviewTemplate(data);
    
    return await this.sendEmail({
      to: data.hrEmail,
      subject: template.subject,
      html: template.html,
      text: template.text
    });
  }

  /**
   * Send leave approval notification to employee
   */
  async sendLeaveApprovalNotification(data: {
    employeeEmail: string;
    employeeName: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    approvedBy: string;
    comments?: string;
  }): Promise<boolean> {
    const template = this.getLeaveApprovalTemplate(data);
    
    return await this.sendEmail({
      to: data.employeeEmail,
      subject: template.subject,
      html: template.html,
      text: template.text
    });
  }

  /**
   * Send leave denial notification to employee
   */
  async sendLeaveDenialNotification(data: {
    employeeEmail: string;
    employeeName: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    deniedBy: string;
    reason: string;
  }): Promise<boolean> {
    const template = this.getLeaveDenialTemplate(data);
    
    return await this.sendEmail({
      to: data.employeeEmail,
      subject: template.subject,
      html: template.html,
      text: template.text
    });
  }

  /**
   * Send overtime request notification to department head
   */
  async sendOvertimeRequestNotification(data: {
    departmentHeadEmail: string;
    employeeName: string;
    date: string;
    requestedHours: number;
    reason: string;
    requestId: string;
  }): Promise<boolean> {
    const template = this.getOvertimeRequestTemplate(data);
    
    return await this.sendEmail({
      to: data.departmentHeadEmail,
      subject: template.subject,
      html: template.html,
      text: template.text
    });
  }

  /**
   * Send time correction request notification to department head
   */
  async sendTimeCorrectionNotification(data: {
    departmentHeadEmail: string;
    employeeName: string;
    date: string;
    correctionType: string;
    requestedTime: string;
    reason: string;
    requestId: string;
  }): Promise<boolean> {
    const template = this.getTimeCorrectionTemplate(data);
    
    return await this.sendEmail({
      to: data.departmentHeadEmail,
      subject: template.subject,
      html: template.html,
      text: template.text
    });
  }

  /**
   * Send payroll notification to department head
   */
  async sendPayrollNotification(data: {
    departmentHeadEmail: string;
    periodName: string;
    departmentName: string;
    employeeCount: number;
    totalAmount: number;
  }): Promise<boolean> {
    const template = this.getPayrollTemplate(data);
    
    return await this.sendEmail({
      to: data.departmentHeadEmail,
      subject: template.subject,
      html: template.html,
      text: template.text
    });
  }

  /**
   * Get leave request email template
   */
  private getLeaveRequestTemplate(data: any): EmailTemplate {
    return {
      subject: `Leave Request from ${data.employeeName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Leave Request Notification</h2>
          <p>Dear Department Head,</p>
          <p>A new leave request has been submitted by <strong>${data.employeeName}</strong>.</p>
          
          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Request Details:</h3>
            <ul>
              <li><strong>Employee:</strong> ${data.employeeName}</li>
              <li><strong>Leave Type:</strong> ${data.leaveType}</li>
              <li><strong>Start Date:</strong> ${data.startDate}</li>
              <li><strong>End Date:</strong> ${data.endDate}</li>
              <li><strong>Total Days:</strong> ${data.totalDays}</li>
              <li><strong>Reason:</strong> ${data.reason}</li>
            </ul>
          </div>
          
          <p>Please review and approve/deny this request in the HR Management System.</p>
          <p>Request ID: ${data.requestId}</p>
          
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">
            This is an automated notification from the HR Management System.
          </p>
        </div>
      `,
      text: `
        Leave Request from ${data.employeeName}
        
        A new leave request has been submitted by ${data.employeeName}.
        
        Request Details:
        - Employee: ${data.employeeName}
        - Leave Type: ${data.leaveType}
        - Start Date: ${data.startDate}
        - End Date: ${data.endDate}
        - Total Days: ${data.totalDays}
        - Reason: ${data.reason}
        
        Please review and approve/deny this request in the HR Management System.
        Request ID: ${data.requestId}
        
        This is an automated notification from the HR Management System.
      `
    };
  }

  /**
   * Get HR review email template
   */
  private getHRReviewTemplate(data: any): EmailTemplate {
    return {
      subject: `Leave Request Approved by Department Head - ${data.employeeName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Leave Request - HR Review Required</h2>
          <p>Dear HR Team,</p>
          <p>A leave request from <strong>${data.employeeName}</strong> has been approved by their department head and requires HR review.</p>
          
          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Request Details:</h3>
            <ul>
              <li><strong>Employee:</strong> ${data.employeeName}</li>
              <li><strong>Leave Type:</strong> ${data.leaveType}</li>
              <li><strong>Start Date:</strong> ${data.startDate}</li>
              <li><strong>End Date:</strong> ${data.endDate}</li>
              <li><strong>Approved by Department Head:</strong> ${data.departmentHeadName}</li>
            </ul>
          </div>
          
          <p>Please review and make the final decision on this request in the HR Management System.</p>
          <p>Request ID: ${data.requestId}</p>
          
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">
            This is an automated notification from the HR Management System.
          </p>
        </div>
      `,
      text: `
        Leave Request - HR Review Required
        
        A leave request from ${data.employeeName} has been approved by their department head and requires HR review.
        
        Request Details:
        - Employee: ${data.employeeName}
        - Leave Type: ${data.leaveType}
        - Start Date: ${data.startDate}
        - End Date: ${data.endDate}
        - Approved by Department Head: ${data.departmentHeadName}
        
        Please review and make the final decision on this request in the HR Management System.
        Request ID: ${data.requestId}
        
        This is an automated notification from the HR Management System.
      `
    };
  }

  /**
   * Get leave approval email template
   */
  private getLeaveApprovalTemplate(data: any): EmailTemplate {
    return {
      subject: `Leave Request Approved - ${data.leaveType}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #28a745;">Leave Request Approved</h2>
          <p>Dear ${data.employeeName},</p>
          <p>Your leave request has been <strong>approved</strong>.</p>
          
          <div style="background-color: #d4edda; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #28a745;">
            <h3 style="margin-top: 0; color: #155724;">Approved Leave Details:</h3>
            <ul>
              <li><strong>Leave Type:</strong> ${data.leaveType}</li>
              <li><strong>Start Date:</strong> ${data.startDate}</li>
              <li><strong>End Date:</strong> ${data.endDate}</li>
              <li><strong>Approved by:</strong> ${data.approvedBy}</li>
              ${data.comments ? `<li><strong>Comments:</strong> ${data.comments}</li>` : ''}
            </ul>
          </div>
          
          <p>Your leave has been officially approved. Please ensure all necessary arrangements are made for your absence.</p>
          
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">
            This is an automated notification from the HR Management System.
          </p>
        </div>
      `,
      text: `
        Leave Request Approved
        
        Dear ${data.employeeName},
        
        Your leave request has been approved.
        
        Approved Leave Details:
        - Leave Type: ${data.leaveType}
        - Start Date: ${data.startDate}
        - End Date: ${data.endDate}
        - Approved by: ${data.approvedBy}
        ${data.comments ? `- Comments: ${data.comments}` : ''}
        
        Your leave has been officially approved. Please ensure all necessary arrangements are made for your absence.
        
        This is an automated notification from the HR Management System.
      `
    };
  }

  /**
   * Get leave denial email template
   */
  private getLeaveDenialTemplate(data: any): EmailTemplate {
    return {
      subject: `Leave Request Denied - ${data.leaveType}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #dc3545;">Leave Request Denied</h2>
          <p>Dear ${data.employeeName},</p>
          <p>Your leave request has been <strong>denied</strong>.</p>
          
          <div style="background-color: #f8d7da; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #dc3545;">
            <h3 style="margin-top: 0; color: #721c24;">Denied Leave Details:</h3>
            <ul>
              <li><strong>Leave Type:</strong> ${data.leaveType}</li>
              <li><strong>Start Date:</strong> ${data.startDate}</li>
              <li><strong>End Date:</strong> ${data.endDate}</li>
              <li><strong>Denied by:</strong> ${data.deniedBy}</li>
              <li><strong>Reason:</strong> ${data.reason}</li>
            </ul>
          </div>
          
          <p>If you have any questions about this decision, please contact your department head or HR.</p>
          
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">
            This is an automated notification from the HR Management System.
          </p>
        </div>
      `,
      text: `
        Leave Request Denied
        
        Dear ${data.employeeName},
        
        Your leave request has been denied.
        
        Denied Leave Details:
        - Leave Type: ${data.leaveType}
        - Start Date: ${data.startDate}
        - End Date: ${data.endDate}
        - Denied by: ${data.deniedBy}
        - Reason: ${data.reason}
        
        If you have any questions about this decision, please contact your department head or HR.
        
        This is an automated notification from the HR Management System.
      `
    };
  }

  /**
   * Get overtime request email template
   */
  private getOvertimeRequestTemplate(data: any): EmailTemplate {
    return {
      subject: `Overtime Request from ${data.employeeName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Overtime Request Notification</h2>
          <p>Dear Department Head,</p>
          <p>A new overtime request has been submitted by <strong>${data.employeeName}</strong>.</p>
          
          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Request Details:</h3>
            <ul>
              <li><strong>Employee:</strong> ${data.employeeName}</li>
              <li><strong>Date:</strong> ${data.date}</li>
              <li><strong>Requested Hours:</strong> ${data.requestedHours}</li>
              <li><strong>Reason:</strong> ${data.reason}</li>
            </ul>
          </div>
          
          <p>Please review and approve/deny this request in the HR Management System.</p>
          <p>Request ID: ${data.requestId}</p>
          
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">
            This is an automated notification from the HR Management System.
          </p>
        </div>
      `,
      text: `
        Overtime Request from ${data.employeeName}
        
        A new overtime request has been submitted by ${data.employeeName}.
        
        Request Details:
        - Employee: ${data.employeeName}
        - Date: ${data.date}
        - Requested Hours: ${data.requestedHours}
        - Reason: ${data.reason}
        
        Please review and approve/deny this request in the HR Management System.
        Request ID: ${data.requestId}
        
        This is an automated notification from the HR Management System.
      `
    };
  }

  /**
   * Get time correction request email template
   */
  private getTimeCorrectionTemplate(data: any): EmailTemplate {
    return {
      subject: `Time Correction Request from ${data.employeeName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Time Correction Request Notification</h2>
          <p>Dear Department Head,</p>
          <p>A new time correction request has been submitted by <strong>${data.employeeName}</strong>.</p>
          
          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Request Details:</h3>
            <ul>
              <li><strong>Employee:</strong> ${data.employeeName}</li>
              <li><strong>Date:</strong> ${data.date}</li>
              <li><strong>Correction Type:</strong> ${data.correctionType}</li>
              <li><strong>Requested Time:</strong> ${data.requestedTime}</li>
              <li><strong>Reason:</strong> ${data.reason}</li>
            </ul>
          </div>
          
          <p>Please review and approve/deny this request in the HR Management System.</p>
          <p>Request ID: ${data.requestId}</p>
          
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">
            This is an automated notification from the HR Management System.
          </p>
        </div>
      `,
      text: `
        Time Correction Request from ${data.employeeName}
        
        A new time correction request has been submitted by ${data.employeeName}.
        
        Request Details:
        - Employee: ${data.employeeName}
        - Date: ${data.date}
        - Correction Type: ${data.correctionType}
        - Requested Time: ${data.requestedTime}
        - Reason: ${data.reason}
        
        Please review and approve/deny this request in the HR Management System.
        Request ID: ${data.requestId}
        
        This is an automated notification from the HR Management System.
      `
    };
  }

  /**
   * Get payroll notification email template
   */
  private getPayrollTemplate(data: any): EmailTemplate {
    return {
      subject: `Payroll Generated - ${data.periodName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Payroll Generated</h2>
          <p>Dear Department Head,</p>
          <p>Payroll has been generated for <strong>${data.periodName}</strong> and is ready for your review.</p>
          
          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Payroll Details:</h3>
            <ul>
              <li><strong>Period:</strong> ${data.periodName}</li>
              <li><strong>Department:</strong> ${data.departmentName}</li>
              <li><strong>Employee Count:</strong> ${data.employeeCount}</li>
              <li><strong>Total Amount:</strong> ₱${data.totalAmount.toLocaleString()}</li>
            </ul>
          </div>
          
          <p>Please review the payroll for your department and approve or request corrections if needed.</p>
          
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">
            This is an automated notification from the HR Management System.
          </p>
        </div>
      `,
      text: `
        Payroll Generated - ${data.periodName}
        
        Dear Department Head,
        
        Payroll has been generated for ${data.periodName} and is ready for your review.
        
        Payroll Details:
        - Period: ${data.periodName}
        - Department: ${data.departmentName}
        - Employee Count: ${data.employeeCount}
        - Total Amount: ₱${data.totalAmount.toLocaleString()}
        
        Please review the payroll for your department and approve or request corrections if needed.
        
        This is an automated notification from the HR Management System.
      `
    };
  }
}

// Export singleton instance
export const emailService = new EmailService();
