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

      const result = await attendanceService.getAttendanceRecords(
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
}

// Export singleton instance
export const attendanceController = new AttendanceController();
