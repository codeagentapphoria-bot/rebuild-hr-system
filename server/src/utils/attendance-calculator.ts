/**
 * Attendance Calculation Logic
 * 
 * This module implements the attendance calculation logic based on the documentation
 * for the HR Management System. It handles grace periods, late deductions, and
 * session-based attendance calculations.
 */

import { config } from '../config/environment';

/**
 * Working hours configuration based on documentation
 */
export const WORKING_HOURS = {
  MORNING_START: 8.0,    // 8:00 AM
  MORNING_END: 12.0,     // 12:00 PM
  AFTERNOON_START: 13.0, // 1:00 PM
  AFTERNOON_END: 17.0,   // 5:00 PM
  GRACE_PERIOD_MINUTES: 15,
  MAX_SESSION_HOURS: 4
};

/**
 * Attendance calculation result interface
 */
export interface AttendanceCalculationResult {
  morningHoursWorked: number;
  morningLateDeductionHours: number;
  afternoonHoursWorked: number;
  afternoonLateDeductionHours: number;
  totalHoursWorked: number;
  totalLateDeductionHours: number;
  status: 'present' | 'late' | 'absent' | 'half_day';
}

/**
 * Session attendance data interface
 */
export interface SessionAttendance {
  loginTime?: number;
  logoutTime?: number;
}

/**
 * Daily attendance data interface
 */
export interface DailyAttendanceData {
  morning: SessionAttendance;
  afternoon: SessionAttendance;
}

/**
 * Convert time string to decimal hours
 * @param timeString Time in format "HH:MM" or "HH:MM:SS"
 * @returns Decimal hours
 */
export function timeToDecimal(timeString: string): number {
  const [hours, minutes] = timeString.split(':').map(Number);
  return (hours || 0) + ((minutes || 0) / 60);
}

/**
 * Convert decimal hours to time string
 * @param decimalHours Decimal hours
 * @returns Time string in format "HH:MM"
 */
