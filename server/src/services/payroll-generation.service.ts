/**
 * Payroll Generation Service
 * 
 * This service handles automatic payroll generation for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  PayrollGenerationRequest,
  PayrollPeriodResponse,
  PayrollRecordsResponse
} from '../types/payroll';
import { payrollPeriodService } from './payroll-period.service';
import { payrollRecordService } from './payroll-record.service';
import { payrollBenefitService } from './payroll-benefit.service';
import { payrollDeductionService } from './payroll-deduction.service';
import { notificationService } from './notification.service';

export class PayrollGenerationService {
  /**
   * Generate payroll for a period
   */
  async generatePayroll(data: PayrollGenerationRequest): Promise<PayrollPeriodResponse> {
    try {
      const { period_name, start_date, end_date, created_by } = data;

      // Create payroll period first
      const periodResult = await payrollPeriodService.createPayrollPeriod({
        period_name,
        start_date,
        end_date,
        total_working_days: this.calculateWorkingDays(start_date, end_date),
        total_working_hours: this.calculateWorkingHours(start_date, end_date),
        created_by
      });

      if (!periodResult.success || !periodResult.data) {
        return {
          success: false,
          message: 'Failed to create payroll period',
          timestamp: new Date().toISOString()
        };
      }

      const payrollPeriodId = periodResult.data.id;

      // Get all active employees
      const employees = await query(
        `SELECT u.id, u.full_name, u.employee_id, u.monthly_salary, u.department_id,
                d.name as department_name, dh.id as department_head_id
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         LEFT JOIN users dh ON d.id = (
           SELECT department_id FROM users WHERE role = 'department_head' AND department_id = u.department_id LIMIT 1
         )
         WHERE u.role = 'employee' AND u.is_active = true`,
        []
      );

      if (employees.rows.length === 0) {
        return {
          success: false,
          message: 'No active employees found',
          timestamp: new Date().toISOString()
        };
      }

      // Generate payroll records for each employee
      const payrollRecords = [];
      for (const employee of employees.rows) {
        const payrollRecord = await this.generateEmployeePayroll(
          payrollPeriodId,
          employee,
          start_date,
          end_date
        );

        if (payrollRecord.success && payrollRecord.data) {
          payrollRecords.push(payrollRecord.data);
        }
      }

      // Update payroll period status to draft (stay hidden until explicitly submitted for review)
      await payrollPeriodService.updatePayrollPeriod(payrollPeriodId, {
        status: 'draft',
        generated_at: new Date()
      });

      // Do not notify department heads on generation; notification will be sent when HR submits for review

      return {
        success: true,
        data: periodResult.data,
        message: `Payroll generated successfully for ${payrollRecords.length} employees`,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in generatePayroll:', error);
      return {
        success: false,
        message: 'Failed to generate payroll',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Generate payroll record for a specific employee
   */
  private async generateEmployeePayroll(
    payrollPeriodId: string,
    employee: any,
    startDate: string,
    endDate: string
  ): Promise<any> {
    try {
      // Calculate attendance hours
      const attendanceData = await this.calculateAttendanceHours(employee.id, startDate, endDate);
      
      // Calculate overtime hours
      const overtimeData = await this.calculateOvertimeHours(employee.id, startDate, endDate);
      
      // Calculate benefits (respect yearly payment month/day)
      const benefitsData = await this.calculateEmployeeBenefits(employee.id, startDate, endDate);
      
      // Calculate deductions
      const deductionsData = await this.calculateEmployeeDeductions(employee.id);
      
      // Calculate actual deduction amounts based on remaining balances
      const actualDeductionsResult = await this.calculateActualDeductions(employee.id, deductionsData);
      
      // Calculate payroll amounts
      const payrollCalculations = this.calculatePayrollAmounts(
        employee.monthly_salary,
        attendanceData,
        overtimeData,
        benefitsData,
        actualDeductionsResult.deductions,
        startDate,
        endDate
      );

      // Create payroll record
      const payrollRecord = await payrollRecordService.createPayrollRecord({
        payroll_period_id: payrollPeriodId,
        user_id: employee.id,
        employee_name: employee.full_name,
        employee_id_number: employee.employee_id,
        department_name: employee.department_name,
        monthly_salary: employee.monthly_salary,
        total_worked_hours: attendanceData.totalHours,
        total_overtime_hours: overtimeData.totalHours,
        total_hours: attendanceData.totalHours + overtimeData.totalHours,
        gross_pay: payrollCalculations.grossPay,
        total_benefits: payrollCalculations.totalBenefits,
        total_deductions: payrollCalculations.totalDeductions,
        net_pay: payrollCalculations.netPay,
        department_head_id: employee.department_head_id
      });

      if (payrollRecord.success && payrollRecord.data) {
        // Create payroll benefits
        for (const benefit of benefitsData) {
          await payrollBenefitService.createPayrollBenefit(
            payrollRecord.data.id,
            benefit.benefit_type_id,
            benefit.benefit_name,
            benefit.benefit_category,
            benefit.benefit_amount
          );
        }

        // Create payroll deductions with actual amounts
        if (payrollRecord.data) {
          for (const deduction of actualDeductionsResult.deductions) {
            if (deduction.actual_amount > 0) {
              await payrollDeductionService.createPayrollDeduction(
                payrollRecord.data.id,
                deduction.deduction_type_id || deduction.id,
                deduction.deduction_name,
                deduction.deduction_category,
                deduction.actual_amount
              );

              // Create deduction payment record and update remaining balance
              await this.createDeductionPayment(
                deduction.employee_deduction_id,
                payrollPeriodId,
                deduction.actual_amount,
                endDate
              );
            }
          }
        }
      }

      return payrollRecord;

    } catch (error) {
      console.error('Error in generateEmployeePayroll:', error);
      return {
        success: false,
        message: 'Failed to generate payroll for employee',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Calculate attendance hours for an employee
   */
  private async calculateAttendanceHours(userId: string, startDate: string, endDate: string): Promise<any> {
    // Only count working days (Monday to Friday), exclude weekends
    const result = await query(
      `SELECT 
         COALESCE(SUM(total_hours_worked), 0) as total_hours,
         COALESCE(SUM(total_late_deduction_hours), 0) as late_deduction_hours,
         COUNT(*) as working_days
       FROM attendance_records 
       WHERE user_id = $1 
         AND date >= $2 
         AND date <= $3 
         AND status IN ('present', 'late', 'half_day', 'on_leave')
         AND EXTRACT(dow FROM date) BETWEEN 1 AND 5`,
      [userId, startDate, endDate]
    );

    return {
      totalHours: parseFloat(result.rows[0]?.total_hours || 0),
      lateDeductionHours: parseFloat(result.rows[0]?.late_deduction_hours || 0),
      workingDays: parseInt(result.rows[0]?.working_days || 0)
    };
  }

  /**
   * Calculate overtime hours for an employee
   */
  private async calculateOvertimeHours(userId: string, startDate: string, endDate: string): Promise<any> {
    const result = await query(
      `SELECT COALESCE(SUM(approved_hours), 0) as total_hours
       FROM overtime_requests 
       WHERE user_id = $1 
         AND date >= $2 
         AND date <= $3 
         AND status = 'approved'`,
      [userId, startDate, endDate]
    );

    return {
      totalHours: parseFloat(result.rows[0]?.total_hours || 0)
    };
  }

  /**
   * Calculate employee benefits
   */
  private async calculateEmployeeBenefits(userId: string, startDate: string, endDate: string): Promise<any[]> {
    const result = await query(
      `SELECT eb.id, bt.id as benefit_type_id, bt.name as benefit_name,
              bc.name as benefit_category, bt.value as benefit_amount,
              bt.frequency, bt.payment_month, bt.payment_day
       FROM employee_benefits eb
       JOIN benefit_types bt ON eb.benefit_type_id = bt.id
       JOIN benefit_categories bc ON bt.category_id = bc.id
       WHERE eb.user_id = $1 AND eb.is_active = true AND bt.is_active = true`,
      [userId]
    );

    const currentMonth = new Date(startDate).getMonth() + 1;
    const start = new Date(startDate);
    const end = new Date(endDate);

    const rows = result.rows || [];
    // Include monthly benefits always; include yearly only in configured payment_month (and payment_day if provided within range)
    const filtered = rows.filter((b: any) => {
      if ((b.frequency || '').toLowerCase() === 'monthly') return true;
      if ((b.frequency || '').toLowerCase() === 'yearly') {
        if (!b.payment_month) return false;
        if (Number(b.payment_month) !== currentMonth) return false;
        if (b.payment_day) {
          const day = Number(b.payment_day);
          // Check if payment day falls inside the current period
          const payDate = new Date(start.getFullYear(), start.getMonth(), day);
          return payDate >= start && payDate <= end;
        }
        return true;
      }
      // Unknown frequency: default exclude
      return false;
    });

    return filtered;
  }

  /**
   * Calculate employee deductions
   */
  private async calculateEmployeeDeductions(userId: string): Promise<any[]> {
    const result = await query(
      `SELECT ed.id as employee_deduction_id, dt.id as deduction_type_id, dt.name as deduction_name,
              dc.name as deduction_category, ed.monthly_deduction as deduction_amount
       FROM employee_deductions ed
       JOIN deduction_types dt ON ed.deduction_type_id = dt.id
       JOIN deduction_categories dc ON dt.category_id = dc.id
       WHERE ed.user_id = $1 AND ed.is_active = true`,
      [userId]
    );

    return result.rows;
  }

  /**
   * Calculate payroll amounts using the correct interpretation of documentation formula
   * Documentation says: "No Overtime Pay" - overtime hours tracked but not included in pay calculation
   */
  private calculatePayrollAmounts(
    monthlySalary: number,
    attendanceData: any,
    overtimeData: any,
    benefitsData: any[],
    deductionsData: any[],
    startDate: string,
    endDate: string
  ): any {
    // Calculate monthly working hours for this specific month
    const actualWorkingDaysInMonth = this.calculateWorkingDays(startDate, endDate);
    const monthlyWorkingHours = actualWorkingDaysInMonth * 8;
    
    // Use documentation formula but cap at monthly salary for regular work
    // Overtime hours are tracked but NOT included in pay calculation per documentation
    const grossPay = Math.min(
      monthlySalary, // Cap at monthly salary
      (attendanceData.totalHours / monthlyWorkingHours) * monthlySalary
    );
    
    // Calculate total benefits
    const totalBenefits = benefitsData.reduce((sum, benefit) => sum + parseFloat(benefit.benefit_amount), 0);
    
    // Calculate total deductions
    const totalDeductions = deductionsData.reduce((sum, deduction) => sum + parseFloat(deduction.actual_amount || deduction.deduction_amount || 0), 0);
    
    // Calculate net pay
    const netPay = grossPay + totalBenefits - totalDeductions;

    return {
      grossPay: Math.max(0, Math.round(grossPay * 100) / 100), // No negative pay
      totalBenefits: Math.round(totalBenefits * 100) / 100,
      totalDeductions: Math.round(totalDeductions * 100) / 100,
      netPay: Math.max(0, Math.round(netPay * 100) / 100) // No negative pay
    };
  }

  /**
   * Calculate working days between two dates
   */
  private calculateWorkingDays(startDate: string, endDate: string): number {
    const start = new Date(startDate);
    const end = new Date(endDate);
    let workingDays = 0;

    for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
      // Skip weekends (Saturday = 6, Sunday = 0)
      if (date.getDay() !== 0 && date.getDay() !== 6) {
        workingDays++;
      }
    }

    return workingDays;
  }

  /**
   * Calculate working hours between two dates
   */
  private calculateWorkingHours(startDate: string, endDate: string): number {
    const workingDays = this.calculateWorkingDays(startDate, endDate);
    return workingDays * 8; // 8 hours per working day
  }

  /**
   * Regenerate payroll for an existing period
   */
  async regeneratePayrollForPeriod(periodId: string, createdBy: string): Promise<PayrollPeriodResponse> {
    try {
      // Get the existing period
      const periodResult = await query(
        'SELECT * FROM payroll_periods WHERE id = $1',
        [periodId]
      );

      if (periodResult.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll period not found',
          timestamp: new Date().toISOString()
        };
      }

      const period = periodResult.rows[0];

      // Get all active employees (only employees, not HR or department heads)
      const employeesResult = await query(`
        SELECT u.*, d.name as department_name
        FROM users u
        LEFT JOIN departments d ON u.department_id = d.id
        WHERE u.is_active = true AND u.role = 'employee'
        ORDER BY u.full_name
      `);

      const employees = employeesResult.rows;

      if (employees.length === 0) {
        return {
          success: false,
          message: 'No active employees found',
          timestamp: new Date().toISOString()
        };
      }

      // Generate payroll records for each employee
      const payrollRecords = [];
      console.log(`Processing ${employees.length} employees for payroll regeneration`);
      
      for (const employee of employees) {
        try {
          console.log(`Processing employee: ${employee.full_name} (${employee.id}) - Salary: ${employee.monthly_salary}`);
          // Get attendance data for the period
          const attendanceResult = await query(`
            SELECT 
              COALESCE(SUM(total_hours_worked), 0) as total_worked_hours
            FROM attendance_records 
            WHERE user_id = $1 
            AND date BETWEEN $2 AND $3
          AND status IN ('present', 'late', 'half_day', 'on_leave')
          `, [employee.id, period.start_date, period.end_date]);

          const attendance = attendanceResult.rows[0];
          const totalWorkedHours = Number(attendance.total_worked_hours) || 0;
          const totalOvertimeHours = 0; // No overtime tracking in current schema
          const totalHours = totalWorkedHours + totalOvertimeHours;

          // Calculate payroll using the same logic as generateEmployeePayroll
          const monthlySalary = Number(employee.monthly_salary) || 0;
          
          // Get benefits and deductions data
          const benefitsData = await this.calculateEmployeeBenefits(employee.id, period.start_date, period.end_date);
          const deductionsData = await this.calculateEmployeeDeductions(employee.id);
          
          // Get detailed benefits and deductions for record creation
          const benefitsResult = await payrollBenefitService.getEmployeeBenefitsForPayroll(employee.id);
          const deductionsResult = await payrollDeductionService.getEmployeeDeductionsForPayroll(employee.id);
          const actualDeductionsResult = await this.calculateActualDeductions(employee.id, deductionsResult.deductions);
          
          // Use the corrected calculation method
          const attendanceData = { totalHours: totalWorkedHours };
          const overtimeData = { totalHours: totalOvertimeHours };
          
          const payrollCalculations = this.calculatePayrollAmounts(
            monthlySalary,
            attendanceData,
            overtimeData,
            benefitsData,
            actualDeductionsResult.deductions,
            period.start_date,
            period.end_date
          );
          
          const grossPay = payrollCalculations.grossPay;

          // Skip employees without salary
          if (monthlySalary <= 0) {
            console.log(`Skipping employee ${employee.full_name} - no salary set`);
            continue;
          }

          const totalBenefits = payrollCalculations.totalBenefits;
          const totalDeductions = payrollCalculations.totalDeductions;
          const netPay = payrollCalculations.netPay;

          // Create payroll record
          const recordResult = await payrollRecordService.createPayrollRecord({
            payroll_period_id: periodId,
            user_id: employee.id,
            employee_name: employee.full_name,
            employee_id_number: employee.employee_id || '',
            department_name: employee.department_name || 'No Department',
            monthly_salary: monthlySalary,
            total_worked_hours: totalWorkedHours,
            total_overtime_hours: totalOvertimeHours,
            total_hours: totalHours,
            gross_pay: grossPay,
            total_benefits: totalBenefits,
            total_deductions: totalDeductions,
            net_pay: netPay,
            department_head_id: undefined
          });

          if (recordResult.success) {
            console.log(`Created payroll record for ${employee.full_name}: Gross=${grossPay}, Net=${netPay}`);
            payrollRecords.push(recordResult.data);
            
            // Create detailed payroll benefits
            if (recordResult.data) {
              for (const benefit of benefitsResult.benefits) {
                await payrollBenefitService.createPayrollBenefit(
                  recordResult.data.id,
                  benefit.id,
                  benefit.benefit_name,
                  benefit.benefit_category,
                  benefit.benefit_amount
                );
              }

              // Create detailed payroll deductions with actual amounts
              for (const deduction of actualDeductionsResult.deductions) {
                if (deduction.actual_amount > 0) {
                  await payrollDeductionService.createPayrollDeduction(
                    recordResult.data.id,
                    deduction.deduction_type_id || deduction.id,
                    deduction.deduction_name,
                    deduction.deduction_category,
                    deduction.actual_amount
                  );

                  // Create deduction payment record and update remaining balance
                  await this.createDeductionPayment(
                    deduction.employee_deduction_id,
                    periodId,
                    deduction.actual_amount,
                    period.end_date
                  );
                }
              }
            }
          } else {
            console.error(`Failed to create payroll record for ${employee.full_name}:`, recordResult.message);
          }
        } catch (error) {
          console.error(`Error processing employee ${employee.full_name}:`, error);
        }
      }

      // After regeneration, move back to department review so departments can review again
      await query(
        'UPDATE payroll_periods SET status = $1, updated_at = NOW() WHERE id = $2',
        ['department_review', periodId]
      );

      // Create payroll history record
      await this.createPayrollHistoryRecord(periodId, 'generated', createdBy, 'Payroll generated successfully');

      return {
        success: true,
        data: {
          id: periodId,
          period_name: period.period_name,
          start_date: period.start_date,
          end_date: period.end_date,
          total_working_days: period.total_working_days,
          total_working_hours: period.total_working_hours,
        status: 'department_review',
          generated_at: new Date(),
          completed_at: undefined,
          created_by: createdBy,
          created_at: period.created_at,
          updated_at: new Date()
        },
        message: `Payroll regenerated successfully for ${payrollRecords.length} employees`,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in regeneratePayrollForPeriod:', error);
      return {
        success: false,
        message: 'Failed to regenerate payroll',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Create deduction payment record and update remaining balance
   */
  private async createDeductionPayment(
    employeeDeductionId: string,
    payrollPeriodId: string,
    paymentAmount: number,
    paymentDate: string
  ): Promise<void> {
    try {
      // Get current remaining balance
      const currentBalanceResult = await query(
        'SELECT remaining_balance FROM employee_deductions WHERE id = $1',
        [employeeDeductionId]
      );

      if (currentBalanceResult.rows.length === 0) {
        console.error(`Employee deduction not found: ${employeeDeductionId}`);
        return;
      }

      const currentBalance = Number(currentBalanceResult.rows[0].remaining_balance);
      
      // Only deduct if there's a remaining balance
      if (currentBalance <= 0) {
        console.log(`Skipping deduction payment - no remaining balance for employee deduction: ${employeeDeductionId}`);
        return;
      }

      // Calculate actual payment amount (minimum of requested amount and remaining balance)
      const actualPaymentAmount = Math.min(paymentAmount, currentBalance);
      const newBalance = currentBalance - actualPaymentAmount;

      // Create deduction payment record
      await query(
        `INSERT INTO deduction_payments (
          employee_deduction_id, payroll_period_id, payment_amount, payment_date, remaining_balance_after
        ) VALUES ($1, $2, $3, $4, $5)`,
        [employeeDeductionId, payrollPeriodId, actualPaymentAmount, paymentDate, newBalance]
      );

      // Update remaining balance in employee_deductions
      await query(
        'UPDATE employee_deductions SET remaining_balance = $1, last_payment_date = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3',
        [newBalance, paymentDate, employeeDeductionId]
      );

      console.log(`Created deduction payment: ${paymentAmount}, New balance: ${newBalance}`);

    } catch (error) {
      console.error('Error creating deduction payment:', error);
    }
  }

  /**
   * Calculate actual deduction amounts based on remaining balances
   */
  private async calculateActualDeductions(userId: string, deductions: any[]): Promise<{ totalDeductions: number; deductions: any[] }> {
    try {
      const actualDeductions = [];
      let totalDeductions = 0;

      for (const deduction of deductions) {
        // Get current remaining balance for this deduction
        const balanceResult = await query(
          'SELECT remaining_balance FROM employee_deductions WHERE id = $1',
          [deduction.employee_deduction_id]
        );

        if (balanceResult.rows.length === 0) {
          console.log(`Employee deduction not found: ${deduction.employee_deduction_id}`);
          continue;
        }

        const remainingBalance = Number(balanceResult.rows[0].remaining_balance);
        const monthlyDeduction = Number(deduction.deduction_amount);
        
        // Calculate actual deduction amount (minimum of monthly deduction and remaining balance)
        const actualAmount = remainingBalance > 0 ? Math.min(monthlyDeduction, remainingBalance) : 0;
        
        actualDeductions.push({
          ...deduction,
          actual_amount: actualAmount,
          remaining_balance: remainingBalance
        });

        totalDeductions += actualAmount;
      }

      return {
        totalDeductions,
        deductions: actualDeductions
      };

    } catch (error) {
      console.error('Error calculating actual deductions:', error);
      return {
        totalDeductions: 0,
        deductions: []
      };
    }
  }

  /**
   * Create payroll history record for audit trail
   */
  private async createPayrollHistoryRecord(
    payrollPeriodId: string,
    action: string,
    performedBy: string,
    notes?: string
  ): Promise<void> {
    try {
      await query(
        `INSERT INTO payroll_history (
          payroll_period_id, action, performed_by, notes
        ) VALUES ($1, $2, $3, $4)`,
        [payrollPeriodId, action, performedBy, notes || '']
      );
    } catch (error) {
      console.error('Error creating payroll history record:', error);
    }
  }
}

// Export singleton instance
export const payrollGenerationService = new PayrollGenerationService();
