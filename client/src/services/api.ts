import axios from 'axios';
import type { AxiosInstance, AxiosResponse } from 'axios';

// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      const errorCode = error.response?.data?.error?.code;
      const url = error.config?.url;
      
      // Don't logout for login endpoint errors - let them be handled by the login component
      if (url?.includes('/auth/login')) {
        return Promise.reject(error);
      }
      
      // Only logout for authentication-related 401s, not for missing permissions
      if (errorCode === 'UNAUTHORIZED' || errorCode === 'TOKEN_EXPIRED' || errorCode === 'INVALID_TOKEN') {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      } else {
        
      }
    }
    return Promise.reject(error);
  }
);

// API Methods
export const api = {
  // Auth endpoints
  auth: {
    login: (data: { email: string; password: string }) =>
      apiClient.post('/auth/login', data),
    logout: () => apiClient.post('/auth/logout'),
    getProfile: () => apiClient.get('/auth/profile'),
    updateProfile: (data: any) => apiClient.put('/auth/profile', data),
    changePassword: (data: { currentPassword: string; newPassword: string }) => 
      apiClient.put('/auth/change-password', data),
    register: (data: any) => apiClient.post('/auth/register', data),
    requestPasswordReset: (email: string) =>
      apiClient.post('/auth/password-reset', { email }),
    resetPassword: (token: string, password: string) =>
      apiClient.post('/auth/password-reset/confirm', { token, password }),
    setupPassword: (token: string, password: string) =>
      apiClient.post('/auth/setup-password', { token, password }),
  },

  // Department endpoints
  departments: {
    getAll: () => apiClient.get('/departments'),
    getById: (id: string) => apiClient.get(`/departments/${id}`),
    create: (data: any) => apiClient.post('/departments', data),
    update: (id: string, data: any) => apiClient.put(`/departments/${id}`, data),
    delete: (id: string) => apiClient.delete(`/departments/${id}`),
    bulkImportOrganization: (payload: { departments: any[]; departmentHeads: any[]; employees: any[] }) =>
      apiClient.post('/departments/bulk-import-organization', payload),
  },

  // Employee endpoints
  employees: {
    getAll: () => apiClient.get('/employees'),
    getById: (id: string) => apiClient.get(`/employees/${id}`),
    getMe: () => apiClient.get('/auth/profile'),
    create: (data: any) => apiClient.post('/employees', data),
    bulkImport: (employees: any[]) => apiClient.post('/employees/bulk-import', { employees }),
    update: (id: string, data: any) => apiClient.put(`/employees/${id}`, data),
    delete: (id: string) => apiClient.delete(`/employees/${id}`),
    hardDelete: (id: string) => apiClient.delete(`/employees/${id}/permanent`),
    reactivate: (id: string) => apiClient.patch(`/employees/${id}/reactivate`),
    getByDepartment: (departmentId: string) =>
      apiClient.get(`/employees/department/${departmentId}`),
  },

  // Department Head endpoints
  departmentHeads: {
    getAll: () => apiClient.get('/department-heads'),
    getById: (id: string) => apiClient.get(`/department-heads/${id}`),
    create: (data: any) => apiClient.post('/department-heads', data),
    bulkImport: (departmentHeads: any[]) => apiClient.post('/department-heads/bulk-import', { departmentHeads }),
    update: (id: string, data: any) => apiClient.put(`/department-heads/${id}`, data),
    delete: (id: string) => apiClient.delete(`/department-heads/${id}`), // Soft delete
    hardDelete: (id: string) => apiClient.delete(`/department-heads/${id}/permanent`), // Hard delete
    reactivate: (id: string) => apiClient.patch(`/department-heads/${id}/reactivate`), // Reactivate
    getByDepartment: (departmentId: string) =>
      apiClient.get(`/department-heads/department/${departmentId}`),
  },

  // Attendance endpoints
  attendance: {
    getRecords: (params?: any) => apiClient.get('/attendance', { params }),
    getMyRecords: () => apiClient.get('/employees/attendance-history'),
    clockIn: (data: any) => apiClient.post('/attendance/clock-in', data),
    clockOut: (data: any) => apiClient.post('/attendance/clock-out', data),
    kioskAttendance: (data: any, kioskKey?: string) => {
      const config = kioskKey
        ? { params: { kiosk_key: kioskKey }, headers: { 'X-Kiosk-Key': kioskKey } }
        : undefined;
      return apiClient.post('/attendance/kiosk/attendance', data, config);
    },
    update: (id: string, data: any) => apiClient.put(`/attendance/${id}`, data),
    getByDate: (date: string) => apiClient.get(`/attendance/date/${date}`),
  },

  // Leave endpoints
  leave: {
    getTypes: () => apiClient.get('/leave-types'),
    getRequests: (params?: any) => apiClient.get('/leave-requests', { params }),
    getMyRequests: () => apiClient.get('/leave-requests/my'),
    createRequest: (data: any) => apiClient.post('/leave-requests', data),
    updateRequest: (id: string, data: any) => apiClient.put(`/leave-requests/${id}`, data),
    cancelRequest: (id: string) => apiClient.delete(`/leave-requests/${id}`),
    approveRequest: (id: string, data: any) =>
      apiClient.put(`/leave-requests/${id}/approve`, data),
    denyRequest: (id: string, data: any) =>
      apiClient.put(`/leave-requests/${id}/deny`, data),
    approveByHR: (id: string, data: any) =>
      apiClient.post(`/leave-requests/${id}/approve/hr`, data),
    denyByHR: (id: string, data: any) =>
      apiClient.post(`/leave-requests/${id}/deny/hr`, data),
  },

  // Leave Type Management endpoints (HR only)
  leaveTypes: {
    getAll: () => apiClient.get('/leave-types'),
    getById: (id: string) => apiClient.get(`/leave-types/${id}`),
    getByGender: (gender: string) => apiClient.get(`/leave-types/gender?gender=${gender}`),
    create: (data: any) => apiClient.post('/leave-types', data),
    update: (id: string, data: any) => apiClient.put(`/leave-types/${id}`, data),
    delete: (id: string) => apiClient.delete(`/leave-types/${id}`),
  },

  // Leave Balance Management endpoints (HR only)
  leaveBalances: {
    getAll: () => apiClient.get('/employee-leave-balances'),
    getByUser: (userId: string) => apiClient.get(`/employee-leave-balances/user/${userId}`),
    getById: (id: string) => apiClient.get(`/employee-leave-balances/${id}`),
    create: (data: any) => apiClient.post('/employee-leave-balances', data),
    update: (id: string, data: any) => apiClient.put(`/employee-leave-balances/${id}`, data),
    initialize: (data: any) => apiClient.post('/employee-leave-balances/initialize', data),
    softDelete: (id: string, data?: any) => apiClient.delete(`/employee-leave-balances/${id}`, { data }),
    hardDelete: (id: string) => apiClient.delete(`/employee-leave-balances/${id}/permanent`),
    reactivate: (id: string) => apiClient.patch(`/employee-leave-balances/${id}/reactivate`),
  },

  // Benefits endpoints
  benefits: {
    getTypes: () => apiClient.get('/benefit-types'),
    createType: (data: any) => apiClient.post('/benefit-types', data),
    updateType: (id: string, data: any) => apiClient.put(`/benefit-types/${id}`, data),
    deleteType: (id: string) => apiClient.delete(`/benefit-types/${id}`),
    getAllAssignments: () => apiClient.get('/employee-benefits'),
    getEmployeeBenefits: (userId: string) =>
      apiClient.get(`/employee-benefits?user_id=${userId}`),
    assignBenefit: (data: any) => apiClient.post('/employee-benefits', data),
    updateAssignment: (id: string, data: any) => apiClient.put(`/employee-benefits/${id}`, data),
    removeBenefit: (id: string) => apiClient.delete(`/employee-benefits/${id}`), // Soft delete
    hardDeleteAssignment: (id: string) => apiClient.delete(`/employee-benefits/${id}/permanent`), // Hard delete
    reactivateAssignment: (id: string) => apiClient.patch(`/employee-benefits/${id}/reactivate`), // Reactivate
    initializeAllAssignments: () => apiClient.post('/employee-benefits/initialize-all'),
  },

  // Benefit Categories endpoints
  benefitCategories: {
    getAll: () => apiClient.get('/benefit-categories'),
    getById: (id: string) => apiClient.get(`/benefit-categories/${id}`),
    create: (data: any) => apiClient.post('/benefit-categories', data),
    update: (id: string, data: any) => apiClient.put(`/benefit-categories/${id}`, data),
    delete: (id: string) => apiClient.delete(`/benefit-categories/${id}`),
  },

  // Deductions endpoints
  deductions: {
    getTypes: () => apiClient.get('/deduction-types'),
    createType: (data: any) => apiClient.post('/deduction-types', data),
    updateType: (id: string, data: any) => apiClient.put(`/deduction-types/${id}`, data),
    deleteType: (id: string) => apiClient.delete(`/deduction-types/${id}`),
    getAllAssignments: () => apiClient.get('/employee-deductions'),
    getEmployeeDeductions: (userId: string) =>
      apiClient.get(`/employee-deductions/user/${userId}`),
    assignDeduction: (data: any) => apiClient.post('/employee-deductions', data),
    updateAssignment: (id: string, data: any) => apiClient.put(`/employee-deductions/${id}`, data),
    removeDeduction: (id: string) => apiClient.delete(`/employee-deductions/${id}`), // Soft delete
    hardDeleteAssignment: (id: string) => apiClient.delete(`/employee-deductions/${id}/permanent`), // Hard delete
    reactivateAssignment: (id: string) => apiClient.patch(`/employee-deductions/${id}/reactivate`), // Reactivate
    bulkImportAssignments: (deductions: any[]) => apiClient.post('/employee-deductions/bulk-import', { deductions }),
  },

  // Deduction Categories endpoints
  deductionCategories: {
    getAll: () => apiClient.get('/deduction-categories'),
    getById: (id: string) => apiClient.get(`/deduction-categories/${id}`),
    create: (data: any) => apiClient.post('/deduction-categories', data),
    update: (id: string, data: any) => apiClient.put(`/deduction-categories/${id}`, data),
    delete: (id: string) => apiClient.delete(`/deduction-categories/${id}`),
  },

  // Payroll endpoints
  payroll: {
    getPeriods: () => apiClient.get('/payroll/periods'),
    createPeriod: (data: any) => apiClient.post('/payroll/periods', data),
    updatePeriod: (id: string, data: any) => apiClient.put(`/payroll/periods/${id}`, data),
    getRecords: (params?: any) => {
      if (params?.period_id) {
        return apiClient.get(`/payroll/records/period/${params.period_id}`);
      }
      return apiClient.get('/payroll/records', { params });
    },
    getMyRecords: () => apiClient.get('/payroll/records/me'),
    generatePayroll: (data: { period_name: string; start_date: string; end_date: string; created_by: string }) =>
      apiClient.post('/payroll/generate', data),
    triggerPayrollGeneration: () => apiClient.post('/payroll/generate/trigger'),
    approvePayroll: (id: string, data: any) => apiClient.put(`/payroll/records/${id}/approve`, data),
    distributePayroll: (id: string) => apiClient.put(`/payroll/records/${id}/distribute`),
    reprocessPeriod: (periodId: string) => apiClient.post(`/payroll/reprocess/${periodId}`),
    sendForReview: (periodId: string) => apiClient.post(`/payroll/send-for-review/${periodId}`),
    getDepartmentApprovalStatus: (periodId: string) => apiClient.get(`/payroll/department-approval-status/${periodId}`),
    approvePeriod: (periodId: string) => apiClient.post(`/payroll/approve/${periodId}`),
    distributePeriod: (periodId: string) => apiClient.post(`/payroll/distribute/${periodId}`),
    completePeriod: (periodId: string) => apiClient.post(`/payroll/complete/${periodId}`),
    downloadPeriodPDF: (periodId: string) => apiClient.get(`/payroll/periods/${periodId}/download`, { 
      responseType: 'blob' 
    }),
    downloadRecordPDF: (recordId: string) => apiClient.get(`/payroll/records/${recordId}/paystub.pdf`, {
      responseType: 'blob'
    }),
    getRecordBenefits: (recordId: string) => apiClient.get(`/payroll/records/${recordId}/benefits`),
    getRecordDeductions: (recordId: string) => apiClient.get(`/payroll/records/${recordId}/deductions`),
    getPayrollBenefits: (recordId: string) => apiClient.get(`/payroll/records/${recordId}/benefits`),
    getPayrollDeductions: (recordId: string) => apiClient.get(`/payroll/records/${recordId}/deductions`),
    getLeaveSummary: (recordId: string) => apiClient.get(`/payroll/records/${recordId}/leave-summary`),
  },

  // Reports endpoints
  reports: {
    getDashboardStats: () => apiClient.get('/reports/dashboard-stats'),
    generateReport: (data: any) => apiClient.post('/reports/generate', data),
    exportReport: (reportId: string, format: string) => 
      apiClient.get(`/reports/${reportId}/export/${format}`),
  },

  // Department Head endpoints
  departmentHead: {
    getDepartmentStats: () => apiClient.get('/department-head/stats'),
    getDepartmentInfo: () => apiClient.get('/department-head/department-info'),
    getDepartmentEmployees: () => apiClient.get('/department-head/employees'),
    getDepartmentAttendance: (params: any) => apiClient.get('/department-head/attendance', { params }),
    getPendingApprovals: () => apiClient.get('/department-head/pending-approvals'),
    getRecentActivities: () => apiClient.get('/department-head/recent-activities'),
    getPendingRequests: (type: string) => apiClient.get(`/department-head/pending-requests/${type}`),
    approveLeaveRequest: (id: string, data: any) => apiClient.put(`/department-head/requests/leave/${id}/approve`, data),
    denyLeaveRequest: (id: string, data: any) => apiClient.put(`/department-head/requests/leave/${id}/deny`, data),
    approveOvertimeRequest: (id: string, data: any) => apiClient.put(`/department-head/requests/overtime/${id}/approve`, data),
    denyOvertimeRequest: (id: string, data: any) => apiClient.put(`/department-head/requests/overtime/${id}/deny`, data),
    approveTimeCorrectionRequest: (id: string, data: any) => apiClient.put(`/time-corrections/${id}`, data),
    denyTimeCorrectionRequest: (id: string, data: any) => apiClient.put(`/time-corrections/${id}`, data),
    getPayrollPeriods: () => apiClient.get('/department-head/payroll-periods'),
    getApprovedPayrollPeriods: () => apiClient.get('/department-head/payroll-periods/approved'),
    getDepartmentPayroll: (params: any) => apiClient.get('/department-head/payroll', { params }),
    approvePayroll: (data: any) => apiClient.put('/department-head/payroll/approve', data),
    requestHRReview: (data: any) => apiClient.put('/department-head/payroll/request-hr-review', data),
  },

  // Employee endpoints
  employee: {
    getDashboardData: () => apiClient.get('/employees/dashboard'),
    getAttendanceSummary: () => apiClient.get('/employees/attendance-summary'),
    getLeaveBalance: () => apiClient.get('/employees/leave-balance'),
    getPendingRequests: () => apiClient.get('/employees/pending-requests'),
    getOvertimeRequests: () => apiClient.get('/overtime/my'),
    getOvertimeHistory: () => apiClient.get('/overtime/my'),
    submitOvertimeRequest: (data: any) => apiClient.post('/overtime', data),
    updateOvertimeRequest: (id: string, data: any) => apiClient.put(`/overtime/${id}`, data),
    cancelOvertimeRequest: (id: string) => apiClient.delete(`/employees/overtime-requests/${id}`),
    getTimeCorrections: () => apiClient.get('/employees/time-corrections'),
    submitTimeCorrectionRequest: (data: any) => apiClient.post('/employees/time-corrections', data),
    clockIn: () => apiClient.post('/employees/clock-in'),
    clockOut: () => apiClient.post('/employees/clock-out'),
    getAttendanceHistory: (params: any) => apiClient.get('/employees/attendance-history', { params }),
    getPayrollRecords: () => apiClient.get('/employees/payroll-records'),
    getPayrollSummary: () => apiClient.get('/employees/payroll-summary'),
    downloadPaystub: (recordId: string) => apiClient.get(`/employees/payroll-records/${recordId}/download`, { responseType: 'blob' }),
  },

  // ID Card endpoints
  idCards: {
    getAll: () => apiClient.get('/id-cards'),
    getByEmployeeId: (employeeId: string) => apiClient.get(`/id-cards/employee/${employeeId}`),
    generate: (employeeId: string) => apiClient.post(`/id-cards/generate/${employeeId}`),
    generateBulk: (employeeIds: string[]) => apiClient.post('/id-cards/generate/bulk', { employeeIds }),
    deactivate: (employeeId: string) => apiClient.patch(`/id-cards/deactivate/${employeeId}`),
    download: (employeeId: string) => apiClient.get(`/id-cards/download/${employeeId}`, { responseType: 'blob' }),
    preview: (employeeId: string) => apiClient.get(`/id-cards/preview/${employeeId}`),
  },

  // Notification endpoints
  notifications: {
    getAll: (params?: { limit?: number; offset?: number; unread_only?: boolean }) =>
      apiClient.get('/notifications', { params }),
    getUnreadCount: () => apiClient.get('/notifications/unread-count'),
    markAsRead: (notificationId: string) => apiClient.patch(`/notifications/${notificationId}/read`),
    markAllAsRead: () => apiClient.patch('/notifications/mark-all-read'),
    delete: (notificationId: string) => apiClient.delete(`/notifications/${notificationId}`),
    // Admin endpoints
    create: (data: any) => apiClient.post('/notifications', data),
    createBulk: (data: any) => apiClient.post('/notifications/bulk', data),
    notifyDepartmentHeads: (data: any) => apiClient.post('/notifications/notify-department-heads', data),
    notifyHRUsers: (data: any) => apiClient.post('/notifications/notify-hr-users', data),
  },
  
  // Kiosk management endpoints (HR only)
  kiosks: {
    getAll: () => apiClient.get('/kiosks'),
    getById: (id: string) => apiClient.get(`/kiosks/${id}`),
    create: (data: { name: string; location?: string }) => apiClient.post('/kiosks', data),
    update: (id: string, data: { name?: string; location?: string; is_active?: boolean }) => apiClient.put(`/kiosks/${id}`, data),
    remove: (id: string) => apiClient.delete(`/kiosks/${id}`),
    regenerateKey: (id: string) => apiClient.post(`/kiosks/${id}/regenerate-key`),
  },
};

export default apiClient;