export function decimalToTime(decimalHours: number): string {
  const hours = Math.floor(decimalHours);
  const minutes = Math.round((decimalHours - hours) * 60);
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

/**
 * Calculate grace period deduction for a session
 * @param loginTime Login time in decimal hours
 * @param sessionStart Session start time in decimal hours
 * @returns Late deduction hours
 */
export function calculateGracePeriodDeduction(loginTime: number, sessionStart: number): number {
  const gracePeriodMinutes = WORKING_HOURS.GRACE_PERIOD_MINUTES;
  const gracePeriodHours = gracePeriodMinutes / 60;
  
  // Calculate how many grace periods exceeded
  const timeAfterStart = loginTime - sessionStart;
  
  if (timeAfterStart <= gracePeriodHours) {
    return 0; // No deduction
  }
  
  // Calculate deduction: 1 hour for every 15-minute grace period exceeded
  // Applied per hour, not per session
  const deductionHours = Math.ceil(timeAfterStart);
  return Math.min(deductionHours, WORKING_HOURS.MAX_SESSION_HOURS);
}

/**
 * Calculate session hours worked
 * @param loginTime Login time in decimal hours
 * @param logoutTime Logout time in decimal hours
 * @param sessionStart Session start time in decimal hours
 * @param sessionEnd Session end time in decimal hours
 * @returns Object with hours worked and late deduction
 */
export function calculateSessionHours(
  loginTime: number,
  logoutTime: number,
  sessionStart: number,
  sessionEnd: number
): { hoursWorked: number; lateDeduction: number } {
  
  // Calculate late deduction
  const lateDeduction = calculateGracePeriodDeduction(loginTime, sessionStart);
  
  // Effective start time (after grace period deduction)
  const effectiveStartTime = sessionStart + lateDeduction;
  
  // Calculate actual hours worked
  const actualStartTime = Math.max(effectiveStartTime, loginTime);
  const actualEndTime = Math.min(sessionEnd, logoutTime);
  
  const hoursWorked = Math.max(0, actualEndTime - actualStartTime);
  
  return {
    hoursWorked: Math.min(hoursWorked, WORKING_HOURS.MAX_SESSION_HOURS - lateDeduction),
    lateDeduction
  };
}

/**
 * Calculate daily attendance
 * @param attendanceData Daily attendance data
 * @returns Complete attendance calculation result
 */
export function calculateDailyAttendance(attendanceData: DailyAttendanceData): AttendanceCalculationResult {
  let morningHoursWorked = 0;
  let morningLateDeductionHours = 0;
  let afternoonHoursWorked = 0;
  let afternoonLateDeductionHours = 0;
  
  // Calculate morning session
  if (attendanceData.morning.loginTime && attendanceData.morning.logoutTime) {
    const morningResult = calculateSessionHours(
      attendanceData.morning.loginTime,
      attendanceData.morning.logoutTime,
      WORKING_HOURS.MORNING_START,
      WORKING_HOURS.MORNING_END
    );
    morningHoursWorked = morningResult.hoursWorked;
    morningLateDeductionHours = morningResult.lateDeduction;
  }
  
  // Calculate afternoon session
  if (attendanceData.afternoon.loginTime && attendanceData.afternoon.logoutTime) {
    const afternoonResult = calculateSessionHours(
      attendanceData.afternoon.loginTime,
      attendanceData.afternoon.logoutTime,
      WORKING_HOURS.AFTERNOON_START,
      WORKING_HOURS.AFTERNOON_END
    );
    afternoonHoursWorked = afternoonResult.hoursWorked;
    afternoonLateDeductionHours = afternoonResult.lateDeduction;
  }
  
  // Calculate totals
  const totalHoursWorked = morningHoursWorked + afternoonHoursWorked;
  const totalLateDeductionHours = morningLateDeductionHours + afternoonLateDeductionHours;
  
  // Determine status
  let status: 'present' | 'late' | 'absent' | 'half_day';
  
  if (totalHoursWorked === 0) {
    status = 'absent';
  } else if (totalHoursWorked === 8 && totalLateDeductionHours === 0) {
    status = 'present';
  } else if (totalLateDeductionHours > 0) {
    status = 'late'; // Any late deduction makes it late
  } else if (totalHoursWorked === 4) {
    status = 'half_day';
  } else {
    status = 'late'; // Default for other cases
  }
  
  return {
    morningHoursWorked,
    morningLateDeductionHours,
    afternoonHoursWorked,
    afternoonLateDeductionHours,
    totalHoursWorked,
    totalLateDeductionHours,
    status
  };
}

/**
 * Validate attendance data
 * @param attendanceData Daily attendance data
 * @returns Validation result with errors
 */
export function validateAttendanceData(attendanceData: DailyAttendanceData): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  // Validate morning session
  if (attendanceData.morning.loginTime && attendanceData.morning.logoutTime) {
    if (attendanceData.morning.logoutTime <= attendanceData.morning.loginTime) {
      errors.push('Morning logout time must be after login time');
    }
    if (attendanceData.morning.logoutTime > WORKING_HOURS.AFTERNOON_START) {
      errors.push('Morning logout time cannot be after afternoon session starts');
    }
  }
  
  // Validate afternoon session
  if (attendanceData.afternoon.loginTime && attendanceData.afternoon.logoutTime) {
    if (attendanceData.afternoon.logoutTime <= attendanceData.afternoon.loginTime) {
      errors.push('Afternoon logout time must be after login time');
    }
    if (attendanceData.afternoon.logoutTime > WORKING_HOURS.AFTERNOON_END + 1) { // Allow 1 hour grace
      errors.push('Afternoon logout time cannot be too late');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Get working hours configuration from environment
 * @returns Working hours configuration
 */
export function getWorkingHoursConfig() {
  return {
    morningStart: config.attendance.workHours.morningStart,
    morningEnd: config.attendance.workHours.morningEnd,
    afternoonStart: config.attendance.workHours.afternoonStart,
    afternoonEnd: config.attendance.workHours.afternoonEnd,
    gracePeriodMinutes: config.attendance.gracePeriod.minutes,
    lateDeductionPerHour: config.attendance.gracePeriod.lateDeductionPerHour
  };
}

/**
 * Calculate monthly working hours for a given month
 * @param year Year
 * @param month Month (1-12)
 * @returns Total working hours for the month
 */
export function calculateMonthlyWorkingHours(year: number, month: number): number {
  const daysInMonth = new Date(year, month, 0).getDate();
  let workingDays = 0;
  
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month - 1, day);
    const dayOfWeek = date.getDay();
    
    // Count weekdays (Monday = 1, Friday = 5)
    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      workingDays++;
    }
  }
  
  return workingDays * 8; // 8 hours per working day
}

/**
 * Calculate overtime hours
 * @param totalHours Total hours worked in a day
 * @returns Overtime hours
 */
export function calculateOvertimeHours(totalHours: number): number {
  const regularHours = 8;
  return Math.max(0, totalHours - regularHours);
}

export default {
  calculateDailyAttendance,
  calculateSessionHours,
  calculateGracePeriodDeduction,
  calculateMonthlyWorkingHours,
  calculateOvertimeHours,
  validateAttendanceData,
  getWorkingHoursConfig,
  timeToDecimal,
  decimalToTime,
  WORKING_HOURS
};