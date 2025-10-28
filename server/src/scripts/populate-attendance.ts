#!/usr/bin/env ts-node

/**
 * Populate Attendance Records Script
 *
 * Generates realistic attendance records for each active employee
 * for a specified date range (defaults to the current month).
 *
 * Usage:
 *   npm run db:populate-attendance
 *   ts-node src/scripts/populate-attendance.ts --start=YYYY-MM-DD --end=YYYY-MM-DD --overwrite=false
 */

import { query, closePool } from '../config/database/connection';

interface CliOptions {
  start?: string;
  end?: string;
  overwrite?: boolean;
}

type AttendanceStatus = 'present' | 'absent' | 'late' | 'half_day';

function parseCliOptions(): CliOptions {
  const opts: CliOptions = {};
  for (const arg of process.argv.slice(2)) {
    const [key, value] = arg.split('=');
    if (key === '--start' && value) opts.start = value;
    if (key === '--end' && value) opts.end = value;
    if (key === '--overwrite') opts.overwrite = value === 'true' || value === '1';
  }
  return opts;
}

function isValidDateString(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(new Date(value).getTime());
}

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6;
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function time(hh: number, mm: number, ss: number = 0): string {
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function addMinutes(base: string, minutes: number): string {
  const [h, m, s] = base.split(':').map(Number);
  const date = new Date(2000, 0, 1, h, m, s || 0);
  date.setMinutes(date.getMinutes() + minutes);
  return time(date.getHours(), date.getMinutes(), date.getSeconds());
}

function chooseStatus(): AttendanceStatus {
  // Weighted choice: present (80%), late (10%), half_day (5%), absent (5%)
  const r = Math.random();
  if (r < 0.80) return 'present';
  if (r < 0.90) return 'late';
  if (r < 0.95) return 'half_day';
  return 'absent';
}

function clampHours(value: number, min = 0, max = 4): number {
  return Math.max(min, Math.min(max, Math.round(value * 100) / 100));
}

async function getActiveEmployees(): Promise<{ id: string; full_name: string }[]> {
  const res = await query(
    `SELECT id, full_name FROM users WHERE role = 'employee' AND is_active = TRUE`
  );
  return res.rows;
}

async function upsertAttendance(
  userId: string,
  date: string,
  overwrite: boolean
): Promise<boolean> {
  // Check if exists
  const existing = await query(
    `SELECT id FROM attendance_records WHERE user_id = $1 AND date = $2`,
    [userId, date]
  );

  if (existing.rows.length > 0 && !overwrite) {
    return false;
  }

  // Build realistic record
  const status = chooseStatus();
  let morning_login_time: string | null = null;
  let morning_logout_time: string | null = null;
  let morning_hours_worked = 0;
  let morning_late_deduction_hours = 0;

  let afternoon_login_time: string | null = null;
  let afternoon_logout_time: string | null = null;
  let afternoon_hours_worked = 0;
  let afternoon_late_deduction_hours = 0;

  let notes: string | null = null;

  if (status === 'present' || status === 'late' || status === 'half_day') {
    // Morning session
    const baseMorningIn = time(8, 0, 0);
    const isHalfDayAfternoonOnly = status === 'half_day' && Math.random() < 0.5;

    if (!isHalfDayAfternoonOnly) {
      const lateMinutes = status === 'late' ? randomInt(5, 60) : randomInt(0, 10);
      morning_login_time = addMinutes(baseMorningIn, lateMinutes);
      morning_logout_time = time(12, 0, 0);
      morning_late_deduction_hours = status === 'late' ? Math.min(1, Math.round((lateMinutes / 60) * 100) / 100) : 0;
      morning_hours_worked = clampHours(4 - morning_late_deduction_hours);
    }

    // Afternoon session
    const baseAfternoonIn = time(13, 0, 0);
    const isHalfDayMorningOnly = status === 'half_day' && !isHalfDayAfternoonOnly;
    if (!isHalfDayMorningOnly) {
      const lateAfternoon = Math.random() < 0.1 ? randomInt(5, 20) : 0;
      afternoon_login_time = addMinutes(baseAfternoonIn, lateAfternoon);
      afternoon_logout_time = time(17, 0, 0);
      afternoon_late_deduction_hours = Math.round((lateAfternoon / 60) * 100) / 100;
      afternoon_hours_worked = clampHours(4 - afternoon_late_deduction_hours);
    }

    if (status === 'half_day') {
      notes = 'Auto-generated: Half-day';
    }
    if (status === 'late') {
      notes = 'Auto-generated: Late arrival';
    }
  } else if (status === 'absent') {
    notes = 'Auto-generated: Absent';
  }

  const total_hours_worked = clampHours(morning_hours_worked + afternoon_hours_worked, 0, 8);
  const total_late_deduction_hours = clampHours(
    morning_late_deduction_hours + afternoon_late_deduction_hours,
    0,
    8
  );

  if (existing.rows.length > 0 && overwrite) {
    await query(
      `UPDATE attendance_records 
       SET morning_login_time = $1,
           morning_logout_time = $2,
           morning_hours_worked = $3,
           morning_late_deduction_hours = $4,
           afternoon_login_time = $5,
           afternoon_logout_time = $6,
           afternoon_hours_worked = $7,
           afternoon_late_deduction_hours = $8,
           total_hours_worked = $9,
           total_late_deduction_hours = $10,
           status = $11,
           notes = $12,
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $13 AND date = $14`,
      [
        morning_login_time,
        morning_logout_time,
        morning_hours_worked,
        morning_late_deduction_hours,
        afternoon_login_time,
        afternoon_logout_time,
        afternoon_hours_worked,
        afternoon_late_deduction_hours,
        total_hours_worked,
        total_late_deduction_hours,
        status,
        notes,
        userId,
        date,
      ]
    );
    return true;
  }

  await query(
    `INSERT INTO attendance_records (
       user_id, date,
       morning_login_time, morning_logout_time, morning_hours_worked, morning_late_deduction_hours,
       afternoon_login_time, afternoon_logout_time, afternoon_hours_worked, afternoon_late_deduction_hours,
       total_hours_worked, total_late_deduction_hours,
       status, notes
     ) VALUES (
       $1, $2,
       $3, $4, $5, $6,
       $7, $8, $9, $10,
       $11, $12,
       $13, $14
     )
     ON CONFLICT (user_id, date) DO NOTHING`,
    [
      userId,
      date,
      morning_login_time,
      morning_logout_time,
      morning_hours_worked,
      morning_late_deduction_hours,
      afternoon_login_time,
      afternoon_logout_time,
      afternoon_hours_worked,
      afternoon_late_deduction_hours,
      total_hours_worked,
      total_late_deduction_hours,
      status,
      notes,
    ]
  );
  return true;
}

async function main() {
  const { start, end, overwrite = false } = parseCliOptions();

  let startDate: Date;
  let endDate: Date;

  if (start && !isValidDateString(start)) {
    console.error('Invalid --start date. Use YYYY-MM-DD');
    process.exit(1);
  }
  if (end && !isValidDateString(end)) {
    console.error('Invalid --end date. Use YYYY-MM-DD');
    process.exit(1);
  }

  if (start && end) {
    startDate = new Date(start);
    endDate = new Date(end);
  } else {
    const now = new Date();
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  }

  // Do not populate future dates
  const today = new Date();
  if (endDate > today) {
    endDate = today;
  }

  console.log('👷 Populating attendance records...');
  console.log(`📅 Date range: ${formatDate(startDate)} → ${formatDate(endDate)}${endDate < today ? '' : ' (up to today)'}`);
  console.log(`📝 Overwrite existing: ${overwrite ? 'Yes' : 'No'}\n`);

  const employees = await getActiveEmployees();
  if (employees.length === 0) {
    console.log('No active employees found. Exiting.');
    process.exit(0);
  }

  console.log(`👥 Employees: ${employees.length}`);

  let totalInserted = 0;
  for (const emp of employees) {
    let insertedForEmp = 0;
    const cursor = new Date(startDate);
    while (cursor <= endDate) {
      const dateStr = formatDate(cursor);

      // Skip weekends
      if (!isWeekend(cursor)) {
        const inserted = await upsertAttendance(emp.id, dateStr, overwrite);
        if (inserted) insertedForEmp += 1;
      }

      cursor.setDate(cursor.getDate() + 1);
    }
    totalInserted += insertedForEmp;
    console.log(`  ➤ ${emp.full_name}: ${insertedForEmp} records`);
  }

  console.log(`\n✅ Done. Inserted/updated ${totalInserted} attendance records.`);
}

main()
  .catch((err) => {
    console.error('❌ Failed to populate attendance:', err);
    process.exit(1);
  })
  .finally(async () => {
    await closePool();
    process.exit(0);
  });


