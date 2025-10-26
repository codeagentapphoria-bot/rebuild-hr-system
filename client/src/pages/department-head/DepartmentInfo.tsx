import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Building, Users, Clock, Calendar, TrendingUp, User, Mail, Phone, X } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { api } from '../../services/api';

export const DepartmentInfo: React.FC = () => {
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const navigate = useNavigate();
  // Fetch department information
  const { data: departmentInfo, isLoading, error } = useQuery({
    queryKey: ['department-info'],
    queryFn: () => api.departmentHead.getDepartmentInfo(),
  });

  // Fetch department employees
  const { data: employees } = useQuery({
    queryKey: ['department-employees'],
    queryFn: () => api.departmentHead.getDepartmentEmployees(),
  });

  // Fetch department statistics
  const { data: statistics } = useQuery({
    queryKey: ['department-statistics'],
    queryFn: () => api.departmentHead.getDepartmentStats(),
  });

  // Fetch employee details for profile
  const { data: employeeDetails } = useQuery({
    queryKey: ['employee-details', selectedEmployee?.id],
    queryFn: () => api.employees.getById(selectedEmployee?.id),
    enabled: !!selectedEmployee,
  });

  const handleViewProfile = (employee: any) => {
    setSelectedEmployee(employee);
    setShowProfileModal(true);
  };

  const handleViewAttendance = (employeeId: string) => {
    navigate(`/dept-head/attendance?employeeId=${employeeId}`);
  };

  // Debug logging
  console.log('Department Info:', departmentInfo);
  console.log('Department Info data:', departmentInfo?.data);
  console.log('Statistics:', statistics);
  console.log('Statistics data:', statistics?.data);
  console.log('Employees:', employees);
  console.log('Employees data:', employees?.data);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-textSecondary">Loading department information...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="error" title="Error Loading Department Information">
        Failed to load department information. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-textPrimary">My Department</h1>
        <p className="text-textSecondary">Department overview and employee management</p>
      </div>

      {/* Department Information */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-textPrimary flex items-center gap-2">
            <Building className="h-5 w-5" />
            Department Information
          </h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-lg font-medium text-textPrimary mb-4">Department Details</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-textSecondary">Department Name</label>
                <p className="text-textPrimary font-medium">{departmentInfo?.data?.data?.name || departmentInfo?.data?.name || 'Not specified'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-textSecondary">Description</label>
                <p className="text-textPrimary">{departmentInfo?.data?.data?.description || departmentInfo?.data?.description || 'No description provided'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-textSecondary">Department Head</label>
                <p className="text-textPrimary">{departmentInfo?.data?.data?.department_head || departmentInfo?.data?.department_head || 'Not assigned'}</p>
              </div>
            </div>
          </div>
          
          <div>
            <h3 className="text-lg font-medium text-textPrimary mb-4">Quick Stats</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Users className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-medium text-blue-900">Total Employees</span>
                </div>
                <p className="text-2xl font-bold text-blue-600">{statistics?.data?.data?.total_employees || statistics?.data?.total_employees || 0}</p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium text-green-900">Active Today</span>
                </div>
                <p className="text-2xl font-bold text-green-600">{statistics?.data?.data?.active_today || statistics?.data?.active_today || 0}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Department Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-textSecondary">Attendance Rate</p>
              <p className="text-2xl font-bold text-textPrimary">
                {statistics?.data?.data?.attendance_rate || statistics?.data?.attendance_rate || 0}%
              </p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <TrendingUp className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-textSecondary">Leave Requests</p>
              <p className="text-2xl font-bold text-textPrimary">
                {statistics?.data?.data?.pending_leave_requests || statistics?.data?.pending_leave_requests || 0}
              </p>
            </div>
            <div className="p-3 bg-yellow-100 rounded-full">
              <Calendar className="h-6 w-6 text-yellow-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-textSecondary">Overtime Requests</p>
              <p className="text-2xl font-bold text-textPrimary">
                {statistics?.data?.data?.pending_overtime_requests || statistics?.data?.pending_overtime_requests || 0}
              </p>
            </div>
            <div className="p-3 bg-orange-100 rounded-full">
              <Clock className="h-6 w-6 text-orange-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Department Employees */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-textPrimary">Department Employees</h3>
          <p className="text-textSecondary">All employees in your department</p>
        </div>
        
        {!employees?.data?.data || employees.data.data.length === 0 ? (
          <div className="p-8 text-center">
            <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-textSecondary">No employees in this department</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {(Array.isArray(employees.data.data) ? employees.data.data : []).map((employee: any) => (
              <div key={employee.id} className="p-6 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-100 rounded-full">
                      <User className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <h4 className="font-medium text-textPrimary">{employee.full_name}</h4>
                      <p className="text-textSecondary">{employee.position}</p>
                      <div className="flex items-center gap-4 mt-2 text-sm text-textSecondary">
                        <span className="flex items-center gap-1">
                          <Mail className="h-4 w-4" />
                          {employee.email}
                        </span>
                        <span className="flex items-center gap-1">
                          <Phone className="h-4 w-4" />
                          {employee.phone || 'No phone'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      employee.is_active
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {employee.is_active ? 'Active' : 'Inactive'}
                    </span>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleViewProfile(employee)}
                    >
                      <User className="h-4 w-4 mr-1" />
                      View Profile
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleViewAttendance(employee.id)}
                    >
                      <Clock className="h-4 w-4 mr-1" />
                      Attendance
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Employee Profile Modal */}
      {showProfileModal && selectedEmployee && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setShowProfileModal(false)}>
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-textPrimary">Employee Profile</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowProfileModal(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Profile Content */}
            <div className="space-y-6">
              {/* Basic Information */}
              <div>
                <h4 className="text-md font-semibold text-textPrimary mb-3">Basic Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-textSecondary">Full Name</p>
                    <p className="font-medium">{selectedEmployee.full_name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Position</p>
                    <p className="font-medium">{selectedEmployee.position || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Employee ID</p>
                    <p className="font-medium">{selectedEmployee.employee_id || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Email</p>
                    <p className="font-medium">{selectedEmployee.email || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Status</p>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium inline-block ${
                      selectedEmployee.is_active 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {selectedEmployee.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Joined Date</p>
                    <p className="font-medium">
                      {selectedEmployee.created_at ? new Date(selectedEmployee.created_at).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-4 border-t">
                <Button 
                  variant="outline"
                  onClick={() => {
                    setShowProfileModal(false);
                    handleViewAttendance(selectedEmployee.id);
                  }}
                  className="flex-1"
                >
                  <Clock className="h-4 w-4 mr-2" />
                  View Attendance
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => setShowProfileModal(false)}
                  className="flex-1"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
