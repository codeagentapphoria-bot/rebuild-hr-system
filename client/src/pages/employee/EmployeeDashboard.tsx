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

  const { data: leaveBalance } = useQuery({
    queryKey: ['employee-leave-balance'],
    queryFn: () => api.employee.getLeaveBalance(),
  });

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
    return (
      <Alert variant="error" title="Error Loading Dashboard">
        Failed to load your dashboard data. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-textPrimary">Employee Dashboard</h1>
        <p className="text-textSecondary">Welcome back! Here's your personal overview.</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Today's Attendance */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-textSecondary">Today's Status</p>
              <p className="text-2xl font-bold text-textPrimary">
                {attendanceSummary?.data?.today_status || 'Not Clocked In'}
              </p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <Clock className="h-6 w-6 text-blue-600" />
            </div>
          </div>
          <p className="text-xs text-textSecondary mt-2">
            {attendanceSummary?.data?.today_hours || '0'} hours worked today
          </p>
        </div>

        {/* Monthly Hours */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-textSecondary">This Month</p>
              <p className="text-2xl font-bold text-textPrimary">
                {attendanceSummary?.data?.monthly_hours || 0}
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <TrendingUp className="h-6 w-6 text-green-600" />
            </div>
          </div>
          <p className="text-xs text-textSecondary mt-2">
            Total hours this month
          </p>
        </div>

        {/* Leave Balance */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-textSecondary">Leave Balance</p>
              <p className="text-2xl font-bold text-textPrimary">
                {leaveBalance?.data?.total_remaining || 0}
              </p>
            </div>
            <div className="p-3 bg-yellow-100 rounded-full">
              <Calendar className="h-6 w-6 text-yellow-600" />
            </div>
          </div>
          <p className="text-xs text-textSecondary mt-2">
            Days remaining
          </p>
        </div>

        {/* Pending Requests */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-textSecondary">Pending Requests</p>
              <p className="text-2xl font-bold text-textPrimary">
                {pendingRequests?.data?.length || 0}
              </p>
            </div>
            <div className="p-3 bg-orange-100 rounded-full">
              <AlertCircle className="h-6 w-6 text-orange-600" />
            </div>
          </div>
          <p className="text-xs text-textSecondary mt-2">
            Awaiting approval
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-textPrimary mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Button className="flex items-center gap-2 h-12">
            <ClockIcon className="h-4 w-4" />
            Clock In/Out
          </Button>
          <Button variant="outline" className="flex items-center gap-2 h-12">
            <CalendarIcon className="h-4 w-4" />
            Request Leave
          </Button>
          <Button variant="outline" className="flex items-center gap-2 h-12">
            <Clock className="h-4 w-4" />
            Request Overtime
          </Button>
          <Button variant="outline" className="flex items-center gap-2 h-12">
            <FileText className="h-4 w-4" />
            Time Correction
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Attendance */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-textPrimary mb-4">Recent Attendance</h3>
          {attendanceSummary?.data?.recent_attendance?.length === 0 ? (
            <div className="text-center py-8">
              <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-textSecondary">No recent attendance records</p>
            </div>
          ) : (
            <div className="space-y-3">
              {attendanceSummary?.data?.recent_attendance?.slice(0, 5).map((record: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <div>
                      <p className="font-medium text-textPrimary">
                        {new Date(record.date).toLocaleDateString()}
                      </p>
                      <p className="text-sm text-textSecondary">
                        {record.clock_in} - {record.clock_out || 'Not clocked out'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-medium text-green-600">
                      {record.hours_worked || 0}h
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Leave Balance Breakdown */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-textPrimary mb-4">Leave Balance</h3>
          {leaveBalance?.data ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-textSecondary">Vacation Leave</span>
                <span className="font-medium text-textPrimary">
                  {leaveBalance.data.vacation_remaining || 0} days
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-textSecondary">Sick Leave</span>
                <span className="font-medium text-textPrimary">
                  {leaveBalance.data.sick_remaining || 0} days
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-textSecondary">Emergency Leave</span>
                <span className="font-medium text-textPrimary">
                  {leaveBalance.data.emergency_remaining || 0} days
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-textSecondary">Maternity Leave</span>
                <span className="font-medium text-textPrimary">
                  {leaveBalance.data.maternity_remaining || 0} days
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-textSecondary">Paternity Leave</span>
                <span className="font-medium text-textPrimary">
                  {leaveBalance.data.paternity_remaining || 0} days
                </span>
              </div>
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
