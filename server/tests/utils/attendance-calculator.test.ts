import {
  calculateDailyAttendance,
  calculateSessionHours,
  calculateGracePeriodDeduction,
  calculateMonthlyWorkingHours,
  calculateOvertimeHours,
  validateAttendanceData,
  timeToDecimal,
  decimalToTime,
  WORKING_HOURS,
  DailyAttendanceData,
  AttendanceCalculationResult
} from '../../src/utils/attendance-calculator';

// Jest types
declare global {
  var jest: any;
  var describe: any;
  var it: any;
  var expect: any;
  var beforeEach: any;
}

// Mock the config module
jest.mock('../../src/config/environment', () => ({
  config: {
    attendance: {
      workHours: {
        morningStart: 8.0,
        morningEnd: 12.0,
        afternoonStart: 13.0,
        afternoonEnd: 17.0
      },
      gracePeriod: {
        minutes: 15,
        lateDeductionPerHour: 1
      }
    }
  }
}));

describe('AttendanceCalculator', () => {
  describe('timeToDecimal', () => {
    it('should convert time string to decimal hours', () => {
      expect(timeToDecimal('08:00')).toBe(8);
      expect(timeToDecimal('08:30')).toBe(8.5);
      expect(timeToDecimal('12:15')).toBe(12.25);
      expect(timeToDecimal('17:45')).toBe(17.75);
    });

    it('should handle time with seconds', () => {
      expect(timeToDecimal('08:00:00')).toBe(8);
      expect(timeToDecimal('08:30:30')).toBe(8.5);
    });

    it('should handle edge cases', () => {
      expect(timeToDecimal('00:00')).toBe(0);
      expect(timeToDecimal('23:59')).toBe(23.983333333333334);
    });
  });

  describe('decimalToTime', () => {
    it('should convert decimal hours to time string', () => {
      expect(decimalToTime(8)).toBe('08:00');
      expect(decimalToTime(8.5)).toBe('08:30');
      expect(decimalToTime(12.25)).toBe('12:15');
      expect(decimalToTime(17.75)).toBe('17:45');
    });

    it('should handle edge cases', () => {
      expect(decimalToTime(0)).toBe('00:00');
      expect(decimalToTime(23.99)).toBe('23:59');
    });

    it('should round minutes correctly', () => {
      expect(decimalToTime(8.33)).toBe('08:20'); // 8.33 hours = 8:20
      expect(decimalToTime(8.67)).toBe('08:40'); // 8.67 hours = 8:40
    });
  });

  describe('calculateGracePeriodDeduction', () => {
    it('should return 0 for on-time login', () => {
      const deduction = calculateGracePeriodDeduction(8.0, 8.0);
      expect(deduction).toBe(0);
    });

    it('should return 0 for login within grace period', () => {
      const deduction = calculateGracePeriodDeduction(8.1, 8.0); // 6 minutes late
      expect(deduction).toBe(0);
    });

    it('should return 0 for login exactly at grace period limit', () => {
      const deduction = calculateGracePeriodDeduction(8.25, 8.0); // 15 minutes late
      expect(deduction).toBe(0);
    });

    it('should return deduction for late login', () => {
      const deduction = calculateGracePeriodDeduction(8.5, 8.0); // 30 minutes late
      expect(deduction).toBe(1);
    });

    it('should return maximum deduction for very late login', () => {
      const deduction = calculateGracePeriodDeduction(10.0, 8.0); // 2 hours late
      expect(deduction).toBe(2); // 1 hour deduction per hour late
    });
  });

  describe('calculateSessionHours', () => {
    it('should calculate hours for on-time session', () => {
      const result = calculateSessionHours(8.0, 12.0, 8.0, 12.0);
      expect(result.hoursWorked).toBe(4);
      expect(result.lateDeduction).toBe(0);
    });

    it('should calculate hours for late session with deduction', () => {
      const result = calculateSessionHours(8.5, 12.0, 8.0, 12.0);
      // Documentation: Clock-in at 8:16 AM → 1 hour deduction → Work 9:00 AM - 12:00 PM (3 hours)
      // effectiveStartTime = 8.0 + 1 = 9.0, actualStartTime = max(9.0, 8.5) = 9.0
      // hoursWorked = 12.0 - 9.0 = 3.0
      expect(result.hoursWorked).toBe(3.0);
      expect(result.lateDeduction).toBe(1);
    });

    it('should handle early logout', () => {
      const result = calculateSessionHours(8.0, 11.0, 8.0, 12.0);
      expect(result.hoursWorked).toBe(3);
      expect(result.lateDeduction).toBe(0);
    });

    it('should handle very late login', () => {
      const result = calculateSessionHours(10.0, 12.0, 8.0, 12.0);
      // Documentation: Clock-in at 10:00 AM → 2 hours deduction → Work 10:00 AM - 12:00 PM (2 hours)
      // effectiveStartTime = 8.0 + 2 = 10.0, actualStartTime = max(10.0, 10.0) = 10.0
      // hoursWorked = 12.0 - 10.0 = 2.0
      expect(result.hoursWorked).toBe(2.0);
      expect(result.lateDeduction).toBe(2);
    });

    it('should handle early login', () => {
      const result = calculateSessionHours(7.5, 12.0, 8.0, 12.0);
      expect(result.hoursWorked).toBe(4);
      expect(result.lateDeduction).toBe(0);
    });
  });

  describe('calculateDailyAttendance', () => {
    it('should calculate perfect attendance', () => {
      const attendanceData: DailyAttendanceData = {
        morning: { loginTime: 8.0, logoutTime: 12.0 },
        afternoon: { loginTime: 13.0, logoutTime: 17.0 }
      };

      const result = calculateDailyAttendance(attendanceData);

      expect(result.morningHoursWorked).toBe(4);
      expect(result.morningLateDeductionHours).toBe(0);
      expect(result.afternoonHoursWorked).toBe(4);
      expect(result.afternoonLateDeductionHours).toBe(0);
      expect(result.totalHoursWorked).toBe(8);
      expect(result.totalLateDeductionHours).toBe(0);
      expect(result.status).toBe('present');
    });

    it('should calculate late attendance', () => {
      const attendanceData: DailyAttendanceData = {
        morning: { loginTime: 8.5, logoutTime: 12.0 },
        afternoon: { loginTime: 13.0, logoutTime: 17.0 }
      };

      const result = calculateDailyAttendance(attendanceData);

      // Documentation: Clock-in at 8:16 AM → 1 hour deduction → Work 9:00 AM - 12:00 PM (3 hours)
      expect(result.morningHoursWorked).toBe(3.0);
      expect(result.morningLateDeductionHours).toBe(1);
      expect(result.afternoonHoursWorked).toBe(4);
      expect(result.afternoonLateDeductionHours).toBe(0);
      expect(result.totalHoursWorked).toBe(7.0);
      expect(result.totalLateDeductionHours).toBe(1);
      expect(result.status).toBe('late');
    });

    it('should calculate half-day attendance', () => {
      const attendanceData: DailyAttendanceData = {
        morning: { loginTime: 8.0, logoutTime: 12.0 },
        afternoon: { loginTime: undefined, logoutTime: undefined }
      };

      const result = calculateDailyAttendance(attendanceData);

      expect(result.morningHoursWorked).toBe(4);
      expect(result.morningLateDeductionHours).toBe(0);
      expect(result.afternoonHoursWorked).toBe(0);
      expect(result.afternoonLateDeductionHours).toBe(0);
      expect(result.totalHoursWorked).toBe(4);
      expect(result.totalLateDeductionHours).toBe(0);
      expect(result.status).toBe('half_day');
    });

    it('should calculate absent attendance', () => {
      const attendanceData: DailyAttendanceData = {
        morning: { loginTime: undefined, logoutTime: undefined },
        afternoon: { loginTime: undefined, logoutTime: undefined }
      };

      const result = calculateDailyAttendance(attendanceData);

      expect(result.morningHoursWorked).toBe(0);
      expect(result.morningLateDeductionHours).toBe(0);
      expect(result.afternoonHoursWorked).toBe(0);
      expect(result.afternoonLateDeductionHours).toBe(0);
      expect(result.totalHoursWorked).toBe(0);
      expect(result.totalLateDeductionHours).toBe(0);
      expect(result.status).toBe('absent');
    });

    it('should handle mixed late sessions', () => {
      const attendanceData: DailyAttendanceData = {
        morning: { loginTime: 8.0, logoutTime: 12.0 },
        afternoon: { loginTime: 14.0, logoutTime: 17.0 }
      };

      const result = calculateDailyAttendance(attendanceData);

      expect(result.morningHoursWorked).toBe(4);
      expect(result.morningLateDeductionHours).toBe(0);
      expect(result.afternoonHoursWorked).toBe(3);
      expect(result.afternoonLateDeductionHours).toBe(1);
      expect(result.totalHoursWorked).toBe(7);
      expect(result.totalLateDeductionHours).toBe(1);
      expect(result.status).toBe('late');
    });
  });

  describe('validateAttendanceData', () => {
    it('should validate correct attendance data', () => {
      const attendanceData: DailyAttendanceData = {
        morning: { loginTime: 8.0, logoutTime: 12.0 },
        afternoon: { loginTime: 13.0, logoutTime: 17.0 }
      };

      const result = validateAttendanceData(attendanceData);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect invalid morning session', () => {
      const attendanceData: DailyAttendanceData = {
        morning: { loginTime: 12.0, logoutTime: 8.0 }, // Logout before login
        afternoon: { loginTime: 13.0, logoutTime: 17.0 }
      };

      const result = validateAttendanceData(attendanceData);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Morning logout time must be after login time');
    });

    it('should detect morning session extending into afternoon', () => {
      const attendanceData: DailyAttendanceData = {
        morning: { loginTime: 8.0, logoutTime: 14.0 }, // Extends into afternoon
        afternoon: { loginTime: 13.0, logoutTime: 17.0 }
      };

      const result = validateAttendanceData(attendanceData);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Morning logout time cannot be after afternoon session starts');
    });

    it('should detect invalid afternoon session', () => {
      const attendanceData: DailyAttendanceData = {
        morning: { loginTime: 8.0, logoutTime: 12.0 },
        afternoon: { loginTime: 17.0, logoutTime: 13.0 } // Logout before login
      };

      const result = validateAttendanceData(attendanceData);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Afternoon logout time must be after login time');
    });

    it('should detect very late afternoon logout', () => {
      const attendanceData: DailyAttendanceData = {
        morning: { loginTime: 8.0, logoutTime: 12.0 },
        afternoon: { loginTime: 13.0, logoutTime: 19.0 } // Too late
      };

      const result = validateAttendanceData(attendanceData);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Afternoon logout time cannot be too late');
    });
  });

  describe('calculateMonthlyWorkingHours', () => {
    it('should calculate working hours for January 2025', () => {
      const hours = calculateMonthlyWorkingHours(2025, 1);
      // January 2025 has 23 working days (excluding weekends)
      expect(hours).toBe(23 * 8); // 184 hours
    });

    it('should calculate working hours for February 2025', () => {
      const hours = calculateMonthlyWorkingHours(2025, 2);
      // February 2025 has 20 working days
      expect(hours).toBe(20 * 8); // 160 hours
    });

    it('should handle leap year February', () => {
      const hours = calculateMonthlyWorkingHours(2024, 2);
      // February 2024 (leap year) has 21 working days
      expect(hours).toBe(21 * 8); // 168 hours
    });
  });

  describe('calculateOvertimeHours', () => {
    it('should return 0 for regular hours', () => {
      expect(calculateOvertimeHours(8)).toBe(0);
    });

    it('should return 0 for less than regular hours', () => {
      expect(calculateOvertimeHours(6)).toBe(0);
    });

    it('should calculate overtime for extra hours', () => {
      expect(calculateOvertimeHours(10)).toBe(2);
      expect(calculateOvertimeHours(12)).toBe(4);
    });

    it('should handle edge cases', () => {
      expect(calculateOvertimeHours(0)).toBe(0);
      expect(calculateOvertimeHours(8.5)).toBe(0.5);
    });
  });

  describe('WORKING_HOURS constant', () => {
    it('should have correct working hours configuration', () => {
      expect(WORKING_HOURS.MORNING_START).toBe(8.0);
      expect(WORKING_HOURS.MORNING_END).toBe(12.0);
      expect(WORKING_HOURS.AFTERNOON_START).toBe(13.0);
      expect(WORKING_HOURS.AFTERNOON_END).toBe(17.0);
      expect(WORKING_HOURS.GRACE_PERIOD_MINUTES).toBe(15);
      expect(WORKING_HOURS.MAX_SESSION_HOURS).toBe(4);
    });
  });

  describe('Edge cases and error handling', () => {
    it('should handle empty attendance data', () => {
      const attendanceData: DailyAttendanceData = {
        morning: {},
        afternoon: {}
      };

      const result = calculateDailyAttendance(attendanceData);

      expect(result.totalHoursWorked).toBe(0);
      expect(result.status).toBe('absent');
    });

    it('should handle partial attendance data', () => {
      const attendanceData: DailyAttendanceData = {
        morning: { loginTime: 8.0, logoutTime: 12.0 },
        afternoon: {}
      };

      const result = calculateDailyAttendance(attendanceData);

      expect(result.morningHoursWorked).toBe(4);
      expect(result.afternoonHoursWorked).toBe(0);
      expect(result.status).toBe('half_day');
    });

    it('should handle extreme late login', () => {
      const attendanceData: DailyAttendanceData = {
        morning: { loginTime: 15.0, logoutTime: 17.0 }, // Very late
        afternoon: { loginTime: 13.0, logoutTime: 17.0 }
      };

      const result = calculateDailyAttendance(attendanceData);

      expect(result.morningHoursWorked).toBe(0);
      expect(result.morningLateDeductionHours).toBe(4);
      expect(result.status).toBe('late');
    });
  });
});
