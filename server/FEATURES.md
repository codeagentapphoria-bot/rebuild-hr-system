## HR Management System — Server Features

This document describes the backend features, core behaviors, underlying logic, and the rationale behind their implementation. The server is built with Node.js, Express, TypeScript, and PostgreSQL.

### Architecture Overview

- Express application (`src/app.ts`) wires security, logging, documentation, file uploads, and route registration.
- Layered structure: Routes → Controllers → Services → Database (`pg` pool). Shared types under `src/types`, helpers under `src/utils`.
- Environment and feature flags live in `src/config/environment` with strict required env var checks.
- Database connection pooling and helpers in `src/config/database/connection` with `query`, `transaction`, `testConnection`, and graceful shutdown.
- Production build under `dist/`; development entry `src/server.ts` starts the app and scheduler.

### Cross-Cutting Concerns

- Security
  - Helmet CSP and CORP enabled; controlled CORS origins via `CORS_ORIGIN` env.
  - Rate limiting: general, auth-specific, file-upload, and payroll generation throttles.
  - Input sanitization: DOMPurify with JSDOM; additional regex-based SQL/XSS pattern stripping and checks.
  - Kiosk key middleware for public kiosk endpoints.
- Authentication & RBAC
  - JWT access and refresh tokens; password hashing with bcrypt.
  - Middleware guards for authenticate, authorize by role, and resource access checks.
  - Roles: `hr`, `department_head`, `employee` enforced server-side for every protected route.
- Error handling & Logging
  - Central `errorHandler` with custom error classes and consistent JSON responses.
  - Request, performance, security, and error loggers with request IDs and PII redaction.
  - 404 and method-not-allowed responses.
- API Documentation
  - Swagger/OpenAPI served at `/api-docs` and `/api-docs.json` with common schemas and bearer auth.
- File Uploads
  - Multipart handling for generic, ID card, payroll, and documents; rate-limited; validated and cleaned up; static assets under `/uploads` with CORS headers.
- Health & Ops
  - `/health` endpoint; DB connection health; graceful shutdown on SIGINT/SIGTERM.
  - Payroll scheduler cron with last-day-of-month logic (configurable time, timezone).

### Authentication & User Identity

- Endpoints (prefix `/api/auth`)
  - `POST /login`: Email/password login → JWT access + refresh token; returns user profile.
  - `POST /logout`: Stateless logout (placeholder for blacklist hook).
  - `POST /refresh-token`: Validates refresh token and returns a new access token.
  - `GET /profile`: Returns authenticated user profile.
  - `PUT /profile`: Basic profile updates (full name, email, position, gender) with validation.
  - `PUT /change-password` and `PUT /password`: Change password; validates current password and strength policy.
  - `POST /register` (HR-only): New user creation entry point (wires to service when enabled).
  - `POST /password-reset` and `/password-reset/confirm`: One-hour JWT reset tokens persisted as SHA-256 hashes in DB to prevent enumeration.
  - `GET/POST /setup-password`: New-account setup by email token, with bcrypt hashing and email verification.
- Logic & Rationale
  - Password policy: min length, mixed case, number; symbols optional; similarity checks available in service.
  - JWT payload includes `userId`, `email`, `role`, and `employee_id` to align client-side RBAC and audit.
  - Defense-in-depth with both route-level and controller-level role checks.

### Attendance & Kiosk

- Endpoints (prefix `/api/attendance`)
  - Public kiosk: `POST /kiosk/attendance` protected by kiosk API key (query or `X-Kiosk-Key`).
  - Authenticated: `POST /clock-in`, `POST /clock-out` with session = `morning`|`afternoon` and timestamps.
  - Records: `GET /` and `GET /records` with optional `date`, `startDate`, `endDate`, `department_id`; `GET /record/:date`.
  - Summary: `GET /summary` aggregates totals and statuses for the range.
  - Admin: `GET /all` (HR/Department Head); `POST /recalculate/:date` to recompute a day.
