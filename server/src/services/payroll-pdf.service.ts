/**
 * Payroll PDF Service
 * 
 * This service handles PDF generation for payroll paystubs.
 */

import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { query } from '../config/database/connection';
import { PayrollRecord } from '../types/payroll';

export class PayrollPDFService {
  /**
   * Generate paystub PDF for a payroll record
   */
  async generatePaystubPDF(payrollRecordId: string): Promise<{ success: boolean; filePath?: string; message: string }> {
    try {
      // Get payroll record with details
      const payrollRecord = await this.getPayrollRecordWithDetails(payrollRecordId);
      
      if (!payrollRecord) {
        return {
          success: false,
          message: 'Payroll record not found'
        };
      }

      // Create PDF document
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      
      // Create output directory if it doesn't exist
      const outputDir = path.join(process.cwd(), 'uploads', 'paystubs');
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }

      // Generate filename
      const filename = `paystub_${payrollRecord.employee_id_number}_${payrollRecord.payroll_period_id}.pdf`;
      const filePath = path.join(outputDir, filename);
      
      // Pipe PDF to file
      doc.pipe(fs.createWriteStream(filePath));

      // Generate PDF content
      this.generatePaystubContent(doc, payrollRecord);

      // Finalize PDF
      doc.end();

      return {
        success: true,
        filePath: filePath,
        message: 'Paystub PDF generated successfully'
      };

    } catch (error) {
      console.error('Error in generatePaystubPDF:', error);
      return {
        success: false,
        message: 'Failed to generate paystub PDF'
      };
    }
  }

  /**
   * Get payroll record with all details
   */
  private async getPayrollRecordWithDetails(payrollRecordId: string): Promise<any> {
    try {
      const result = await query(
        `SELECT 
           pr.*, pp.period_name, pp.start_date, pp.end_date,
           u.full_name as employee_name, u.employee_id,
           d.name as department_name,
           dh.full_name as department_head_name
         FROM payroll_records pr
         LEFT JOIN payroll_periods pp ON pr.payroll_period_id = pp.id
         LEFT JOIN users u ON pr.user_id = u.id
         LEFT JOIN departments d ON u.department_id = d.id
         LEFT JOIN users dh ON pr.department_head_id = dh.id
         WHERE pr.id = $1`,
        [payrollRecordId]
      );

      if (result.rows.length === 0) {
        return null;
      }

      const payrollRecord = result.rows[0];

      // Get payroll benefits
      const benefitsResult = await query(
        `SELECT pb.*, bt.name as benefit_type_name, bc.name as benefit_category_name
         FROM payroll_benefits pb
         LEFT JOIN benefit_types bt ON pb.benefit_type_id = bt.id
         LEFT JOIN benefit_categories bc ON bt.category_id = bc.id
         WHERE pb.payroll_record_id = $1`,
        [payrollRecordId]
      );

      // Get payroll deductions
      const deductionsResult = await query(
        `SELECT pd.*, dt.name as deduction_type_name, dc.name as deduction_category_name
         FROM payroll_deductions pd
         LEFT JOIN deduction_types dt ON pd.deduction_type_id = dt.id
         LEFT JOIN deduction_categories dc ON dt.category_id = dc.id
         WHERE pd.payroll_record_id = $1`,
        [payrollRecordId]
      );

      // Leave summary within the payroll period (to mirror UI)
      const leaveTotalResult = await query(
        `SELECT COUNT(*)::int AS total_leave_days
         FROM attendance_records
         WHERE user_id = $1 AND date BETWEEN $2 AND $3 AND status = 'on_leave'`,
        [payrollRecord.user_id, payrollRecord.start_date, payrollRecord.end_date]
      );
      const leaveBreakdownResult = await query(
        `SELECT COALESCE(leave_type_name, 'Leave') AS leave_type_name, COUNT(*)::int AS days
         FROM attendance_records
         WHERE user_id = $1 AND date BETWEEN $2 AND $3 AND status = 'on_leave'
         GROUP BY COALESCE(leave_type_name, 'Leave')
         ORDER BY leave_type_name`,
        [payrollRecord.user_id, payrollRecord.start_date, payrollRecord.end_date]
      );

      return {
        ...payrollRecord,
        benefits: benefitsResult.rows,
        deductions: deductionsResult.rows,
        leave_summary: {
          total_leave_days: leaveTotalResult.rows[0]?.total_leave_days || 0,
          breakdown: leaveBreakdownResult.rows || []
        }
      };

    } catch (error) {
      console.error('Error in getPayrollRecordWithDetails:', error);
      return null;
    }
  }

  /**
   * Generate paystub content
   */
  private generatePaystubContent(doc: any, payrollRecord: any): void {
    const formatCurrency = (n: number) => `₱${new Intl.NumberFormat('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(n || 0))}`;

    const { employee_name, employee_id, department_name, period_name, start_date, end_date } = payrollRecord;

    // Header
    doc.fillColor('#111827').fontSize(18).text('TITO HR Management', 50, 30, { align: 'center' });
    doc.fillColor('#111827').fontSize(14).text('Paystub', 50, 50, { align: 'center' });
    doc.fillColor('#6b7280').fontSize(10).text(`${period_name} (${new Date(start_date).toLocaleDateString()} - ${new Date(end_date).toLocaleDateString()})`, 50, 66, { align: 'center' });

    // Employee info block
    let y = 95;
    doc.fillColor('#111827').fontSize(12).text('Employee Information', 50, y);
    y += 16;
    doc.fillColor('#000000').fontSize(10);
    doc.text(`Employee: ${employee_name}`, 50, y);
    doc.text(`Employee ID: ${employee_id}`, 300, y);
    y += 14;
    doc.text(`Department: ${department_name || 'N/A'}`, 50, y);
    doc.text(`Pay Date: ${new Date().toLocaleDateString()}`, 300, y);

    // Salary details
    y += 28;
    doc.fillColor('#111827').fontSize(12).text('Salary Details', 50, y);
    y += 16;
    doc.fillColor('#000000').fontSize(10);
    doc.text(`Monthly Salary`, 50, y, { width: 220 });
    doc.text(formatCurrency(payrollRecord.monthly_salary), 260, y, { width: 80, align: 'right' });
    y += 14;
    doc.text(`Total Work Hours`, 50, y, { width: 220 });
    doc.text(`${Number(payrollRecord.total_worked_hours || 0).toFixed(2)} hrs`, 260, y, { width: 80, align: 'right' });
    y += 14;
    doc.text(`Overtime Hours`, 50, y, { width: 220 });
    doc.text(`${Number(payrollRecord.total_overtime_hours || 0).toFixed(2)} hrs`, 260, y, { width: 80, align: 'right' });
    y += 14;
    doc.text(`Gross Pay`, 50, y, { width: 220 });
    doc.text(formatCurrency(payrollRecord.gross_pay), 260, y, { width: 80, align: 'right' });

    // Two columns: Benefits (left) and Deductions (right)
    const colTop = y + 24;
    const leftX = 50;
    const rightX = 320;
    const nameWidth = 160;
    const amtWidth = 100;

    // Benefits column
    doc.fillColor('#111827').fontSize(12).text('Benefits', leftX, colTop);
    let by = colTop + 16;
    doc.fillColor('#000000').fontSize(10);
    if (Array.isArray(payrollRecord.benefits) && payrollRecord.benefits.length > 0) {
      payrollRecord.benefits.forEach((benefit: any) => {
        doc.text(`${benefit.benefit_name}`, leftX, by, { width: nameWidth });
        doc.text(`+${formatCurrency(benefit.benefit_amount)}`, leftX + nameWidth, by, { width: amtWidth, align: 'right' });
        by += 14;
      });
    } else if (Number(payrollRecord.total_benefits || 0) > 0) {
      doc.text(`Benefits`, leftX, by, { width: nameWidth });
      doc.text(`+${formatCurrency(payrollRecord.total_benefits)}`, leftX + nameWidth, by, { width: amtWidth, align: 'right' });
      by += 14;
    } else {
      doc.fillColor('#6b7280').text('No benefits', leftX, by);
      doc.fillColor('#000000');
      by += 14;
    }
    doc.text(`Total Benefits`, leftX, by + 4, { width: nameWidth });
    doc.text(`+${formatCurrency(payrollRecord.total_benefits)}`, leftX + nameWidth, by + 4, { width: amtWidth, align: 'right' });

    // Deductions column
    doc.fillColor('#111827').fontSize(12).text('Deductions', rightX, colTop);
    let dy = colTop + 16;
    doc.fillColor('#000000').fontSize(10);
    if (Array.isArray(payrollRecord.deductions) && payrollRecord.deductions.length > 0) {
      payrollRecord.deductions.forEach((deduction: any) => {
        doc.text(`${deduction.deduction_name}`, rightX, dy, { width: nameWidth });
        doc.text(`-${formatCurrency(deduction.deduction_amount)}`, rightX + nameWidth, dy, { width: amtWidth, align: 'right' });
        dy += 14;
      });
    } else if (Number(payrollRecord.total_deductions || 0) > 0) {
      doc.text(`Deductions`, rightX, dy, { width: nameWidth });
      doc.text(`-${formatCurrency(payrollRecord.total_deductions)}`, rightX + nameWidth, dy, { width: amtWidth, align: 'right' });
      dy += 14;
    } else {
      doc.fillColor('#6b7280').text('No deductions', rightX, dy);
      doc.fillColor('#000000');
      dy += 14;
    }
    doc.text(`Total Deductions`, rightX, dy + 4, { width: nameWidth });
    doc.text(`-${formatCurrency(payrollRecord.total_deductions)}`, rightX + nameWidth, dy + 4, { width: amtWidth, align: 'right' });

    // Move below the lower column
    y = Math.max(by, dy) + 28;

    // Summary
    doc.fillColor('#111827').fontSize(12).text('Summary', 50, y);
    y += 16;
    doc.fillColor('#000000').fontSize(10);
    doc.text(`Gross Pay`, 50, y, { width: 220 });
    doc.text(formatCurrency(payrollRecord.gross_pay), 260, y, { width: 80, align: 'right' });
    y += 14;
    doc.text(`Benefits`, 50, y, { width: 220 });
    doc.text(`+${formatCurrency(payrollRecord.total_benefits)}`, 260, y, { width: 80, align: 'right' });
    y += 14;
    doc.text(`Deductions`, 50, y, { width: 220 });
    doc.text(`-${formatCurrency(payrollRecord.total_deductions)}`, 260, y, { width: 80, align: 'right' });
    y += 18;
    doc.fontSize(12).text(`Net Pay`, 50, y, { width: 220 });
    doc.fontSize(12).text(formatCurrency(payrollRecord.net_pay), 260, y, { width: 80, align: 'right' });

    // Leave summary (optional)
    if (payrollRecord.leave_summary) {
      y += 24;
      doc.fillColor('#111827').fontSize(12).text('Leave Summary (this period)', 50, y);
      y += 16;
      doc.fillColor('#000000').fontSize(10).text(`Total Leave Days: ${payrollRecord.leave_summary.total_leave_days}`, 50, y);
      if (Array.isArray(payrollRecord.leave_summary.breakdown) && payrollRecord.leave_summary.breakdown.length > 0) {
        y += 14;
        payrollRecord.leave_summary.breakdown.forEach((item: any) => {
          doc.text(`${item.leave_type_name}: ${item.days} day${item.days === 1 ? '' : 's'}`, 50, y);
          y += 12;
        });
      }
    }

    // Footer
    doc.fillColor('#6b7280').fontSize(8).text('Generated on: ' + new Date().toLocaleString(), 50, 780, { align: 'center' });
  }

  /**
   * Generate bulk paystubs for a payroll period
   */
  async generateBulkPaystubs(payrollPeriodId: string): Promise<{ success: boolean; filePaths?: string[]; message: string }> {
    try {
      // Get all payroll records for the period
      const result = await query(
        'SELECT id FROM payroll_records WHERE payroll_period_id = $1',
        [payrollPeriodId]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'No payroll records found for this period'
        };
      }

      const filePaths: string[] = [];
      
      // Generate PDF for each payroll record
      for (const record of result.rows) {
        const pdfResult = await this.generatePaystubPDF(record.id);
        if (pdfResult.success && pdfResult.filePath) {
          filePaths.push(pdfResult.filePath);
        }
      }

      return {
        success: true,
        filePaths: filePaths,
        message: `Generated ${filePaths.length} paystub PDFs`
      };

    } catch (error) {
      console.error('Error in generateBulkPaystubs:', error);
      return {
        success: false,
        message: 'Failed to generate bulk paystubs'
      };
    }
  }
}

// Export singleton instance
export const payrollPDFService = new PayrollPDFService();
