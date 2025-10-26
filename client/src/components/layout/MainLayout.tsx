import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '../../store/auth';

import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { Dashboard } from '../../pages/Dashboard';
import { DepartmentManagement } from '../../pages/hr/DepartmentManagement';
import { EmployeeManagement } from '../../pages/hr/EmployeeManagement';
import { DepartmentHeadManagement } from '../../pages/hr/DepartmentHeadManagement';
import { IDCardManagement } from '../../pages/hr/IDCardManagement';
import { AttendanceManagement } from '../../pages/hr/AttendanceManagement';
import { LeaveManagement } from '../../pages/hr/LeaveManagement';
import { BenefitsManagement } from '../../pages/hr/BenefitsManagement';
import { DeductionsManagement } from '../../pages/hr/DeductionsManagement';
import { PayrollManagement } from '../../pages/hr/PayrollManagement';
import { ReportsDashboard } from '../../pages/hr/ReportsDashboard';
import { SystemSettings } from '../../pages/admin/SystemSettings';
import { DepartmentHeadDashboard } from '../../pages/department-head/DepartmentHeadDashboard';
import { DepartmentInfo } from '../../pages/department-head/DepartmentInfo';
import { DepartmentEmployees } from '../../pages/department-head/DepartmentEmployees';
import { DepartmentAttendance } from '../../pages/department-head/DepartmentAttendance';
import { RequestApprovals } from '../../pages/department-head/RequestApprovals';
import { PayrollReview } from '../../pages/department-head/PayrollReview';
import { EmployeeDashboard } from '../../pages/employee/EmployeeDashboard';
import { EmployeeProfile } from '../../pages/employee/EmployeeProfile';
import { EmployeeAttendance } from '../../pages/employee/EmployeeAttendance';
import { EmployeeLeave } from '../../pages/employee/EmployeeLeave';
import { EmployeeOvertime } from '../../pages/employee/EmployeeOvertime';
import { EmployeeTimeCorrections } from '../../pages/employee/EmployeeTimeCorrections';
import { EmployeePayroll } from '../../pages/employee/EmployeePayroll';

export const MainLayout: React.FC = () => {
  const { user } = useAuthStore();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Redirect based on user role
  const getDefaultRoute = () => {
    switch (user.role) {
      case 'hr':
        return '/hr/dashboard';
      case 'department_head':
        return '/dept-head/dashboard';
      case 'employee':
        return '/employee/dashboard';
      default:
        return '/dashboard';
    }
  };

  return (
    <div className="h-screen bg-backgroundPrimary overflow-hidden">
      <div className="flex h-full">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <TopBar />
          <main className="flex-1 p-6 overflow-y-auto">
            <Routes>
              {/* Default redirect based on role */}
              <Route path="/" element={<Navigate to={getDefaultRoute()} replace />} />
              <Route path="/dashboard" element={<Navigate to={getDefaultRoute()} replace />} />
              
              {/* Dashboard routes */}
              <Route path="/hr/dashboard" element={<Dashboard />} />
              <Route path="/dept-head/dashboard" element={<Dashboard />} />
              <Route path="/employee/dashboard" element={<Dashboard />} />
              
              {/* HR Management routes */}
              <Route path="/hr/departments" element={<DepartmentManagement />} />
              <Route path="/hr/employees" element={<EmployeeManagement />} />
              <Route path="/hr/department-heads" element={<DepartmentHeadManagement />} />
              <Route path="/hr/id-cards" element={<IDCardManagement />} />
              <Route path="/hr/attendance" element={<AttendanceManagement />} />
              <Route path="/hr/leave" element={<LeaveManagement />} />
              <Route path="/hr/benefits" element={<BenefitsManagement />} />
              <Route path="/hr/deductions" element={<DeductionsManagement />} />
              <Route path="/hr/payroll" element={<PayrollManagement />} />
              <Route path="/hr/reports" element={<ReportsDashboard />} />
              <Route path="/admin/settings" element={<SystemSettings />} />
              
              {/* Department Head routes */}
              <Route path="/dept-head/dashboard" element={<DepartmentHeadDashboard />} />
              <Route path="/dept-head/department" element={<DepartmentInfo />} />
              <Route path="/dept-head/employees" element={<DepartmentEmployees />} />
              <Route path="/dept-head/attendance" element={<DepartmentAttendance />} />
              <Route path="/dept-head/approvals" element={<RequestApprovals />} />
              <Route path="/dept-head/payroll" element={<PayrollReview />} />
              
              {/* Employee routes */}
              <Route path="/employee/dashboard" element={<EmployeeDashboard />} />
              <Route path="/employee/profile" element={<EmployeeProfile />} />
              <Route path="/employee/attendance" element={<EmployeeAttendance />} />
              <Route path="/employee/leave" element={<EmployeeLeave />} />
              <Route path="/employee/overtime" element={<EmployeeOvertime />} />
              <Route path="/employee/time-corrections" element={<EmployeeTimeCorrections />} />
              <Route path="/employee/payroll" element={<EmployeePayroll />} />
              
              {/* TODO: Add other routes as they are implemented */}
              <Route path="*" element={<div>Page not found</div>} />
            </Routes>
          </main>
        </div>
      </div>
    </div>
  );
};
