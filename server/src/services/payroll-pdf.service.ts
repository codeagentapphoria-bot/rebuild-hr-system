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

      return {
        ...payrollRecord,
        benefits: benefitsResult.rows,
        deductions: deductionsResult.rows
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
    const { employee_name, employee_id, department_name, period_name, start_date, end_date } = payrollRecord;
    
    // Header with proper styling
    doc.fillColor('#1e40af').fontSize(20).text('TITO HR MANAGEMENT SYSTEM', 50, 30, { align: 'center' });
    doc.fillColor('#1e40af').fontSize(16).text('PAYSTUB', 50, 55, { align: 'center' });
    doc.fillColor('#374151').fontSize(12).text(`${period_name} (${new Date(start_date).toLocaleDateString()} - ${new Date(end_date).toLocaleDateString()})`, 50, 80, { align: 'center' });
    
    // Employee Information
    doc.fillColor('#1e40af').fontSize(14).text('Employee Information', 50, 120);
    doc.fillColor('#000000').fontSize(10);
    doc.text(`Name: ${employee_name}`, 50, 140);
    doc.text(`Employee ID: ${employee_id}`, 50, 155);
    doc.text(`Department: ${department_name}`, 50, 170);
    
    // Pay Period Information
    doc.fillColor('#1e40af').fontSize(14).text('Pay Period Information', 50, 200);
    doc.fillColor('#000000').fontSize(10);
    doc.text(`Period: ${period_name}`, 50, 220);
    doc.text(`Start Date: ${new Date(start_date).toLocaleDateString()}`, 50, 235);
    doc.text(`End Date: ${new Date(end_date).toLocaleDateString()}`, 50, 250);
    
    // Earnings
    doc.fillColor('#1e40af').fontSize(14).text('Earnings', 50, 280);
    doc.fillColor('#000000').fontSize(10);
    doc.text(`Monthly Salary: $${payrollRecord.monthly_salary.toFixed(2)}`, 50, 300);
    doc.text(`Hours Worked: ${payrollRecord.total_worked_hours}`, 50, 315);
    doc.text(`Overtime Hours: ${payrollRecord.total_overtime_hours}`, 50, 330);
    doc.text(`Gross Pay: $${payrollRecord.gross_pay.toFixed(2)}`, 50, 345);
    
    // Benefits
    if (payrollRecord.benefits && payrollRecord.benefits.length > 0) {
      doc.fillColor('#1e40af').fontSize(14).text('Benefits', 50, 375);
      doc.fillColor('#000000').fontSize(10);
      let yPos = 395;
      payrollRecord.benefits.forEach((benefit: any) => {
        doc.text(`${benefit.benefit_name}: $${benefit.benefit_amount.toFixed(2)}`, 50, yPos);
        yPos += 15;
      });
      doc.text(`Total Benefits: $${payrollRecord.total_benefits.toFixed(2)}`, 50, yPos);
    }
    
    // Deductions
    if (payrollRecord.deductions && payrollRecord.deductions.length > 0) {
      const deductionsY = payrollRecord.benefits && payrollRecord.benefits.length > 0 ? 450 : 375;
      doc.fillColor('#1e40af').fontSize(14).text('Deductions', 50, deductionsY);
      doc.fillColor('#000000').fontSize(10);
      let yPos = deductionsY + 20;
      payrollRecord.deductions.forEach((deduction: any) => {
        doc.text(`${deduction.deduction_name}: $${deduction.deduction_amount.toFixed(2)}`, 50, yPos);
        yPos += 15;
      });
      doc.text(`Total Deductions: $${payrollRecord.total_deductions.toFixed(2)}`, 50, yPos);
    }
    
    // Net Pay
    const netPayY = payrollRecord.deductions && payrollRecord.deductions.length > 0 ? 500 : 425;
    doc.fontSize(16).text(`Net Pay: $${payrollRecord.net_pay.toFixed(2)}`, 50, netPayY, { align: 'center' });
    
    // Footer
    doc.fontSize(8).text('Generated on: ' + new Date().toLocaleString(), 50, 750, { align: 'center' });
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
