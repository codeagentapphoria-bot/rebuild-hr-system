## HR Management System — Client Features

This document outlines the frontend features, functionality, key logic, and rationale. The client is built with React 18 + TypeScript, Vite, Tailwind CSS, Zustand, React Router, Axios, and (per forms) React Hook Form + Zod.

### Architecture Overview

- Structure
  - Pages under `src/pages` for role-based areas: `hr`, `department-head`, `employee`, shared `auth`, `kiosk`, and `Dashboard.tsx`.
  - Reusable UI components under `src/components/ui` and domain forms under `src/components/forms`.
  - Layout components (`MainLayout`, `Sidebar`, `TopBar`, `ProtectedRoute`) under `src/components/layout`.
  - API client and helpers under `src/services`.
  - Application state: Auth store in `src/store/auth.ts` (Zustand + persist).
  - TypeScript models aligned with backend SQL/API under `src/types`.
  - Design tokens in `src/design-tokens`.
- Routing & Layout
  - Role-gated navigation in `Sidebar` filters menu items based on `user.role`.
  - `ProtectedRoute` redirects unauthenticated users to `/login`.
  - `MainLayout` composes top bar and side bar around content regions.

### Cross-Cutting Concerns

- API Client (`src/services/api.ts`)
  - Axios instance with base URL `VITE_API_BASE_URL` and 10s timeout.
  - Request interceptor injects `Authorization: Bearer <token>` from localStorage/sessionStorage.
  - Response interceptor catches 401 (invalid/expired) and redirects to `/login` except for login route.
  - Organized endpoint groups mirror server modules (auth, departments, employees, departmentHeads, attendance, leave, leaveTypes, leaveBalances, benefits, benefitCategories, deductions, deductionCategories, payroll, reports, departmentHead, employee, idCards, kiosks).
- State Management (Zustand)
  - Auth store persists `user`, `token`, and `isAuthenticated`; supports `rememberMe` to choose storage (local vs. session).
  - Actions: `login`, `logout`, `setUser`, `setToken`, `clearAuth`, `checkAuth` (calls `/auth/profile`).
- Design System
  - Tailwind with brand tokens (`design-tokens/colors.ts`, `design-tokens/spacing.ts`).
  - UI atoms: `Button`, `Input`, `Select`, `Dialog`, `Alert`, `LoadingSpinner`, `FeedbackModal`, `ConfirmationModal`, `NotificationBell`.
- Utilities
  - `cn.ts` for classname composition.
  - `server-urls.ts` for asset URL composition (e.g., `/uploads/kiosk-photos/...`).
  - `paystub-template.ts` for pay stub PDF templating (used by payroll downloads/views).

### Authentication UX

- Login (`pages/auth/LoginPage.tsx`)
  - React Hook Form + Zod; user-friendly error mapping for `USER_NOT_FOUND`, `INVALID_PASSWORD`, validation errors, 429 rate limit, and generic server/network errors.
  - Remembers token based on “Remember me”; post-login redirects by role:
    - HR → `/hr/dashboard`, Dept Head → `/dept-head/dashboard`, Employee → `/employee/dashboard`.
  - “Contact HR” deep link open with Gmail compose and mailto fallback.
- Password Setup/Reset
  - Pages exist for `PasswordSetupPage`, `ForgotPasswordPage`, `ResetPasswordPage` using auth endpoints.
- ProtectedRoute
  - Redirects unauthenticated users; server-side RBAC enforces granular access for all data.

### Navigation & RBAC

- Sidebar (`components/layout/Sidebar.tsx`)
  - Role-based menu composition:
    - HR: Dashboard, Departments, Employees, Department Heads, ID Cards, Kiosks, Benefits, Deductions, Leave, Attendance, Payroll.
    - Department Head: Dashboard, My Department, Employees, Attendance, Approvals, Payroll Review.
    - Employee: Dashboard, Attendance, Leave, Overtime, Time Corrections, Payroll.
- Top Bar
  - Profile and logout affordances; Notification bell integration.

### Feature Areas (Pages + Forms)

