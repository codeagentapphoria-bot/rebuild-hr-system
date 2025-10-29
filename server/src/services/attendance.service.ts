/**
 * Attendance Service
 * 
 * This service handles attendance management operations for the HR Management System,
 * including attendance recording, calculation logic, overtime requests, and time corrections.
 */

import { query } from '../config/database/connection';
import { 
  AttendanceRecord, 
  AttendanceClockInRequest, 
  AttendanceClockOutRequest,
  AttendanceResponse,
  AttendancesResponse,
  AttendanceCalculationResult
} from '../types/attendance';
import { CustomError } from '../utils/errors';
import { 
  timeToDecimal, 
  decimalToTime, 
  calculateGracePeriodDeduction,
  calculateSessionHours,
  calculateDailyAttendance,
  validateAttendanceData,
  DailyAttendanceData
} from '../utils/attendance-calculator';

export class AttendanceService {
  /**
   * Helper function to convert Date to local date string (YYYY-MM-DD)
   */
  private getLocalDateString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * Helper function to convert Date to local time string (HH:MM:SS)
   */
  private getLocalTimeString(date: Date): string {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  }

  /**
   * Clock in for a specific session
   */
  async clockIn(data: AttendanceClockInRequest): Promise<AttendanceResponse> {
    try {
      const { 
        user_id, 
        session, 
        timestamp, 
        qrCodeHash, 
        morning_login_captured_image,
        morning_logout_captured_image,
        afternoon_login_captured_image,
        afternoon_logout_captured_image
      } = data;

      // Validate input
      if (!user_id || !session || !timestamp) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      // Use local time (not UTC)
      const date = this.getLocalDateString(timestamp);
      const time = this.getLocalTimeString(timestamp);
      
      console.log('ClockIn - Session:', session, 'Date:', date, 'Time:', time, 'Full timestamp:', timestamp);

      // Check if attendance record exists for this date
      const existingRecord = await query(
        'SELECT * FROM attendance_records WHERE user_id = $1 AND date = $2',
        [user_id, date]
      );

      let attendanceRecord: AttendanceRecord;

      if (existingRecord.rows.length === 0) {
        // Create new attendance record
        const result = await query(
          `INSERT INTO attendance_records (
            user_id, date, ${session}_login_time, status,
            morning_hours_worked, morning_late_deduction_hours,
            afternoon_hours_worked, afternoon_late_deduction_hours,
            total_hours_worked, total_late_deduction_hours,
            leave_request_id, leave_type_name, notes,
            morning_login_captured_image, morning_logout_captured_image,
            afternoon_login_captured_image, afternoon_logout_captured_image
          ) VALUES ($1, $2, $3, 'present', $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
          RETURNING *`,
          [
            user_id, 
            date, 
            time,
            0, // morning_hours_worked (will be calculated later)
            0, // morning_late_deduction_hours (will be calculated later)
            0, // afternoon_hours_worked (will be calculated later)
            0, // afternoon_late_deduction_hours (will be calculated later)
            0, // total_hours_worked (will be calculated later)
            0, // total_late_deduction_hours (will be calculated later)
            null, // leave_request_id
            null, // leave_type_name
            null, // notes
            morning_login_captured_image || null,
            morning_logout_captured_image || null,
            afternoon_login_captured_image || null,
            afternoon_logout_captured_image || null
          ]
        );
        attendanceRecord = result.rows[0];
      } else {
        // Update existing record - only update image if provided (don't overwrite existing)
        const setClauses = [`${session}_login_time = $1`];
        const params: any[] = [time];
        let paramIndex = 2;
        
        // Only update the specific image field if a value is provided
        if (morning_login_captured_image !== undefined) {
          setClauses.push(`morning_login_captured_image = $${paramIndex}`);
          params.push(morning_login_captured_image);
          paramIndex++;
        }
        if (morning_logout_captured_image !== undefined) {
          setClauses.push(`morning_logout_captured_image = $${paramIndex}`);
          params.push(morning_logout_captured_image);
          paramIndex++;
        }
        if (afternoon_login_captured_image !== undefined) {
          setClauses.push(`afternoon_login_captured_image = $${paramIndex}`);
          params.push(afternoon_login_captured_image);
          paramIndex++;
        }
        if (afternoon_logout_captured_image !== undefined) {
          setClauses.push(`afternoon_logout_captured_image = $${paramIndex}`);
          params.push(afternoon_logout_captured_image);
          paramIndex++;
        }
        
        params.push(user_id, date);
        
        const result = await query(
          `UPDATE attendance_records 
           SET ${setClauses.join(', ')}, updated_at = CURRENT_TIMESTAMP
           WHERE user_id = $${paramIndex} AND date = $${paramIndex + 1}
           RETURNING *`,
          params
        );
        attendanceRecord = result.rows[0];
      }

      // Calculate and update attendance hours
      await this.calculateAndUpdateAttendanceHours(user_id, date);

      return {
        success: true,
        data: {
          session,
          loginTime: timestamp.toISOString(),
          hoursWorked: 0
        },
        message: `${session} clock-in recorded successfully`,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in clockIn:', error);
      return {
        success: false,
        message: 'Failed to record clock-in',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Clock out for a specific session
   */
  async clockOut(data: AttendanceClockOutRequest): Promise<AttendanceResponse> {
    try {
      const { 
        user_id, 
        session, 
        timestamp, 
        morning_login_captured_image,
        morning_logout_captured_image,
        afternoon_login_captured_image,
        afternoon_logout_captured_image
      } = data;

      // Validate input
      if (!user_id || !session || !timestamp) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      // Use local time (not UTC)
      const date = this.getLocalDateString(timestamp);
      const time = this.getLocalTimeString(timestamp);
      
      console.log('ClockOut - Session:', session, 'Date:', date, 'Time:', time, 'Full timestamp:', timestamp);

      // Check if attendance record exists for this date
      const existingRecord = await query(
        'SELECT * FROM attendance_records WHERE user_id = $1 AND date = $2',
        [user_id, date]
      );

      if (existingRecord.rows.length === 0) {
        return {
          success: false,
          message: 'No attendance record found for this date',
          timestamp: new Date().toISOString()
        };
      }

      // Update the logout time - only update image if provided (don't overwrite existing)
      const setClauses = [`${session}_logout_time = $1`];
      const params: any[] = [time];
      let paramIndex = 2;
      
      // Only update the specific image field if a value is provided
      if (morning_login_captured_image !== undefined) {
        setClauses.push(`morning_login_captured_image = $${paramIndex}`);
        params.push(morning_login_captured_image);
        paramIndex++;
      }
      if (morning_logout_captured_image !== undefined) {
        setClauses.push(`morning_logout_captured_image = $${paramIndex}`);
        params.push(morning_logout_captured_image);
        paramIndex++;
      }
      if (afternoon_login_captured_image !== undefined) {
        setClauses.push(`afternoon_login_captured_image = $${paramIndex}`);
        params.push(afternoon_login_captured_image);
        paramIndex++;
      }
      if (afternoon_logout_captured_image !== undefined) {
        setClauses.push(`afternoon_logout_captured_image = $${paramIndex}`);
        params.push(afternoon_logout_captured_image);
        paramIndex++;
      }
      
      params.push(user_id, date);
      
      const result = await query(
        `UPDATE attendance_records 
         SET ${setClauses.join(', ')}, updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $${paramIndex} AND date = $${paramIndex + 1}
         RETURNING *`,
        params
      );

      let attendanceRecord = result.rows[0];

      // Recalculate attendance after logout
      const recalculatedRecord = await this.recalculateAttendance(user_id, date);
      if (recalculatedRecord.success) {
        attendanceRecord = recalculatedRecord.data!;
      }

      return {
        success: true,
        data: {
          session,
          logoutTime: timestamp.toISOString(),
          hoursWorked: 4
        },
        message: `${session} clock-out recorded successfully`,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in clockOut:', error);
      return {
        success: false,
        message: 'Failed to record clock-out',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Recalculate attendance for a specific date
   */
  async recalculateAttendance(user_id: string, date: string): Promise<AttendanceResponse> {
    try {
      // Get current attendance record
      const result = await query(
        'SELECT * FROM attendance_records WHERE user_id = $1 AND date = $2',
        [user_id, date]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Attendance record not found',
          timestamp: new Date().toISOString()
        };
      }

      const attendanceRecord = result.rows[0];

      // Prepare data for calculation
      const attendanceData = {
        morning: {
          loginTime: attendanceRecord.morning_login_time ? timeToDecimal(attendanceRecord.morning_login_time) : undefined,
          logoutTime: attendanceRecord.morning_logout_time ? timeToDecimal(attendanceRecord.morning_logout_time) : undefined
        },
        afternoon: {
          loginTime: attendanceRecord.afternoon_login_time ? timeToDecimal(attendanceRecord.afternoon_login_time) : undefined,
          logoutTime: attendanceRecord.afternoon_logout_time ? timeToDecimal(attendanceRecord.afternoon_logout_time) : undefined
        }
      };

      // Validate attendance data
      const validation = validateAttendanceData(attendanceData);
      if (!validation.isValid) {
        return {
          success: false,
          message: `Invalid attendance data: ${validation.errors.join(', ')}`,
          timestamp: new Date().toISOString()
        };
      }

      // Calculate attendance
      const calculation = calculateDailyAttendance(attendanceData);

      // Update the record with calculated values
      const updateResult = await query(
        `UPDATE attendance_records 
         SET 
           morning_hours_worked = $1,
           morning_late_deduction_hours = $2,
           afternoon_hours_worked = $3,
           afternoon_late_deduction_hours = $4,
           total_hours_worked = $5,
           total_late_deduction_hours = $6,
           status = $7,
           updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $8 AND date = $9
         RETURNING *`,
        [
          calculation.morningHoursWorked,
          calculation.morningLateDeductionHours,
          calculation.afternoonHoursWorked,
          calculation.afternoonLateDeductionHours,
          calculation.totalHoursWorked,
          calculation.totalLateDeductionHours,
          calculation.status,
          user_id,
          date
        ]
      );

      return {
        success: true,
        data: updateResult.rows[0],
        message: 'Attendance recalculated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in recalculateAttendance:', error);
      return {
        success: false,
        message: 'Failed to recalculate attendance',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get attendance record for a specific user and date
   */
  async getAttendanceRecord(user_id: string, date: string): Promise<AttendanceResponse> {
    try {
      const result = await query(
        'SELECT * FROM attendance_records WHERE user_id = $1 AND date = $2',
        [user_id, date]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Attendance record not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Attendance record retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAttendanceRecord:', error);
      return {
        success: false,
        message: 'Failed to retrieve attendance record',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get attendance records for a specific user within a date range
   */
  async getAttendanceRecords(user_id: string, start_date: string, end_date: string, department_id?: string): Promise<AttendancesResponse> {
    try {
      let queryText = '';
      let params: any[] = [];

      if (department_id) {
        // If department_id is provided, get records for all users in that department
        queryText = `
          SELECT ar.*, u.full_name, u.employee_id, d.name as department_name
          FROM attendance_records ar
          JOIN users u ON ar.user_id = u.id
          LEFT JOIN departments d ON u.department_id = d.id
          WHERE u.department_id = $1 AND ar.date BETWEEN $2 AND $3 
          ORDER BY ar.date DESC, u.full_name ASC
        `;
        params = [department_id, start_date, end_date];
      } else {
        // If no department_id, get records for the specific user
        queryText = `
          SELECT ar.*, u.full_name, u.employee_id, d.name as department_name
          FROM attendance_records ar
          JOIN users u ON ar.user_id = u.id
          LEFT JOIN departments d ON u.department_id = d.id
          WHERE ar.user_id = $1 AND ar.date BETWEEN $2 AND $3 
          ORDER BY ar.date DESC
        `;
        params = [user_id, start_date, end_date];
      }

      const result = await query(queryText, params);

      return {
        success: true,
        data: result.rows,
        message: 'Attendance records retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAttendanceRecords:', error);
      return {
        success: false,
        message: 'Failed to retrieve attendance records',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get attendance records for all users within a date range
   */
  async getAllAttendanceRecords(start_date: string, end_date: string): Promise<AttendancesResponse> {
    try {
      const result = await query(
        `SELECT ar.*, u.full_name, u.employee_id, d.name as department_name
         FROM attendance_records ar
         JOIN users u ON ar.user_id = u.id
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE ar.date BETWEEN $1 AND $2 
         ORDER BY ar.date DESC, u.full_name ASC`,
        [start_date, end_date]
      );

      console.log('getAllAttendanceRecords - Sample record:', result.rows[0]);

      return {
        success: true,
        data: result.rows,
        message: 'All attendance records retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAllAttendanceRecords:', error);
      return {
        success: false,
        message: 'Failed to retrieve attendance records',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get attendance summary for a specific user
   */
  async getAttendanceSummary(user_id: string, start_date: string, end_date: string): Promise<AttendancesResponse> {
    try {

      const result = await query(
        `SELECT 
           COUNT(*) as total_days,
           SUM(total_hours_worked) as total_hours,
           SUM(total_late_deduction_hours) as total_late_deduction,
           COUNT(CASE WHEN status = 'present' THEN 1 END) as present_days,
           COUNT(CASE WHEN status = 'late' THEN 1 END) as late_days,
           COUNT(CASE WHEN status = 'absent' THEN 1 END) as absent_days,
           COUNT(CASE WHEN status = 'half_day' THEN 1 END) as half_days,
           COUNT(CASE WHEN status = 'on_leave' THEN 1 END) as leave_days
         FROM attendance_records 
         WHERE user_id = $1 AND date BETWEEN $2 AND $3`,
        [user_id, start_date, end_date]
      );

      return {
        success: true,
        data: result.rows,
        message: 'Attendance summary retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAttendanceSummary:', error);
      return {
        success: false,
        message: 'Failed to retrieve attendance summary',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Create overtime request
   */
  async createOvertimeRequest(data: any): Promise<AttendanceResponse> {
    try {
      const { user_id, date, startTime, endTime, reason, hours } = data;

      // Validate input
      if (!user_id || !date || !startTime || !endTime || !reason || !hours) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      // Create overtime request
      const result = await query(
        `INSERT INTO overtime_requests (
          user_id, date, start_time, end_time, reason, requested_hours, status
        ) VALUES ($1, $2, $3, $4, $5, $6, 'pending')
        RETURNING *`,
        [user_id, date, startTime, endTime, reason, hours]
      );

      return {
        success: true,
        data: {
          id: result.rows[0].id,
          hours: result.rows[0].requested_hours,
          reason: result.rows[0].reason,
          status: result.rows[0].status
        },
        message: 'Overtime request created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in createOvertimeRequest:', error);
      return {
        success: false,
        message: 'Failed to create overtime request',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Calculate and update attendance hours for a specific user and date
   */
  private async calculateAndUpdateAttendanceHours(user_id: string, date: string): Promise<void> {
    try {
      // Get the current attendance record
      const result = await query(
        'SELECT * FROM attendance_records WHERE user_id = $1 AND date = $2',
        [user_id, date]
      );

      if (result.rows.length === 0) {
        return; // No attendance record found
      }

      const attendanceRecord = result.rows[0];

      // Prepare attendance data for calculation
      const attendanceData: DailyAttendanceData = {
        morning: {
          loginTime: attendanceRecord.morning_login_time ? timeToDecimal(attendanceRecord.morning_login_time) : undefined,
          logoutTime: attendanceRecord.morning_logout_time ? timeToDecimal(attendanceRecord.morning_logout_time) : undefined
        },
        afternoon: {
          loginTime: attendanceRecord.afternoon_login_time ? timeToDecimal(attendanceRecord.afternoon_login_time) : undefined,
          logoutTime: attendanceRecord.afternoon_logout_time ? timeToDecimal(attendanceRecord.afternoon_logout_time) : undefined
        }
      };

      // Calculate attendance hours
      const calculation = calculateDailyAttendance(attendanceData);

      // Update the attendance record with calculated values
      await query(
        `UPDATE attendance_records 
         SET 
           morning_hours_worked = $1,
           morning_late_deduction_hours = $2,
           afternoon_hours_worked = $3,
           afternoon_late_deduction_hours = $4,
           total_hours_worked = $5,
           total_late_deduction_hours = $6,
           status = $7,
           updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $8 AND date = $9`,
        [
          calculation.morningHoursWorked,
          calculation.morningLateDeductionHours,
          calculation.afternoonHoursWorked,
          calculation.afternoonLateDeductionHours,
          calculation.totalHoursWorked,
          calculation.totalLateDeductionHours,
          calculation.status,
          user_id,
          date
        ]
      );

    } catch (error) {
      console.error('Error calculating attendance hours:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const attendanceService = new AttendanceService();
