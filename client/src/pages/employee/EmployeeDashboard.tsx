import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Clock, 
  Calendar, 
  TrendingUp, 
  AlertCircle, 
  CheckCircle, 
  Calendar as CalendarIcon,
  Clock as ClockIcon,
  User,
  FileText
} from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { api } from '../../services/api';

export const EmployeeDashboard: React.FC = () => {
  // Fetch dashboard data
  const { data: dashboardData, isLoading, error } = useQuery({
    queryKey: ['employee-dashboard'],
    queryFn: () => api.employee.getDashboardData(),
  });

  const { data: attendanceSummary } = useQuery({
    queryKey: ['employee-attendance-summary'],
    queryFn: () => api.employee.getAttendanceSummary(),
  });

  // Debug logging
  console.log('attendanceSummary:', attendanceSummary);
  console.log('attendanceSummary?.data:', attendanceSummary?.data);
  console.log('attendanceSummary?.data?.data:', attendanceSummary?.data?.data);
  console.log('recent_attendance:', attendanceSummary?.data?.data?.recent_attendance);

  const { data: leaveBalance } = useQuery({
    queryKey: ['employee-leave-balance'],
    queryFn: () => api.employee.getLeaveBalance(),
  });

  // Debug leave balance
  console.log('leaveBalance:', leaveBalance);
  console.log('leaveBalance?.data:', leaveBalance?.data);
  console.log('leaveBalance?.data?.data:', leaveBalance?.data?.data);
  console.log('leaveBalance?.data?.data?.balances:', leaveBalance?.data?.data?.balances);

  const { data: pendingRequests } = useQuery({
    queryKey: ['employee-pending-requests'],
    queryFn: () => api.employee.getPendingRequests(),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-textSecondary">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    const errorMessage = (error as any)?.response?.data?.error?.message || 'Failed to load your dashboard data';
    const statusCode = (error as any)?.response?.status;
    
    console.error('Dashboard error:', error);
    
    return (
      <Alert variant="error" title="Error Loading Dashboard">
        <div>
          <p>{errorMessage}</p>
          {statusCode === 403 && (
            <p className="text-sm mt-2">
              You don't have permission to access employee data. Please contact HR if this is an error.
            </p>
          )}
        </div>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-textPrimary">Employee Dashboard</h1>
        <p className="text-textSecondary mt-1">Welcome back! Here's your overview.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Attendance */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-textPrimary">Recent Attendance</h3>
          </div>
          {!attendanceSummary?.data?.data?.recent_attendance || attendanceSummary?.data?.data?.recent_attendance?.length === 0 ? (
            <div className="text-center py-8">
              <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-textSecondary">No recent attendance records</p>
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto">
              <div className="divide-y divide-gray-200">
                {attendanceSummary?.data?.data?.recent_attendance?.slice(0, 5).map((record: any, index: number) => (
                  <div key={index} className="px-6 py-5 hover:bg-gray-50 transition-colors">
                    {/* Date and Status Header */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                          <Calendar className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-semibold text-textPrimary">
                            {new Date(record.date).toLocaleDateString('en-US', { 
                              weekday: 'long', 
                              month: 'long', 
                              day: 'numeric',
                              year: 'numeric'
                            })}
                          </p>
                        </div>
                      </div>
                      <span className={`text-xs font-semibold px-3 py-1.5 rounded-full ${
                        record.status === 'present' ? 'bg-green-100 text-green-800' :
                        record.status === 'late' ? 'bg-yellow-100 text-yellow-800' :
                        record.status === 'half_day' ? 'bg-blue-100 text-blue-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {record.status?.charAt(0).toUpperCase() + record.status?.slice(1) || 'N/A'}
                      </span>
                    </div>
                    
                    {/* Sessions Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Morning Session */}
                      <div className="bg-gray-50 rounded-lg p-4">
                        <p className="text-xs font-semibold text-textSecondary uppercase tracking-wide mb-3">Morning Session</p>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-textSecondary">Clock In:</span>
                            <span className="font-semibold text-sm text-textPrimary">
                              {record.morning_login_time ? new Date(`2000-01-01T${record.morning_login_time}`).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : '-'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-textSecondary">Clock Out:</span>
                            <span className="font-semibold text-sm text-textPrimary">
                              {record.morning_logout_time ? new Date(`2000-01-01T${record.morning_logout_time}`).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : '-'}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      {/* Afternoon Session */}
                      <div className="bg-gray-50 rounded-lg p-4">
                        <p className="text-xs font-semibold text-textSecondary uppercase tracking-wide mb-3">Afternoon Session</p>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-textSecondary">Clock In:</span>
                            <span className="font-semibold text-sm text-textPrimary">
                              {record.afternoon_login_time ? new Date(`2000-01-01T${record.afternoon_login_time}`).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : '-'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-textSecondary">Clock Out:</span>
                            <span className="font-semibold text-sm text-textPrimary">
                              {record.afternoon_logout_time ? new Date(`2000-01-01T${record.afternoon_logout_time}`).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : '-'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Total Hours */}
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-textSecondary">Total Hours Worked:</span>
                        <span className="text-lg font-bold text-primary">
                          {record.total_hours_worked || 0} hrs
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Leave Balance Breakdown */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-textPrimary mb-4">Leave Balance</h3>
          {leaveBalance?.data?.data?.balances && leaveBalance.data.data.balances.length > 0 ? (
            <div className="space-y-4">
              {leaveBalance.data.data.balances.map((balance: any, index: number) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-textSecondary">{balance.leave_type_name}</span>
                  <span className="font-medium text-textPrimary">
                    {balance.is_unlimited ? 'Unlimited' : `${balance.remaining_days || 0} days`}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-textSecondary">No leave balance information</p>
            </div>
          )}
        </div>
      </div>

      {/* Pending Requests */}
      {pendingRequests?.data && pendingRequests.data.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-textPrimary mb-4">Pending Requests</h3>
          <div className="space-y-3">
            {pendingRequests.data.slice(0, 3).map((request: any, index: number) => (
              <div key={index} className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                <div className="flex items-center gap-3">
                  <AlertCircle className="h-4 w-4 text-yellow-600" />
                  <div>
                    <p className="font-medium text-textPrimary">{request.type}</p>
                    <p className="text-sm text-textSecondary">
                      Submitted: {new Date(request.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
                  Pending
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-textPrimary mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button
            variant="outline"
            className="flex items-center gap-2 h-12"
            onClick={() => window.location.href = '/employee/leave'}
          >
            <CalendarIcon className="h-4 w-4" />
            Request Leave
          </Button>
          <Button
            variant="outline"
            className="flex items-center gap-2 h-12"
            onClick={() => window.location.href = '/employee/overtime'}
          >
            <ClockIcon className="h-4 w-4" />
            Request Overtime
          </Button>
          <Button
            variant="outline"
            className="flex items-center gap-2 h-12"
            onClick={() => window.location.href = '/employee/time-corrections'}
          >
            <FileText className="h-4 w-4" />
            Time Correction
          </Button>
        </div>
      </div>

      {/* Recent Activities */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-textPrimary mb-4">Recent Activities</h3>
        <div className="space-y-3">
          {dashboardData?.data?.recent_activities?.length === 0 ? (
            <div className="text-center py-8">
              <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-textSecondary">No recent activities</p>
            </div>
          ) : (
            dashboardData?.data?.recent_activities?.slice(0, 5).map((activity: any, index: number) => (
              <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="p-2 bg-blue-100 rounded-full">
                  <Clock className="h-4 w-4 text-blue-600" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-textPrimary">{activity.description}</p>
                  <p className="text-sm text-textSecondary">
                    {new Date(activity.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