- HR Area (`src/pages/hr`)
  - Department Management: list, create/update/delete; bulk org import (`DepartmentOrganizationBulkImport.tsx`).
  - Employee Management: CRUD, bulk import, reactivate and permanent delete flows; modals for benefits, deductions, leave balances.
  - Department Head Management: CRUD, bulk import, reactivate/permanent delete.
  - ID Card Management: single and bulk generation, preview/download, deactivate.
  - Kiosk Management: CRUD kiosks, regenerate API keys.
  - Benefits & Deductions: category/type CRUD; employee assignments (initialize all, assign, update, remove/reactivate).
  - Leave Management: leave types CRUD, leave requests oversight.
  - Attendance Management: HR-wide attendance views; day-level and range filters, summaries.
  - Payroll Management: payroll periods, generate payroll, approvals, distribution, reprocess period, review department approvals, PDF downloads.
  - Reports Dashboard: build and export reports (`components/reports/ReportGenerator.tsx`).

- Department Head Area (`src/pages/department-head`)
  - Department Info & Employees.
  - Attendance (department-scoped) with date range filters.
  - Request Approvals: leave, overtime, and time corrections statuses and actions.
  - Payroll Review: period list, department approvals, request HR review.

- Employee Area (`src/pages/employee`)
  - Dashboard: personal summary (attendance, leave, payroll).
  - Attendance: record view and history; clock in/out handlers map to `/attendance/clock-in` and `/attendance/clock-out`.
  - Leave: request submission, history; balance view.
  - Overtime: submit, update, cancel; view history.
  - Time Corrections: submit corrections for specific sessions.
  - Payroll: pay history and paystub downloads.
  - Profile: basic profile view/edit.

- Kiosk (`src/pages/kiosk/KioskAttendance.tsx`)
  - Public attendance capture page; calls `api.attendance.kioskAttendance` with optional `kiosk_key` query and header; supports photo capture and QR.

### Forms Library (`src/components/forms`)

- Coverage
  - Attendance: `AttendanceForm` for admin-level adjustments.
  - Departments/Heads: `DepartmentForm`, `DepartmentHeadForm`, bulk importers.
  - Employees: `EmployeeForm`, bulk import; modal forms for employee benefits/deductions/leave balances.
  - Benefits: `BenefitCategoryForm`, `BenefitTypeForm`, `EmployeeBenefitForm`.
  - Deductions: `DeductionCategoryForm`, `DeductionTypeForm`, `EmployeeDeductionForm`, bulk importer.
  - Leave: `LeaveTypeForm`, `LeaveRequestForm`, `LeaveBalanceForm`, `InitializeBalancesModal`, `LeaveApprovalForm`.
  - Overtime & Time Corrections: `OvertimeApprovalForm`, `TimeCorrectionForm`, `TimeCorrectionApprovalForm`.
  - Payroll: `PayrollPeriodForm`, `PayrollGenerationForm`, `PayrollApprovalForm`, `PayrollDetailsModal`.
- Patterns
  - React Hook Form with Zod validation aligned to server fields (matching DB column names per schema alignment rules).
  - Consistent user feedback via `FeedbackModal` and `Alert`; confirmations via `ConfirmationModal`.

### API Integration Summary

- Auth: login/logout/profile/update/change password, register, password resets, setup password.
- Organization: departments, employees, department heads (CRUD + bulk import + restore/permanent delete as applicable).
- Attendance: get records/summary; clock in/out; kiosk attendance (with key); admin recalc by date.
- Leave: types CRUD; requests create/update/cancel; approvals by department head and HR; balances CRUD/initialize.
- Benefits/Deductions: category/type CRUD; employee assignments CRUD; initialize-all and bulk import (deductions).
- Payroll: periods CRUD; records list/filter; generation; approvals and distribution; department approval status; PDF downloads.
- Reports: dashboard stats, generation, export.
- ID Cards: generate single/bulk; read; deactivate; preview/download.
- Kiosks: CRUD and key regeneration.

### Error & Loading UX

- Centralized API error handling via Axios interceptor; per-form mapping for friendly messages.
- Loading states on `Button`, `LoadingSpinner` and inline form-level loaders.
- Unauthorized redirects to `/login` on token issues; preserves login page-specific errors.

### Environment & Configuration

- `VITE_API_BASE_URL` in `client/.env.local` configures server API root.
- Asset URLs computed via `getServerBaseUrl` and `getAssetUrl`.
- Build output under `client/dist` for static hosting.

### Rationale & Principles

- Separation of concerns: feature pages orchestrate forms and API calls; UI atoms are presentation-focused; services isolate HTTP IO.
- Strong typing: frontend types mirror backend payloads to keep forms aligned with DB schema and API.
- Accessibility and design system: Tailwind tokens and UI components encourage consistent, accessible UI.
- RBAC at multiple layers: UI-level hiding, route-level gating, and server-side enforcement.


