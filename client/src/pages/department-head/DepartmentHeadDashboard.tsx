import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Users, Clock, CheckCircle, AlertCircle, TrendingUp } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { api } from '../../services/api';

export const DepartmentHeadDashboard: React.FC = () => {
  const navigate = useNavigate();
  
  // Fetch department statistics
  const { data: departmentStats, isLoading, error } = useQuery({
    queryKey: ['department-stats'],
    queryFn: () => api.departmentHead.getDepartmentStats(),
    select: (response) => response.data?.data || response.data,
    staleTime: 30000, // Consider data fresh for 30 seconds
    gcTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // Fetch pending approvals
  const { data: pendingApprovals, isLoading: approvalsLoading } = useQuery({
    queryKey: ['pending-approvals'],
    queryFn: () => api.departmentHead.getPendingApprovals(),
    select: (response) => response.data?.data || response.data,
    staleTime: 30000, // Consider data fresh for 30 seconds
    gcTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // Fetch recent activities
  const { data: recentActivities, isLoading: activitiesLoading } = useQuery({
    queryKey: ['recent-activities'],
    queryFn: () => api.departmentHead.getRecentActivities(),
    select: (response) => response.data?.data || response.data,
    staleTime: 60000, // Consider data fresh for 1 minute
    gcTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // Show error only if main stats fail to load
  if (error) {
    return (
      <Alert variant="error" title="Error Loading Dashboard">
        Failed to load dashboard data. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-textPrimary">Department Head Dashboard</h1>
        <p className="text-textSecondary">Manage your department and review pending approvals</p>
      </div>

      {/* Statistics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 rounded-md bg-blue-100 text-blue-600">
              <Users className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Department Employees</p>
              {isLoading ? (
                <LoadingSpinner size="sm" className="mt-1" />
              ) : (
                <p className="text-2xl font-bold text-textPrimary">{departmentStats?.total_employees || 0}</p>
              )}
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 rounded-md bg-green-100 text-green-600">
              <Clock className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Present Today</p>
              {isLoading ? (
                <LoadingSpinner size="sm" className="mt-1" />
              ) : (
                <p className="text-2xl font-bold text-textPrimary">{departmentStats?.present_today || departmentStats?.active_today || 0}</p>
              )}
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 rounded-md bg-orange-100 text-orange-600">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Pending Approvals</p>
              {isLoading ? (
                <LoadingSpinner size="sm" className="mt-1" />
              ) : (
                <p className="text-2xl font-bold text-textPrimary">
                  {(departmentStats?.pending_leave_requests || 0) + (departmentStats?.pending_overtime || 0)}
                </p>
              )}
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 rounded-md bg-purple-100 text-purple-600">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Attendance Rate</p>
              {isLoading ? (
                <LoadingSpinner size="sm" className="mt-1" />
              ) : (
                <p className="text-2xl font-bold text-textPrimary">{departmentStats?.attendance_rate || 0}%</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Approvals */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-textPrimary mb-4">Pending Approvals</h3>
          
          {approvalsLoading ? (
            <div className="flex items-center justify-center py-8">
              <LoadingSpinner size="sm" />
            </div>
          ) : (
            <>
              {pendingApprovals?.leaveRequests?.length > 0 && (
                <div className="mb-4">
                  <h4 className="font-medium text-textPrimary mb-2">Leave Requests ({pendingApprovals.leaveRequests.length})</h4>
              <div className="space-y-2">
                {pendingApprovals.leaveRequests.slice(0, 3).map((request: any) => (
                  <div key={request.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                    <div>
                      <p className="font-medium text-textPrimary">{request.employee_name}</p>
                      <p className="text-sm text-textSecondary">{request.leave_type} - {request.start_date}</p>
                    </div>
                    <Button size="sm" variant="outline">
                      Review
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {pendingApprovals?.overtimeRequests?.length > 0 && (
            <div className="mb-4">
              <h4 className="font-medium text-textPrimary mb-2">Overtime Requests ({pendingApprovals.overtimeRequests.length})</h4>
              <div className="space-y-2">
                {pendingApprovals.overtimeRequests.slice(0, 3).map((request: any) => (
                  <div key={request.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                    <div>
                      <p className="font-medium text-textPrimary">{request.employee_name}</p>
                      <p className="text-sm text-textSecondary">{request.date} - {request.hours} hours</p>
                    </div>
                    <Button size="sm" variant="outline">
                      Review
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {pendingApprovals?.timeCorrections?.length > 0 && (
            <div>
              <h4 className="font-medium text-textPrimary mb-2">Time Corrections ({pendingApprovals.timeCorrections.length})</h4>
              <div className="space-y-2">
                {pendingApprovals.timeCorrections.slice(0, 3).map((request: any) => (
                  <div key={request.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                    <div>
                      <p className="font-medium text-textPrimary">{request.employee_name}</p>
                      <p className="text-sm text-textSecondary">{request.date} - {request.correction_type}</p>
                    </div>
                    <Button size="sm" variant="outline">
                      Review
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

              {(!pendingApprovals?.leaveRequests?.length && !pendingApprovals?.overtimeRequests?.length && !pendingApprovals?.timeCorrections?.length) && (
                <div className="text-center py-8">
                  <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                  <p className="text-textSecondary">No pending approvals</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Recent Activities */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-textPrimary mb-4">Recent Activities</h3>
          
          {activitiesLoading ? (
            <div className="flex items-center justify-center py-8">
              <LoadingSpinner size="sm" />
            </div>
          ) : recentActivities?.length > 0 ? (
            <div className="space-y-3">
              {recentActivities.slice(0, 5).map((activity: any, index: number) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-md">
                  <div className="p-1 rounded-full bg-blue-100">
                    <Clock className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-textPrimary">{activity.title}</p>
                    <p className="text-xs text-textSecondary">{activity.description}</p>
                    <p className="text-xs text-textSecondary mt-1">{activity.timestamp}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-textSecondary">No recent activities</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-textPrimary mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button 
            className="flex items-center gap-2"
            onClick={() => navigate('/dept-head/department')}
          >
            <Users className="h-4 w-4" />
            View Department Employees
          </Button>
          <Button 
            variant="outline" 
            className="flex items-center gap-2"
            onClick={() => navigate('/dept-head/attendance')}
          >
            <Clock className="h-4 w-4" />
            Review Attendance
          </Button>
          <Button 
            variant="outline" 
            className="flex items-center gap-2"
            onClick={() => navigate('/dept-head/approvals')}
          >
            <CheckCircle className="h-4 w-4" />
            Approve Requests
          </Button>
        </div>
      </div>
    </div>
  );
};
