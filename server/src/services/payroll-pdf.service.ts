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
      
      // Pipe PDF to file and wait until fully written
      const writeStream = fs.createWriteStream(filePath);
      doc.pipe(writeStream);

      // Generate PDF content
      this.generatePaystubContent(doc, payrollRecord);

      // Finalize PDF and await completion
      const finished = new Promise<void>((resolve, reject) => {
        writeStream.on('finish', () => resolve());
        writeStream.on('error', (err) => reject(err));
      });
      doc.end();
      await finished;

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
   * Generate a single combined PDF containing paystubs for all records in a period
   * If departmentId is provided, restrict to that department only.
   */
  async generateCombinedPaystubsForPeriod(payrollPeriodId: string, departmentId?: string): Promise<{ success: boolean; filePath?: string; message: string }> {
    try {
      const periodRes = await query('SELECT id, period_name FROM payroll_periods WHERE id = $1', [payrollPeriodId]);
      if (periodRes.rows.length === 0) {
        return { success: false, message: 'Payroll period not found' };
      }
      const periodName = periodRes.rows[0].period_name || 'period';

      // Get record ids for the scope
      let recordsRes;
      if (departmentId) {
        recordsRes = await query(
          `SELECT pr.id
           FROM payroll_records pr
           JOIN users u ON pr.user_id = u.id
           WHERE pr.payroll_period_id = $1 AND u.department_id = $2
           ORDER BY u.full_name`,
          [payrollPeriodId, departmentId]
        );
      } else {
        recordsRes = await query(
          `SELECT id FROM payroll_records WHERE payroll_period_id = $1 ORDER BY created_at ASC`,
          [payrollPeriodId]
        );
      }

      const recordIds: string[] = recordsRes.rows.map((r: any) => r.id);
      if (recordIds.length === 0) {
        return { success: false, message: 'No payroll records found for this period' };
      }

      // Prepare output
      const outputDir = path.join(process.cwd(), 'uploads', 'paystubs');
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }
      const safePeriod = String(periodName).replace(/[^a-z0-9_\-]/gi, '_');
      const filename = departmentId ? `paystubs_department_${departmentId}_${safePeriod}.pdf` : `paystubs_${safePeriod}.pdf`;
      const filePath = path.join(outputDir, filename);

      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const writeStream = fs.createWriteStream(filePath);
      doc.pipe(writeStream);

      // Render each record
      let first = true;
      for (const recId of recordIds) {
        const rec = await this.getPayrollRecordWithDetails(recId);
        if (!rec) {
          continue;
        }
        if (!first) {
          doc.addPage();
        }
        this.generatePaystubContent(doc, rec);
        first = false;
      }

      const finished = new Promise<void>((resolve, reject) => {
        writeStream.on('finish', () => resolve());
        writeStream.on('error', (err) => reject(err));
      });
      doc.end();
      await finished;

      return { success: true, filePath, message: 'Combined paystubs PDF generated' };
    } catch (error) {
      console.error('Error in generateCombinedPaystubsForPeriod:', error);
      return { success: false, message: 'Failed to generate combined paystubs' };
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
      const leaveDatesResult = await query(
        `SELECT date
         FROM attendance_records
         WHERE user_id = $1 AND date BETWEEN $2 AND $3 AND status = 'on_leave'
         ORDER BY date`,
        [payrollRecord.user_id, payrollRecord.start_date, payrollRecord.end_date]
      );

      return {
        ...payrollRecord,
        benefits: benefitsResult.rows,
        deductions: deductionsResult.rows,
        leave_summary: {
          total_leave_days: leaveTotalResult.rows[0]?.total_leave_days || 0,
          breakdown: leaveBreakdownResult.rows || [],
          dates: (leaveDatesResult.rows || []).map((r: any) => r.date)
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
    const formatDate = (d: any) => {
      const dt = new Date(d);
      const day = String(dt.getDate()).padStart(2, '0');
      const mon = dt.toLocaleString('en-US', { month: 'short' });
      const year = dt.getFullYear();
      return `${day}-${mon}-${year}`;
    };

    const { employee_name, employee_id, department_name, period_name, start_date, end_date } = payrollRecord;

    // Layout helpers for consistent spacing and alignment
    const pageWidth = doc.page.width;
    const margins = doc.page.margins;
    const contentStartX = margins.left; // left margin
    const contentWidth = pageWidth - margins.left - margins.right; // usable width
    const columnGap = 24; // consistent space between left and right sections
    const colWidth = Math.floor((contentWidth - columnGap) / 2); // equal width columns
    const innerPaddingX = 8; // padding inside each section/column
    const amountWidth = 100; // width allotted for right-aligned amounts
    const valueGutter = 8; // gap between label block and value block

    // Header
    doc.fillColor('#111827').fontSize(18).text('TITO HR Management', 50, 30, { align: 'center' });
    doc.fillColor('#111827').fontSize(14).text('Paystub', 50, 50, { align: 'center' });
    doc.fillColor('#6b7280').fontSize(10).text(`${period_name} (${new Date(start_date).toLocaleDateString()} - ${new Date(end_date).toLocaleDateString()})`, 50, 66, { align: 'center' });

    // Employee info block
    let y = 95;
    doc.fillColor('#111827').fontSize(12).text('Employee Information', contentStartX, y);
    y += 16;
    doc.fillColor('#000000').fontSize(10);
    doc.text(`Employee: ${employee_name}`, contentStartX, y);
    doc.text(`Employee ID: ${employee_id}`, contentStartX + colWidth + columnGap, y);
    y += 14;
    doc.text(`Department: ${department_name || 'N/A'}`, contentStartX, y);
    doc.text(`Pay Date: ${new Date().toLocaleDateString()}`, contentStartX + colWidth + columnGap, y);

    // Salary details
    y += 28;
    doc.fillColor('#111827').fontSize(12).text('Salary Details', contentStartX, y);
    y += 16;
    doc.fillColor('#000000').fontSize(10);
    const labelX = contentStartX + innerPaddingX; // add padding inside section
    const valueX = contentStartX + contentWidth - innerPaddingX - amountWidth; // fixed value column aligned to right edge
    const labelWidthMain = (valueX - labelX) - valueGutter; // uniform label width for pixel-perfect alignment
    doc.text(`Monthly Salary`, labelX, y, { width: labelWidthMain });
    doc.text(formatCurrency(payrollRecord.monthly_salary), valueX, y, { width: amountWidth, align: 'right' });
    y += 14;
    doc.text(`Total Work Hours`, labelX, y, { width: labelWidthMain });
    doc.text(`${Number(payrollRecord.total_worked_hours || 0).toFixed(2)} hrs`, valueX, y, { width: amountWidth, align: 'right' });
    y += 14;
    doc.text(`Overtime Hours`, labelX, y, { width: labelWidthMain });
    doc.text(`${Number(payrollRecord.total_overtime_hours || 0).toFixed(2)} hrs`, valueX, y, { width: amountWidth, align: 'right' });
    y += 14;
    doc.text(`Gross Pay`, labelX, y, { width: labelWidthMain });
    doc.text(formatCurrency(payrollRecord.gross_pay), valueX, y, { width: amountWidth, align: 'right' });

    // Two columns: Benefits (left) and Deductions (right)
    const colTop = y + 24;
    const leftX = contentStartX; // left column x
    const rightX = contentStartX + colWidth + columnGap; // right column x with consistent gap
    const nameWidth = colWidth - (innerPaddingX * 2) - amountWidth; // compact name width inside column with padding
    const amtWidth = amountWidth;

    // Benefits column
    doc.fillColor('#111827').fontSize(12).text('Benefits', leftX, colTop);
    let by = colTop + 16;
    doc.fillColor('#000000').fontSize(10);
    if (Array.isArray(payrollRecord.benefits) && payrollRecord.benefits.length > 0) {
      payrollRecord.benefits.forEach((benefit: any) => {
        doc.text(`${benefit.benefit_name}`, leftX + innerPaddingX, by, { width: nameWidth });
        doc.text(`+${formatCurrency(benefit.benefit_amount)}`, leftX + colWidth - innerPaddingX - amtWidth, by, { width: amtWidth, align: 'right' });
        by += 14;
      });
    } else if (Number(payrollRecord.total_benefits || 0) > 0) {
      doc.text(`Benefits`, leftX + innerPaddingX, by, { width: nameWidth });
      doc.text(`+${formatCurrency(payrollRecord.total_benefits)}`, leftX + colWidth - innerPaddingX - amtWidth, by, { width: amtWidth, align: 'right' });
      by += 14;
    } else {
      doc.fillColor('#6b7280').text('No benefits', leftX, by);
      doc.fillColor('#000000');
      by += 14;
    }
    doc.text(`Total Benefits`, leftX + innerPaddingX, by + 4, { width: nameWidth });
    doc.text(`+${formatCurrency(payrollRecord.total_benefits)}`, leftX + colWidth - innerPaddingX - amtWidth, by + 4, { width: amtWidth, align: 'right' });

    // Deductions column
    doc.fillColor('#111827').fontSize(12).text('Deductions', rightX, colTop);
    let dy = colTop + 16;
    doc.fillColor('#000000').fontSize(10);
    if (Array.isArray(payrollRecord.deductions) && payrollRecord.deductions.length > 0) {
      payrollRecord.deductions.forEach((deduction: any) => {
        doc.text(`${deduction.deduction_name}`, rightX + innerPaddingX, dy, { width: nameWidth });
        doc.text(`-${formatCurrency(deduction.deduction_amount)}`, rightX + colWidth - innerPaddingX - amtWidth, dy, { width: amtWidth, align: 'right' });
        dy += 14;
      });
    } else if (Number(payrollRecord.total_deductions || 0) > 0) {
      doc.text(`Deductions`, rightX + innerPaddingX, dy, { width: nameWidth });
      doc.text(`-${formatCurrency(payrollRecord.total_deductions)}`, rightX + colWidth - innerPaddingX - amtWidth, dy, { width: amtWidth, align: 'right' });
      dy += 14;
    } else {
      doc.fillColor('#6b7280').text('No deductions', rightX, dy);
      doc.fillColor('#000000');
      dy += 14;
    }
    doc.text(`Total Deductions`, rightX + innerPaddingX, dy + 4, { width: nameWidth });
    doc.text(`-${formatCurrency(payrollRecord.total_deductions)}`, rightX + colWidth - innerPaddingX - amtWidth, dy + 4, { width: amtWidth, align: 'right' });

    // Move below the lower column
    y = Math.max(by, dy) + 28;

    // Summary
    doc.fillColor('#111827').fontSize(12).text('Summary', contentStartX, y);
    y += 16;
    doc.fillColor('#000000').fontSize(10);
    doc.text(`Gross Pay`, labelX, y, { width: labelWidthMain });
    doc.text(formatCurrency(payrollRecord.gross_pay), valueX, y, { width: amountWidth, align: 'right' });
    y += 14;
    doc.text(`Benefits`, labelX, y, { width: labelWidthMain });
    doc.text(`+${formatCurrency(payrollRecord.total_benefits)}`, valueX, y, { width: amountWidth, align: 'right' });
    y += 14;
    doc.text(`Deductions`, labelX, y, { width: labelWidthMain });
    doc.text(`-${formatCurrency(payrollRecord.total_deductions)}`, valueX, y, { width: amountWidth, align: 'right' });
    y += 18;
    doc.fontSize(12).text(`Net Pay`, labelX, y, { width: labelWidthMain });
    doc.fontSize(12).text(formatCurrency(payrollRecord.net_pay), valueX, y, { width: amountWidth, align: 'right' });

    // Leave summary (optional)
    if (payrollRecord.leave_summary) {
      y += 24;
      const leaveRange = `${formatDate(payrollRecord.start_date)} – ${formatDate(payrollRecord.end_date)}`;
      doc.fillColor('#111827').fontSize(12).text(`Leave Summary (${leaveRange})`, contentStartX, y);
      y += 16;
      doc.fillColor('#000000').fontSize(10).text(`Total Leave Days: ${payrollRecord.leave_summary.total_leave_days}`, contentStartX, y);
      if (Array.isArray(payrollRecord.leave_summary.breakdown) && payrollRecord.leave_summary.breakdown.length > 0) {
        y += 14;
        payrollRecord.leave_summary.breakdown.forEach((item: any) => {
          doc.text(`${item.leave_type_name}: ${item.days} day${item.days === 1 ? '' : 's'}`, contentStartX, y);
          y += 12;
        });
      }
      if (Array.isArray(payrollRecord.leave_summary.dates) && payrollRecord.leave_summary.dates.length > 0) {
        y += 10;
        const msPerDay = 24 * 60 * 60 * 1000;
        const sortedDates = (payrollRecord.leave_summary.dates as any[])
          .map((d: any) => new Date(d))
          .sort((a: Date, b: Date) => a.getTime() - b.getTime());

        const ranges: Array<{ start: Date; end: Date }> = [];
        let rangeStart: Date | null = null;
        let prev: Date | null = null;

        sortedDates.forEach((dt) => {
          const day = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
          if (!rangeStart) {
            rangeStart = day;
            prev = day;
            return;
          }
          if (prev && (day.getTime() - prev.getTime() === msPerDay)) {
            // contiguous day; extend range
            prev = day;
          } else {
            // close previous range
            ranges.push({ start: rangeStart, end: prev! });
            rangeStart = day;
            prev = day;
          }
        });
        if (rangeStart) {
          ranges.push({ start: rangeStart, end: prev! });
        }

        const formattedRanges = ranges.map((r) => {
          if (r.start.getTime() === r.end.getTime()) {
            return formatDate(r.start);
          }
          return `${formatDate(r.start)} – ${formatDate(r.end)}`;
        });

        const datesLine = `Leave Dates: ${formattedRanges.join(', ')}`;
        doc.text(datesLine, contentStartX, y, { width: contentWidth });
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
