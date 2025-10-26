import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
import { 
  Users, 
  Building, 
  Clock, 
  Calendar, 
  DollarSign,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { Alert } from '../components/ui/Alert';
import { api } from '../services/api';
import { EmployeeDashboard } from './employee/EmployeeDashboard';
import { DepartmentHeadDashboard } from './department-head/DepartmentHeadDashboard';

export const Dashboard: React.FC = () => {
  const { user } = useAuthStore();

  if (!user) return null;

  const getDashboardContent = () => {
    switch (user.role) {
      case 'hr':
        return <HRDashboard />;
      case 'department_head':
        return <DepartmentHeadDashboard />;
      case 'employee':
        return <EmployeeDashboard />;
      default:
        return <div>Unknown role</div>;
    }
  };

  return (
    <div className="space-y-6">
      {getDashboardContent()}
    </div>
  );
};

const HRDashboard: React.FC = () => {
  const navigate = useNavigate();
  
  // Fetch dashboard statistics
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['hr-dashboard-stats'],
    queryFn: () => api.reports.getDashboardStats(),
    select: (response) => response.data?.data || response.data,
    staleTime: 30000, // Consider data fresh for 30 seconds
    gcTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="error" title="Error Loading Dashboard">
        Failed to load dashboard data. Please try again.
      </Alert>
    );
  }

  const statsData = [
    { 
      label: 'Total Employees', 
      value: stats?.total_employees || 0, 
      icon: Users, 
      color: 'text-blue-600' 
    },
    { 
      label: 'Departments', 
      value: stats?.total_departments || 0, 
      icon: Building, 
      color: 'text-green-600' 
    },
    { 
      label: 'Active Today', 
      value: stats?.active_today || 0, 
      icon: Clock, 
      color: 'text-purple-600' 
    },
    { 
      label: 'Pending Leave Requests', 
      value: stats?.pending_leave_requests || 0, 
      icon: Calendar, 
      color: 'text-orange-600' 
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-textPrimary">HR Dashboard</h1>
        <p className="text-textSecondary">Overview of system statistics and quick actions</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsData.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className={`p-2 rounded-md bg-gray-100 ${stat.color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-textSecondary">{stat.label}</p>
                  <p className="text-2xl font-bold text-textPrimary">{stat.value}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-textPrimary mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button
            variant="outline"
            onClick={() => navigate('/hr/employees/create')}
            className="flex items-center justify-start p-4 h-auto"
          >
            <Users className="h-5 w-5 text-buttonPrimary mr-3" />
            <span className="text-textPrimary">Add Employee</span>
          </Button>
          <Button
            variant="outline"
            onClick={() => navigate('/hr/departments')}
            className="flex items-center justify-start p-4 h-auto"
          >
            <Building className="h-5 w-5 text-buttonPrimary mr-3" />
            <span className="text-textPrimary">Manage Departments</span>
          </Button>
          <Button
            variant="outline"
            onClick={() => navigate('/hr/payroll')}
            className="flex items-center justify-start p-4 h-auto"
          >
            <DollarSign className="h-5 w-5 text-buttonPrimary mr-3" />
            <span className="text-textPrimary">Manage Payroll</span>
          </Button>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-textPrimary mb-4">Recent Activity</h3>
        <div className="space-y-3">
          {stats?.recent_activities && stats.recent_activities.length > 0 ? (
            stats.recent_activities.map((activity: any, index: number) => (
              <div key={index} className="flex items-center p-3 bg-gray-50 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600 mr-3" />
                <div>
                  <p className="text-sm text-textPrimary">{activity.description}</p>
                  <p className="text-xs text-textSecondary">{activity.timestamp}</p>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-4">
              <p className="text-textSecondary">No recent activity</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


