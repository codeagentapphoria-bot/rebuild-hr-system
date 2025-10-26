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

  /**
   * Send user account setup email
   */
  async sendUserSetupEmail(data: {
    userEmail: string;
    userName: string;
    userRole: string;
    setupToken: string;
    setupUrl: string;
  }): Promise<boolean> {
    const template = this.getUserSetupTemplate(data);
    
    return await this.sendEmail({
      to: data.userEmail,
      subject: template.subject,
      html: template.html,
      text: template.text
    });
  }

  /**
   * Get user setup email template
   */
  private getUserSetupTemplate(data: {
    userEmail: string;
    userName: string;
    userRole: string;
    setupToken: string;
    setupUrl: string;
  }): EmailTemplate {
    const roleDisplay = data.userRole === 'department_head' ? 'Department Head' : 'Employee';
    
    return {
      subject: `Welcome to HR Management System - Account Setup Required`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Account Setup</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #0F0F0F; background: #FAF9EE; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; background: white; border-radius: 8px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); }
            .header { background: #181C14; color: #FAF9EE; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
            .header h1 { color: #FAF9EE !important; }
            .header p { color: #FAF9EE !important; }
            .content { background: white; padding: 30px; border-radius: 0 0 8px 8px; }
            .button { display: inline-block; background: #181C14; color: #FAF9EE !important; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: bold; }
            .footer { text-align: center; margin-top: 30px; color: #6B7280; font-size: 14px; }
            .warning { background: #FEF3C7; border: 1px solid #F59E0B; padding: 15px; border-radius: 6px; margin: 20px 0; color: #92400E; }
            h1, h2, h3 { color: #0F0F0F; }
            p { color: #0F0F0F; }
            .button:hover { background: #374151; color: #FAF9EE !important; }
            .content h2 { color: #181C14; }
            .content h3 { color: #181C14; }
            a { color: inherit !important; text-decoration: none !important; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Welcome to TITO HR Management System</h1>
              <p>Account Setup Required</p>
            </div>
            <div class="content">
              <h2>Hello ${data.userName}!</h2>
              <p>Your ${roleDisplay} account has been created in our HR Management System. To complete your account setup, please follow the steps below:</p>
              
              <div class="warning">
                <strong>⚠️ Important:</strong> You must complete your account setup within 7 days. After this period, your setup link will expire.
              </div>
              
              <h3>Setup Instructions:</h3>
              <ol>
                <li>Click the "Complete Account Setup" button below</li>
                <li>Create a secure password for your account</li>
                <li>Verify your account information</li>
                <li>Start using the HR Management System</li>
              </ol>
              
              <div style="text-align: center;">
                <a href="${data.setupUrl}?token=${data.setupToken}" class="button">Complete Account Setup</a>
              </div>
              
              <p><strong>Alternative Setup Link:</strong><br>
              <a href="${data.setupUrl}?token=${data.setupToken}">${data.setupUrl}?token=${data.setupToken}</a></p>
              
              <h3>What's Next?</h3>
              <p>Once you complete your account setup, you'll be able to:</p>
              <ul>
                ${data.userRole === 'department_head' ? `
                <li>View and manage your department</li>
                <li>Approve leave requests from your team</li>
                <li>Review attendance records</li>
                <li>Access department reports</li>
                ` : `
                <li>View your personal dashboard</li>
                <li>Submit leave requests</li>
                <li>Check your attendance records</li>
                <li>View your payroll information</li>
                `}
              </ul>
              
              <p>If you have any questions or need assistance, please contact your HR department.</p>
            </div>
            <div class="footer">
              <p>This is an automated message from the TITO HR Management System.</p>
              <p>Please do not reply to this email.</p>
            </div>
          </div>
        </body>
        </html>
      `,
      text: `
        Welcome to HR Management System - Account Setup Required
        
        Hello ${data.userName}!
        
        Your ${roleDisplay} account has been created in our HR Management System. To complete your account setup, please follow the steps below:
        
        ⚠️ Important: You must complete your account setup within 7 days. After this period, your setup link will expire.
        
        Setup Instructions:
        1. Click the setup link below
        2. Create a secure password for your account
        3. Verify your account information
        4. Start using the HR Management System
        
        Setup Link: ${data.setupUrl}?token=${data.setupToken}
        
        What's Next?
        Once you complete your account setup, you'll be able to:
        ${data.userRole === 'department_head' ? `
        - View and manage your department
        - Approve leave requests from your team
        - Review attendance records
        - Access department reports
        ` : `
        - View your personal dashboard
        - Submit leave requests
        - Check your attendance records
        - View your payroll information
        `}
        
        If you have any questions or need assistance, please contact your HR department.
        
        This is an automated message from the HR Management System.
        Please do not reply to this email.
      `
    };
  }
}

// Export singleton instance
export const emailService = new EmailService();