- Core Logic (`src/services/attendance.service.ts` + `src/utils/attendance-calculator.ts`)
  - Two-session model: morning (08:00–12:00), afternoon (13:00–17:00); 15-min grace; 1-hour late deduction if grace exceeded.
  - Morning logout at or after 13:00 yields no morning credit; missing logout yields 0 hours for that session.
  - Hours rounded up in favor of employee but capped at 4 per session; daily totals capped at 8.
  - Daily status derived from totals and late deductions: present, late, half_day, absent.
  - Kiosk flow: identifies employee via `employee_id` or QR hash from `id_cards`; saves optional face-capture to `/uploads/kiosk-photos`; determines session by current time; toggles clock-in/out accordingly.
  - SQL layer enforces idempotent updates per user/day; recalculation persists computed totals and status.
- Rationale
  - Calculator isolates rules for auditability and regression testing; service is DB-focused and idempotent.
  - Kiosk decouples network trust with per-device API keys; telemetry updates (last seen/IP) are best-effort.

### Leave Management

- Endpoints (prefixes `/api/leave-types`, `/api/leave-requests`, `/api/employee-leave-balances`)
  - Leave Types: CRUD; gender-specific types supported with `applicable_gender` and `is_unlimited`.
  - Leave Requests: create, approve/deny by department head and HR; status flow matches documented workflow.
  - Employee Leave Balances: initialize for year, CRUD, reactivate/soft-delete; alignment with seeds for 2025.
- Logic & Rationale
  - Validation conforms to schema (dates, totals, approvals) and aligns with reporting and payroll integration.
  - Separation of types, requests, and balances keeps policy vs. instance vs. period data distinct.

### Benefits & Deductions

- Endpoints (prefixes `/api/benefit-categories`, `/api/benefit-types`, `/api/employee-benefits`, `/api/deduction-categories`, `/api/deduction-types`, `/api/employee-deductions`)
  - Benefits: taxability flag, frequency (monthly/yearly), payment month/day for yearly payouts; employee assignments with initialize-all convenience.
  - Deductions: categories (e.g., loans), types; employee deduction records with original amount, monthly deduction, remaining balance and payment history.
- Logic & Rationale
  - Yearly benefits are recognized only within the configured month/day window of the period.
  - Deductions apply the minimum of monthly deduction and remaining balance; payment records update balances transactionally for audit.

### ID Cards & QR Codes

- Endpoints (prefix `/api/id-cards`)
  - Generate: `POST /generate/:employeeId` (HR, Department Head); bulk: `POST /generate/bulk` (HR only).
  - Read: `GET /employee/:employeeId`, `GET /` (HR only); `PATCH /deactivate/:employeeId`.
  - Download/Preview: `GET /download/:employeeId`, `GET /preview/:employeeId` (access-controlled by role and department).
- Logic & Rationale
  - QR embeds `employee_id` fallback to internal ID; card presence prevents duplicates; generated-by tracked.
  - Access checks allow HR global access, department heads scoped access, and employees self-access only.

### Kiosk Management

- Endpoints (prefix `/api/kiosks`, HR-only)
  - List, get by id, create (generates 64-hex API key), update, delete, and regenerate-key.
- Logic & Rationale
  - Each kiosk uses an API key to submit public attendance; last seen/IP captured for telemetry; admin can disable kiosks.

### Kiosk Photo Cleanup

- Automated Cleanup Service
  - Daily cron job scheduled at 6:00 PM (configurable) for automatic cleanup of old kiosk photos.
  - Retention period configurable (default: 30 days); deletes photos older than the retention period.
  - Frees up disk space by removing old attendance photos from `/uploads/kiosk-photos`.
  - Comprehensive logging of cleanup operations including files deleted, kept, errors, and disk space freed.
- Configuration & Operation
  - Environment variables: `KIOSK_PHOTO_AUTO_CLEANUP` (enable/disable), `KIOSK_PHOTO_CLEANUP_TIME` (schedule), `KIOSK_PHOTO_RETENTION_DAYS` (retention).
  - Graceful shutdown: scheduler stops during server shutdown to prevent orphaned processes.
  - Manual trigger available for testing via `triggerManualCleanup()` method.
