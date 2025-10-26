import React from 'react';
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
      <div>
        <h1 className="text-2xl font-bold text-textPrimary">Dashboard</h1>
        <p className="text-textSecondary">
          Welcome to your HR Management System dashboard
        </p>
      </div>
      
      {getDashboardContent()}
    </div>
  );
};

const HRDashboard: React.FC = () => {
  const stats = [
    { label: 'Total Employees', value: '156', icon: Users, color: 'text-blue-600' },
    { label: 'Departments', value: '8', icon: Building, color: 'text-green-600' },
    { label: 'Active Today', value: '142', icon: Clock, color: 'text-purple-600' },
    { label: 'Leave Requests', value: '12', icon: Calendar, color: 'text-orange-600' },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => {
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
          <button className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Users className="h-5 w-5 text-buttonPrimary mr-3" />
            <span className="text-textPrimary">Add Employee</span>
          </button>
          <button className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Building className="h-5 w-5 text-buttonPrimary mr-3" />
            <span className="text-textPrimary">Create Department</span>
          </button>
          <button className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <DollarSign className="h-5 w-5 text-buttonPrimary mr-3" />
            <span className="text-textPrimary">Generate Payroll</span>
          </button>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-textPrimary mb-4">Recent Activity</h3>
        <div className="space-y-3">
          <div className="flex items-center p-3 bg-gray-50 rounded-lg">
            <CheckCircle className="h-5 w-5 text-green-600 mr-3" />
            <div>
              <p className="text-sm text-textPrimary">John Doe submitted a leave request</p>
              <p className="text-xs text-textSecondary">2 hours ago</p>
            </div>
          </div>
          <div className="flex items-center p-3 bg-gray-50 rounded-lg">
            <AlertCircle className="h-5 w-5 text-orange-600 mr-3" />
            <div>
              <p className="text-sm text-textPrimary">Payroll for December needs review</p>
              <p className="text-xs text-textSecondary">4 hours ago</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const DepartmentHeadDashboard: React.FC = () => {
  const stats = [
    { label: 'Department Employees', value: '24', icon: Users, color: 'text-blue-600' },
    { label: 'Present Today', value: '22', icon: Clock, color: 'text-green-600' },
    { label: 'Pending Approvals', value: '5', icon: AlertCircle, color: 'text-orange-600' },
    { label: 'Leave Requests', value: '3', icon: Calendar, color: 'text-purple-600' },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => {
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

      {/* Pending Approvals */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-textPrimary mb-4">Pending Approvals</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
            <div>
              <p className="text-sm font-medium text-textPrimary">Leave Request - Jane Smith</p>
              <p className="text-xs text-textSecondary">3 days vacation leave</p>
            </div>
            <button className="px-3 py-1 bg-buttonPrimary text-white text-sm rounded-md hover:bg-opacity-90">
              Review
            </button>
          </div>
          <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
            <div>
              <p className="text-sm font-medium text-textPrimary">Overtime Request - Mike Johnson</p>
              <p className="text-xs text-textSecondary">2 hours overtime</p>
            </div>
            <button className="px-3 py-1 bg-buttonPrimary text-white text-sm rounded-md hover:bg-opacity-90">
              Review
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const EmployeeDashboard: React.FC = () => {
  const stats = [
    { label: 'Hours Worked Today', value: '7.5', icon: Clock, color: 'text-blue-600' },
    { label: 'Leave Balance', value: '15 days', icon: Calendar, color: 'text-green-600' },
    { label: 'Pending Requests', value: '2', icon: AlertCircle, color: 'text-orange-600' },
    { label: 'Next Payroll', value: 'Jan 15', icon: DollarSign, color: 'text-purple-600' },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => {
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
          <button className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Clock className="h-5 w-5 text-buttonPrimary mr-3" />
            <span className="text-textPrimary">Clock In/Out</span>
          </button>
          <button className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Calendar className="h-5 w-5 text-buttonPrimary mr-3" />
            <span className="text-textPrimary">Request Leave</span>
          </button>
          <button className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <DollarSign className="h-5 w-5 text-buttonPrimary mr-3" />
            <span className="text-textPrimary">View Payroll</span>
          </button>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-textPrimary mb-4">Recent Activity</h3>
        <div className="space-y-3">
          <div className="flex items-center p-3 bg-gray-50 rounded-lg">
            <CheckCircle className="h-5 w-5 text-green-600 mr-3" />
            <div>
              <p className="text-sm text-textPrimary">Clocked in at 8:00 AM</p>
              <p className="text-xs text-textSecondary">Today</p>
            </div>
          </div>
          <div className="flex items-center p-3 bg-gray-50 rounded-lg">
            <AlertCircle className="h-5 w-5 text-orange-600 mr-3" />
            <div>
              <p className="text-sm text-textPrimary">Leave request pending approval</p>
              <p className="text-xs text-textSecondary">2 days ago</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
