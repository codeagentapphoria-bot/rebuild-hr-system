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
  
  // If within grace period (first 15 minutes), no deduction
  if (timeAfterStart <= gracePeriodHours) {
    return 0; // No deduction
  }
  
  // If late but exceeded grace period, apply 1 hour deduction
  // This is a single 1-hour deduction regardless of how late the employee is
  // Example: Clock-in at 8:16 AM → 1 hour deduction (exceeded grace period)
  // Example: Clock-in at 9:30 AM → 1 hour deduction (exceeded grace period)
  
  // Always apply exactly 1 hour deduction if grace period is exceeded
  return 1;
}

/**
 * Calculate session hours worked
 * @param loginTime Login time in decimal hours
 * @param logoutTime Logout time in decimal hours
 * @param sessionStart Session start time in decimal hours
 * @param sessionEnd Session end time in decimal hours
 * @param session Session type ('morning' or 'afternoon')
 * @returns Object with hours worked and late deduction
 */
export function calculateSessionHours(
  loginTime: number,
  logoutTime: number,
  sessionStart: number,
  sessionEnd: number,
  session: 'morning' | 'afternoon' = 'morning'
): { hoursWorked: number; lateDeduction: number } {
  
  console.log(`calculateSessionHours called - Session: ${session}, Login: ${loginTime}, Logout: ${logoutTime}`);
  
  // Calculate late deduction
  const lateDeduction = calculateGracePeriodDeduction(loginTime, sessionStart);
  console.log(`Late deduction calculated for ${session}: ${lateDeduction} hours`);
  
  // Check for missing logout penalty (morning session)
  if (session === 'morning' && !logoutTime) {
    console.log(`Morning session: No logout time - returning 0 hours`);
    // If no logout before 1:00 PM (afternoon session starts at 13.0), lose entire 4 hours
    return {
      hoursWorked: 0,
      lateDeduction: 0
    };
  }
  
  // If no logout time, don't give hours
  if (!logoutTime) {
    console.log(`Session ${session}: No logout time - returning 0 hours`);
    return {
      hoursWorked: 0,
      lateDeduction: lateDeduction
    };
  }
  
  // Morning logout must be before 1:00 PM (afternoon session starts at 13.0)
  // Allow logout up to but not including 13.0 (1:00 PM)
  if (session === 'morning' && logoutTime >= 13.0) {
    console.log(`Morning session: Logout time ${logoutTime} is at or after 1:00 PM - applying penalty`);
    // Logout is at or after 1:00 PM, don't give hours (penalty)
    return {
      hoursWorked: 0,
      lateDeduction: lateDeduction
    };
  }
  
  // Check for reasonable logout time (not before 12:00 PM for morning, which would be suspiciously early)
  if (session === 'morning' && logoutTime < 12.0 && logoutTime > loginTime) {
    console.log(`Morning session: Early logout at ${logoutTime} (${logoutTime - loginTime} hours worked)`);
    // Allow early logout - employee gets credit for hours worked
  }
  
  // Calculate actual hours worked
  // Start time is the actual login time (after late deduction is applied)
  // End time for morning: cap at 13.0 (1:00 PM) instead of 12.0 (12:00 PM) to allow proper credit
  // End time for afternoon: cap at session end (17:00/5:00 PM), not later
  const actualStartTime = loginTime;
  const actualEndTime = session === 'morning' 
    ? Math.min(13.0, logoutTime)  // Allow credit up to 1:00 PM for morning session
    : Math.min(17.0, logoutTime);  // Cap at 5:00 PM for afternoon session (not 17:59!)
  
  // Calculate hours worked
  let hoursWorked = Math.max(0, actualEndTime - actualStartTime);
  
  // Round to whole hours (always round UP for employee's benefit)
  hoursWorked = Math.ceil(hoursWorked);
  
  // Cap at maximum session hours (4 hours) to prevent exceeding session limits
  hoursWorked = Math.min(hoursWorked, WORKING_HOURS.MAX_SESSION_HOURS);
  
  console.log(`Session hours calculation (${session}):`, {
    loginTime,
    logoutTime,
    sessionStart,
    sessionEnd,
    actualStartTime,
    actualEndTime,
    hoursBeforeDeduction: hoursWorked,
    lateDeduction,
    calculatedHours: actualEndTime - actualStartTime
  });
  
  // Apply late deduction (reduce worked hours by deduction amount)
  hoursWorked = Math.max(0, hoursWorked - lateDeduction);
  
  console.log(`Final hours worked (${session}):`, hoursWorked);
  
  return {
    hoursWorked: hoursWorked,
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
      WORKING_HOURS.MORNING_END,
      'morning'
    );
    morningHoursWorked = morningResult.hoursWorked;
    morningLateDeductionHours = morningResult.lateDeduction;
    console.log('Morning calculation:', { 
      login: attendanceData.morning.loginTime, 
      logout: attendanceData.morning.logoutTime,
      hoursWorked: morningHoursWorked,
      lateDeduction: morningLateDeductionHours
    });
  }
  
  // Calculate afternoon session
  if (attendanceData.afternoon.loginTime && attendanceData.afternoon.logoutTime) {
    const afternoonResult = calculateSessionHours(
      attendanceData.afternoon.loginTime,
      attendanceData.afternoon.logoutTime,
      WORKING_HOURS.AFTERNOON_START,
      WORKING_HOURS.AFTERNOON_END,
      'afternoon'
    );
    afternoonHoursWorked = afternoonResult.hoursWorked;
    afternoonLateDeductionHours = afternoonResult.lateDeduction;
    console.log('Afternoon calculation:', { 
      login: attendanceData.afternoon.loginTime, 
      logout: attendanceData.afternoon.logoutTime,
      hoursWorked: afternoonHoursWorked,
      lateDeduction: afternoonLateDeductionHours
    });
  }
  
  // Calculate totals
  const totalHoursWorked = morningHoursWorked + afternoonHoursWorked;
  const totalLateDeductionHours = morningLateDeductionHours + afternoonLateDeductionHours;
  
  console.log('Total calculation:', {
    morningHours: morningHoursWorked,
    afternoonHours: afternoonHoursWorked,
    totalHours: totalHoursWorked
  });
  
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