- Rationale
  - Prevents storage buildup from accumulating kiosk attendance photos over time.
  - Follows same pattern as payroll scheduler for consistency and maintainability.
  - Respects timezone settings for accurate scheduling across regions.

### Payroll

- Endpoints
  - Periods & Records (prefixes `/api/payroll/periods`, `/api/payroll/records`): create/update periods; list and retrieve records by period/user/status; approvals and distribution flows.
  - Generation (prefix `/api/payroll`):
    - `POST /generate`: create a payroll period and generate records for all active employees.
    - `POST /generate/trigger`: manual trigger (testing); `GET /generate/scheduler/status` for cron status.
    - Approval flow: `POST /approve/department/:periodId` (Dept Head) → `POST /approve/hr/:periodId` (HR) → `POST /distribute/:periodId` → `POST /complete/:periodId`.
    - Status and records introspection: `GET /status/:periodId`, `GET /records/:periodId`.
- Core Logic
  - Attendance: sums worked hours (Mon–Fri) and late deductions for the period.
  - Overtime: tracked but excluded from gross pay per documentation (“No Overtime Pay” rule); preserved for reporting.
  - Gross Pay: `min(monthly_salary, (totalWorkedHours / monthlyWorkingHours) * monthly_salary)`; pays only proportionally up to monthly cap.
  - Benefits: monthly always; yearly only when period month matches `payment_month` and optional `payment_day` within range.
  - Deductions: per employee active deductions; applies min(monthly_deduction, remaining_balance); writes `deduction_payments`, updates `remaining_balance`.
  - Records: consolidated with employee id/name/department, totals, and amounts; approval timestamps and status transitions persisted.
  - Scheduler: daily cron at configured time checks last-day-of-month then calls generation; HR notified via notification service hooks.
- Rationale
  - Transparent, auditable calculations; explicit capping avoids overpayment; payment history tracks loan amortization.

### Departments, Employees, Department Heads

- Endpoints (prefixes `/api/departments`, `/api/employees`, `/api/department-heads`, `/api/department-head` dashboard)
  - Standard CRUD plus bulk-import helpers for organization bootstrapping.
  - Department Head dashboard endpoints expose stats, employees, attendance, pending approvals, and payroll views scoped to department.
- Rationale
  - Clear separation of organizational structure (departments), identities (users) and managerial role (department heads).

### Notifications & Reports

- Notifications (prefix `/api/notifications`)
  - Fetch, unread counts, mark-read/all-read, deletion; admin bulk notification helpers (e.g., notify HR or department heads).
- Reports (prefix `/api/reports`)
  - Dashboard stats and ad-hoc report generation/export endpoints; designed to leverage existing aggregates from payroll/attendance.

### Scripts & Database Tooling

- DB initialization (`src/scripts/initialize-db.ts`) imports exported schemas, ensures extensions, and records schema versions.
- Shell scripts under `server/scripts` for exporting schema and initializing databases.
- Seed data `database/seeds/01_initial_data.sql` provisions departments, users (HR, department heads, employees), attendance samples, leave balances/requests, overtime, payroll period, and comments.

### Configuration & Feature Flags

- Configured via `.env` with strict validation of required variables (DB, JWT, SMTP, etc.).
- Modules for server, upload, payroll, attendance, leave, benefits, deductions, notifications, rateLimit, cache, backup, security, api, features, integration, compliance, performance, and test.
- Feature flags include `FEATURE_KIOSK_MODE`, `FEATURE_QR_CODE_ATTENDANCE`, and advanced reporting toggles.

### Testing & Observability Hooks

- Integration and API tests scaffolded under `tests/` directories.
- Health checks for DB and server; structured logs suitable for piping to log collectors.

### Implementation Principles

- Separation of concerns: controllers for HTTP orchestration; services for business rules and SQL; utils for pure logic.
- Idempotent write paths where possible; parameterized queries to prevent injection.
- Consistent response envelope: `{ success, data?, message?, error?, timestamp }` to simplify client handling.


