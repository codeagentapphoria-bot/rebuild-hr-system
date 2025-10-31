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
