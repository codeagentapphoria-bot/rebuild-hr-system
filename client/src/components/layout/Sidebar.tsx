import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Home, 
  Building, 
  Users, 
  Gift, 
  CreditCard, 
  Calendar, 
  Clock, 
  DollarSign,
  User,
  CheckCircle,
  Edit,
  QrCode,
  Crown
} from 'lucide-react';
import { useAuthStore } from '../../store/auth';
import { cn } from '../../utils/cn';

interface NavigationItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: string[];
}

const navigationItems: NavigationItem[] = [
  // HR Navigation
  {
    path: '/hr/dashboard',
    label: 'Dashboard',
    icon: Home,
    roles: ['hr'],
  },
  {
    path: '/hr/departments',
    label: 'Departments',
    icon: Building,
    roles: ['hr'],
  },
  {
    path: '/hr/employees',
    label: 'Employees',
    icon: Users,
    roles: ['hr'],
  },
  {
    path: '/hr/department-heads',
    label: 'Department Heads',
    icon: Crown,
    roles: ['hr'],
  },
  {
    path: '/hr/id-cards',
    label: 'ID Cards',
    icon: QrCode,
    roles: ['hr'],
  },
  {
    path: '/hr/benefits',
    label: 'Benefits',
    icon: Gift,
    roles: ['hr'],
  },
  {
    path: '/hr/deductions',
    label: 'Deductions',
    icon: CreditCard,
    roles: ['hr'],
  },
  {
    path: '/hr/leave',
    label: 'Leave Management',
    icon: Calendar,
    roles: ['hr'],
  },
  {
    path: '/hr/attendance',
    label: 'Attendance',
    icon: Clock,
    roles: ['hr'],
  },
  {
    path: '/hr/payroll',
    label: 'Payroll',
    icon: DollarSign,
    roles: ['hr'],
  },
  
  // Department Head Navigation
  {
    path: '/dept-head/dashboard',
    label: 'Dashboard',
    icon: Home,
    roles: ['department_head'],
  },
  {
    path: '/dept-head/department',
    label: 'My Department',
    icon: Building,
    roles: ['department_head'],
  },
  {
    path: '/dept-head/employees',
    label: 'Employees',
    icon: Users,
    roles: ['department_head'],
  },
  {
    path: '/dept-head/attendance',
    label: 'Attendance',
    icon: Clock,
    roles: ['department_head'],
  },
  {
    path: '/dept-head/approvals',
    label: 'Approvals',
    icon: CheckCircle,
    roles: ['department_head'],
  },
  {
    path: '/dept-head/payroll',
    label: 'Payroll Review',
    icon: DollarSign,
    roles: ['department_head'],
  },
  
  // Employee Navigation
  {
    path: '/employee/dashboard',
    label: 'Dashboard',
    icon: Home,
    roles: ['employee'],
  },
  {
    path: '/employee/profile',
    label: 'My Profile',
    icon: User,
    roles: ['employee'],
  },
  {
    path: '/employee/attendance',
    label: 'Attendance',
    icon: Clock,
    roles: ['employee'],
  },
  {
    path: '/employee/leave',
    label: 'Leave',
    icon: Calendar,
    roles: ['employee'],
  },
  {
    path: '/employee/overtime',
    label: 'Overtime',
    icon: Clock,
    roles: ['employee'],
  },
  {
    path: '/employee/time-corrections',
    label: 'Time Corrections',
    icon: Edit,
    roles: ['employee'],
  },
  {
    path: '/employee/payroll',
    label: 'Payroll',
    icon: DollarSign,
    roles: ['employee'],
  },
];

export const Sidebar: React.FC = () => {
  const { user } = useAuthStore();
  const location = useLocation();

  if (!user) return null;

  // Filter navigation items based on user role
  const userNavigationItems = navigationItems.filter(item =>
    item.roles.includes(user.role)
  );

  return (
    <div className="w-64 h-screen bg-white shadow-lg flex flex-col">
      <div className="p-6">
        <h1 className="text-xl font-bold text-textPrimary">
          HR Management
        </h1>
        <p className="text-sm text-textSecondary mt-1">
          {user.role === 'hr' && 'Human Resources'}
          {user.role === 'department_head' && 'Department Head'}
          {user.role === 'employee' && 'Employee Portal'}
        </p>
      </div>
      
      <nav className="flex-1 overflow-y-auto">
        <div className="px-3 space-y-1 pb-6">
          {userNavigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  'group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors',
                  isActive
                    ? 'bg-buttonPrimary text-white'
                    : 'text-textSecondary hover:bg-gray-100 hover:text-textPrimary'
                )}
              >
                <Icon
                  className={cn(
                    'mr-3 h-5 w-5 flex-shrink-0',
                    isActive ? 'text-white' : 'text-textSecondary group-hover:text-textPrimary'
                  )}
                />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
