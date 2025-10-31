/**
 * Attendance Controller
 * 
 * This controller handles HTTP requests for attendance management,
 * including clock-in/out, attendance records, and attendance calculations.
 */

import { Request, Response, NextFunction } from 'express';
import { attendanceService } from '../services/attendance.service';
import { AuthMiddlewareRequest } from '../types/auth';
import { CustomError } from '../utils/errors';
import { 
  AttendanceClockInRequest, 
  AttendanceClockOutRequest 
} from '../types/attendance';

export class AttendanceController {
  /**
   * Clock in for a specific session
   */
  async clockIn(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { session, timestamp, qrCodeHash } = req.body;

      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      // Validate input
      if (!session || !timestamp) {
        throw new CustomError('Missing required fields: session, timestamp', 400);
      }

      if (!['morning', 'afternoon'].includes(session)) {
        throw new CustomError('Session must be either morning or afternoon', 400);
      }

      // Validate timestamp format
      const timestampDate = new Date(timestamp);
      if (isNaN(timestampDate.getTime())) {
        throw new CustomError('Invalid timestamp format', 400);
      }

      const clockInData: AttendanceClockInRequest = {
        user_id: req.user.userId,
        session,
        timestamp: timestampDate,
        qrCodeHash
      };

      const result = await attendanceService.clockIn(clockInData);

      if (!result.success) {
        throw new CustomError(result.message, 400);
      }

      res.status(201).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Clock out for a specific session
   */
  async clockOut(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { session, timestamp } = req.body;

      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      // Validate input
      if (!session || !timestamp) {
        throw new CustomError('Missing required fields: session, timestamp', 400);
      }

      if (!['morning', 'afternoon'].includes(session)) {
        throw new CustomError('Session must be either morning or afternoon', 400);
      }

      // Validate timestamp format
      const timestampDate = new Date(timestamp);
      if (isNaN(timestampDate.getTime())) {
        throw new CustomError('Invalid timestamp format', 400);
      }

      const clockOutData: AttendanceClockOutRequest = {
        user_id: req.user.userId,
        session,
        timestamp: timestampDate
      };

      const result = await attendanceService.clockOut(clockOutData);

      if (!result.success) {
        throw new CustomError(result.message, 400);
      }

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get attendance record for a specific date
   */
  async getAttendanceRecord(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { date } = req.params;

      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      // Validate date format
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(date)) {
        throw new CustomError('Date must be in YYYY-MM-DD format', 400);
      }

      const result = await attendanceService.getAttendanceRecord(req.user.userId, date);

      if (!result.success) {
        throw new CustomError(result.message, 404);
      }

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get attendance records for a date range
   */
  async getAttendanceRecords(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { startDate, endDate, date, department_id } = req.query;

      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      // Handle single date parameter (from frontend)
      if (date) {
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(date as string)) {
          throw new CustomError('Date must be in YYYY-MM-DD format', 400);
        }

        let result;
        
        // If user is HR, get all records
        if (req.user.role === 'hr') {
          result = await attendanceService.getAllAttendanceRecords(
            date as string,
            date as string
          );
        } else {
          // For other roles, get records for specific user
          result = await attendanceService.getAttendanceRecords(
            req.user.userId,
            date as string,
            date as string,
            department_id as string
          );
        }

        if (!result.success) {
          throw new CustomError(result.message, 500);
        }

        res.status(200).json({
          success: true,
          message: result.message,
          data: result.data,
          timestamp: result.timestamp,
        });
        return;
      }

      // Validate date format for date range
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (startDate && !dateRegex.test(startDate as string)) {
        throw new CustomError('Start date must be in YYYY-MM-DD format', 400);
      }
      if (endDate && !dateRegex.test(endDate as string)) {
        throw new CustomError('End date must be in YYYY-MM-DD format', 400);
      }

      // Default to current month if no dates provided
      const defaultStartDate = startDate as string || new Date().toISOString().slice(0, 7) + '-01';
      const defaultEndDate = endDate as string || new Date().toISOString().slice(0, 7) + '-31';

      let result;
      
      // If user is HR, get all records
      if (req.user.role === 'hr') {
        result = await attendanceService.getAllAttendanceRecords(
          defaultStartDate,
          defaultEndDate
        );
      } else {
        // For other roles, get records for specific user
        result = await attendanceService.getAttendanceRecords(
          req.user.userId,
          defaultStartDate,
          defaultEndDate,
          department_id as string
        );
      }

      if (!result.success) {
        throw new CustomError(result.message, 500);
      }

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get attendance summary for a specific month
   */
  async getAttendanceSummary(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { startDate, endDate } = req.query;

      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      // Validate date format
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (startDate && !dateRegex.test(startDate as string)) {
        throw new CustomError('Start date must be in YYYY-MM-DD format', 400);
      }
      if (endDate && !dateRegex.test(endDate as string)) {
        throw new CustomError('End date must be in YYYY-MM-DD format', 400);
      }

      // Default to current month if no dates provided
      const defaultStartDate = startDate as string || new Date().toISOString().slice(0, 7) + '-01';
      const defaultEndDate = endDate as string || new Date().toISOString().slice(0, 7) + '-31';

      const result = await attendanceService.getAttendanceSummary(
        req.user.userId,
        defaultStartDate,
        defaultEndDate
      );

      if (!result.success) {
        throw new CustomError(result.message, 500);
      }

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all attendance records (HR and Department Head only)
   */
  async getAllAttendanceRecords(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || (req.user.role !== 'hr' && req.user.role !== 'department_head')) {
        throw new CustomError('Forbidden: Only HR and Department Heads can view all attendance records', 403);
      }

      const { start_date, end_date } = req.query;

      // Validate date format
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (start_date && !dateRegex.test(start_date as string)) {
        throw new CustomError('Start date must be in YYYY-MM-DD format', 400);
      }
      if (end_date && !dateRegex.test(end_date as string)) {
        throw new CustomError('End date must be in YYYY-MM-DD format', 400);
      }

      // Default to current month if no dates provided
      const defaultStartDate = start_date as string || new Date().toISOString().slice(0, 7) + '-01';
      const defaultEndDate = end_date as string || new Date().toISOString().slice(0, 7) + '-31';

      const result = await attendanceService.getAllAttendanceRecords(
        defaultStartDate,
        defaultEndDate
      );

      if (!result.success) {
        throw new CustomError(result.message, 500);
      }

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create overtime request
   */
  async createOvertimeRequest(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { date, startTime, endTime, reason, hours } = req.body;

      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      // Validate input
      if (!date || !startTime || !endTime || !reason || !hours) {
        throw new CustomError('Missing required fields: date, startTime, endTime, reason, hours', 400);
      }

      // Validate date format
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(date)) {
        throw new CustomError('Date must be in YYYY-MM-DD format', 400);
      }

      // Validate time format
      const timeRegex = /^\d{2}:\d{2}$/;
      if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
        throw new CustomError('Time must be in HH:MM format', 400);
      }

      // Validate hours
      const hoursNum = parseFloat(hours);
      if (isNaN(hoursNum) || hoursNum <= 0) {
        throw new CustomError('Hours must be a positive number', 400);
      }

      const overtimeData = {
        user_id: req.user.userId,
        date,
        startTime,
        endTime,
        reason,
        hours: hoursNum
      };

      const result = await attendanceService.createOvertimeRequest(overtimeData);

      if (!result.success) {
        throw new CustomError(result.message, 400);
      }

      res.status(201).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Recalculate attendance for a specific date
   */
  async recalculateAttendance(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { date } = req.params;

      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      // Validate date format
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(date)) {
        throw new CustomError('Date must be in YYYY-MM-DD format', 400);
      }

      const result = await attendanceService.recalculateAttendance(req.user.userId, date);

      if (!result.success) {
        throw new CustomError(result.message, 400);
      }

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Kiosk attendance recording (public, no authentication required)
   * Accepts employee ID or QR code hash to identify employee
   */
  async kioskAttendance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { employee_id, qr_code_hash, photo, kiosk_location } = req.body;

      // Validate input
      if (!employee_id && !qr_code_hash) {
        throw new CustomError('Either employee_id or qr_code_hash is required', 400);
      }

      // Import query function
      const { query } = await import('../config/database/connection');

      // Find employee by employee_id or QR code
      let employee;
      if (employee_id) {
        const result = await query(
          'SELECT id, employee_id, full_name FROM users WHERE employee_id = $1 AND role = $2',
          [employee_id, 'employee']
        );
        if (result.rows.length === 0) {
          throw new CustomError('Employee not found with provided ID', 404);
        }
        employee = result.rows[0];
      } else if (qr_code_hash) {
        // Query ID cards table for QR code match
        const result = await query(
          'SELECT u.id, u.employee_id, u.full_name FROM users u JOIN id_cards ic ON u.id = ic.employee_id WHERE ic.qr_code_data = $1',
          [qr_code_hash]
        );
        if (result.rows.length === 0) {
          throw new CustomError('Employee not found with provided QR code', 404);
        }
        employee = result.rows[0];
      }

      // Use the current server time for recording attendance
      const now = new Date();
      
      // Determine session based on the actual clock-in time
      // Morning: 7:00 AM - 12:59 PM (early login allowed from 7 AM)
      // Afternoon: 1:00 PM - 5:00 PM
      const hours = now.getHours();
      const session: 'morning' | 'afternoon' = (hours >= 7 && hours < 13) ? 'morning' : 'afternoon';

      // Check if this is clock-in or clock-out
      const today = now.toISOString().split('T')[0];
      const attendanceCheck = await query(
        'SELECT * FROM attendance_records WHERE user_id = $1 AND date = $2',
        [employee.id, today]
      );

      let attendanceAction;
      if (attendanceCheck.rows.length === 0) {
        // No attendance record exists, this is a clock-in
        attendanceAction = 'clock_in';
      } else {
        const record = attendanceCheck.rows[0];
        // Check which session needs to be clocked in/out based on current session
        if (session === 'morning') {
          attendanceAction = record.morning_login_time ? 'clock_out' : 'clock_in';
        } else {
          attendanceAction = record.afternoon_login_time ? 'clock_out' : 'clock_in';
        }
      }

      // Save photo if provided
      let photoPath: string | undefined = undefined;
      if (photo) {
        // Save photo to disk
        const fs = require('fs').promises;
        const path = require('path');
        
        // Use absolute path from process.cwd() (server root directory)
        const uploadsDir = path.join(process.cwd(), 'uploads', 'kiosk-photos');
        await fs.mkdir(uploadsDir, { recursive: true });
        
        const filename = `${employee.employee_id}_${Date.now()}.jpg`;
        const fullPath = path.join(uploadsDir, filename);
        const base64Data = photo.replace(/^data:image\/jpeg;base64,/, '');
        await fs.writeFile(fullPath, base64Data, 'base64');
        
        console.log('Photo saved to:', fullPath);
        
        // Store relative URL path for frontend access
        photoPath = `/uploads/kiosk-photos/${filename}`;
      }

      // Call attendance service to record attendance
      const clockData = {
        user_id: employee.id,
        session,
        timestamp: now,
        qrCodeHash: qr_code_hash || undefined,
        morning_login_captured_image: session === 'morning' && attendanceAction === 'clock_in' ? photoPath : undefined,
        morning_logout_captured_image: session === 'morning' && attendanceAction === 'clock_out' ? photoPath : undefined,
        afternoon_login_captured_image: session === 'afternoon' && attendanceAction === 'clock_in' ? photoPath : undefined,
        afternoon_logout_captured_image: session === 'afternoon' && attendanceAction === 'clock_out' ? photoPath : undefined
      };

      let result;
      if (attendanceAction === 'clock_in') {
        result = await attendanceService.clockIn(clockData);
      } else {
        result = await attendanceService.clockOut(clockData);
      }

      if (!result.success) {
        throw new CustomError(result.message, 400);
      }

      res.status(200).json({
        success: true,
        message: `${attendanceAction === 'clock_in' ? 'Clocked in' : 'Clocked out'} successfully`,
        data: {
          ...result.data,
          employee_name: employee.full_name,
          employee_id: employee.employee_id,
          action: attendanceAction,
          session,
          photo_path: photoPath
        },
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      next(error);
    }
  }
}

// Export singleton instance
export const attendanceController = new AttendanceController();
