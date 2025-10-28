# Schema Drift Report

Last updated: 2025-10-28

This report summarizes differences observed between the live database schema and the repository files under `server/database/` and documents updates applied to align documentation with the live schema.

## Summary of Changes Applied to Documentation

- Added Notifications table to `schemas/01_initial_schema_documentation_aligned.sql` with overtime support.
- Added captured image fields to `attendance_records`:
  - `morning_login_captured_image`
  - `morning_logout_captured_image`
  - `afternoon_login_captured_image`
  - `afternoon_logout_captured_image`
- Expanded `time_correction_requests.requested_time` constraint to 06:00–20:00.
- Added notification indexes: `idx_notifications_user_id`, `idx_notifications_type`, `idx_notifications_is_read`, `idx_notifications_created_at`, and partial `idx_notifications_user_unread`.

## Live vs Repo (before updates)

- Time Correction Window
  - Live DB: `requested_time` allowed 06:00–20:00.
  - Repo (was): 08:00–17:00.

- Attendance Captured Images
  - Live DB: four captured image columns across sessions.
  - Repo (was): no captured image fields in `attendance_records`.

- Notifications Table
  - Live DB: table present with `type` and `related_entity_type` including `overtime_request`.
  - Repo (was): no `notifications` table defined.

## Verification Queries (used)

```sql
-- Status column lengths
SELECT table_name, column_name, character_maximum_length
FROM information_schema.columns
WHERE table_schema='public'
  AND (table_name, column_name) IN (('payroll_records','status'),('leave_requests','status'))
ORDER BY table_name;

-- Time correction requested_time constraint
SELECT conname, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = 'time_correction_requests'::regclass AND contype='c';

-- Attendance captured image columns
SELECT column_name
FROM information_schema.columns
WHERE table_schema='public'
  AND table_name='attendance_records'
  AND column_name LIKE '%captured_image%'
ORDER BY column_name;

-- Notifications checks
SELECT conname, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = 'notifications'::regclass AND contype='c';
```

## Reproduction: Live Schema Snapshot

Use the helper script to dump a JSON snapshot of key tables:

```bash
cd server
./node_modules/.bin/ts-node -T src/scripts/inspect-schema.ts > schema_inspect.json
```

## Notes

- Both `leave_requests.status` and `payroll_records.status` are VARCHAR(30) in the live DB and the schema doc.
- `gen_random_uuid()` is used as default for UUID columns and is available in this environment.


