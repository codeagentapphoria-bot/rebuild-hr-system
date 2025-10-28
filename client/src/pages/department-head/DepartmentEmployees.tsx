import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Search, Users, Mail, Phone, Calendar, User, Clock, X } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { api } from '../../services/api';

export const DepartmentEmployees: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const navigate = useNavigate();

  // Fetch department employees
  const { data: employees, isLoading, error } = useQuery({
    queryKey: ['department-employees'],
    queryFn: () => api.departmentHead.getDepartmentEmployees(),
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

  // Filter employees with proper null checking
  const filteredEmployees = (Array.isArray(employees?.data?.data) ? employees.data.data : []).filter((employee: any) => {
    const matchesSearch = 
      (employee.full_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (employee.email?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (employee.position?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || employee.is_active === (statusFilter === 'active');
    
    return matchesSearch && matchesStatus;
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
      <Alert variant="error" title="Error Loading Employees">
        Failed to load department employees. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">Department Employees</h1>
          <p className="text-textSecondary">Manage your department employees</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-textSecondary">
            {filteredEmployees.length} employee{filteredEmployees.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search employees..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-textSecondary" />}
          />
        </div>
        <div className="w-48">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="all">All Employees</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Employees List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        {filteredEmployees.length === 0 ? (
          <div className="p-8 text-center">
            <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-textSecondary">
              {searchTerm ? 'No employees found matching your search.' : 'No employees in your department.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredEmployees.map((employee: any) => (
              <div key={employee.id} className="p-6 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center text-white font-semibold">
                      {employee.full_name?.split(' ').map((n: string) => n.charAt(0)).join('').substring(0, 2) || 'NA'}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-textPrimary">
                        {employee.full_name || 'Unknown Employee'}
                      </h3>
                      <p className="text-textSecondary">{employee.position || 'No position'}</p>
                      <div className="flex items-center gap-4 mt-2 text-sm text-textSecondary">
                        <div className="flex items-center gap-1">
                          <Mail className="h-4 w-4" />
                          {employee.email || 'No email'}
                        </div>
                        {employee.phone && (
                          <div className="flex items-center gap-1">
                            <Phone className="h-4 w-4" />
                            {employee.phone}
                          </div>
                        )}
                        {employee.hire_date && (
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            Hired: {new Date(employee.hire_date).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-medium text-textPrimary">Employee ID</p>
                      <p className="text-sm text-textSecondary">{employee.employee_id || 'N/A'}</p>
                    </div>
                    
                    <div className="text-right">
                      <p className="text-sm font-medium text-textPrimary">Status</p>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        employee.is_active 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {employee.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2">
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
                        View Attendance
                      </Button>
                    </div>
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
