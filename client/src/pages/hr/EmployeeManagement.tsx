import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Edit, Trash2, User, Building } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmployeeForm } from '../../components/forms/EmployeeForm';
import { api } from '../../services/api';
import type { Employee, Department } from '../../types';

export const EmployeeManagement: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleteType, setDeleteType] = useState<'soft' | 'hard' | null>(null);
  const queryClient = useQueryClient();

  // Fetch employees
  const { data: employees, isLoading, error } = useQuery({
    queryKey: ['employees'],
    queryFn: () => api.employees.getAll(),
  });

  // Fetch departments for assignment
  const { data: departments } = useQuery({
    queryKey: ['departments'],
    queryFn: () => api.departments.getAll(),
  });

  // Create employee mutation
  const createMutation = useMutation({
    mutationFn: (data: any) => api.employees.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      setShowForm(false);
    },
    onError: (error: any) => {
      console.error('Employee creation error:', error);
    },
  });

  // Update employee mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      api.employees.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      setEditingEmployee(null);
    },
  });

  // Soft delete employee mutation
  const softDeleteMutation = useMutation({
    mutationFn: (id: string) => {
      console.log('Attempting to soft delete employee with ID:', id);
      return api.employees.delete(id);
    },
    onSuccess: () => {
      console.log('Employee soft deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      setDeleteConfirm(null);
      setDeleteType(null);
    },
    onError: (error: any) => {
      console.error('Employee soft deletion error:', error);
      console.error('Error response:', error.response?.data);
    },
  });

  // Hard delete employee mutation
  const hardDeleteMutation = useMutation({
    mutationFn: (id: string) => {
      console.log('Attempting to hard delete employee with ID:', id);
      return api.employees.hardDelete(id);
    },
    onSuccess: () => {
      console.log('Employee hard deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      setDeleteConfirm(null);
      setDeleteType(null);
    },
    onError: (error: any) => {
      console.error('Employee hard deletion error:', error);
      console.error('Error response:', error.response?.data);
    },
  });

  // Reactivate employee mutation
  const reactivateMutation = useMutation({
    mutationFn: (id: string) => {
      console.log('Attempting to reactivate employee with ID:', id);
      return api.employees.reactivate(id);
    },
    onSuccess: () => {
      console.log('Employee reactivated successfully');
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
    onError: (error: any) => {
      console.error('Employee reactivation error:', error);
      console.error('Error response:', error.response?.data);
    },
  });

  // Filter employees based on search term
  const filteredEmployees = employees?.data?.data?.filter((emp: Employee) =>
    (emp.full_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (emp.email?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (emp.employee_id?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  ) || [];

  // Calculate active/inactive counts
  const activeEmployees = filteredEmployees.filter((emp: Employee) => emp.is_active);
  const inactiveEmployees = filteredEmployees.filter((emp: Employee) => !emp.is_active);

  const handleCreate = (data: any) => {
    createMutation.mutate(data);
  };

  const handleUpdate = (data: any) => {
    if (editingEmployee) {
      updateMutation.mutate({ id: editingEmployee.id, data });
    }
  };


  const getDepartmentName = (departmentId: string) => {
    const department = departments?.data?.data?.find((dept: Department) => dept.id === departmentId);
    return department?.name || 'No Department';
  };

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
        Failed to load employees. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">Employee Management</h1>
          <p className="text-textSecondary">Manage employees and their information</p>
        </div>
        <Button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Employee
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search employees..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-textSecondary" />}
          />
        </div>
      </div>

      {/* Employees List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <div>
            <h3 className="text-lg font-semibold text-textPrimary">
              Employees ({filteredEmployees.length})
            </h3>
            <div className="flex items-center gap-4 mt-1 text-sm text-textSecondary">
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                Active: {activeEmployees.length}
              </span>
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                Inactive: {inactiveEmployees.length}
              </span>
            </div>
          </div>
        </div>
        
        {filteredEmployees.length === 0 ? (
          <div className="p-8 text-center">
            <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-textSecondary">
              {searchTerm ? 'No employees found matching your search.' : 'No employees found.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredEmployees.map((employee: Employee) => (
              <div key={employee.id} className={`p-6 hover:bg-gray-50 ${!employee.is_active ? 'bg-gray-100 opacity-75' : ''}`}>
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${employee.is_active ? 'bg-primary' : 'bg-gray-400'}`}>
                        <User className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className={`text-lg font-semibold ${employee.is_active ? 'text-textPrimary' : 'text-gray-500'}`}>
                            {employee.full_name}
                          </h4>
                          {!employee.is_active && (
                            <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">
                              Inactive
                            </span>
                          )}
                        </div>
                        <p className={`${employee.is_active ? 'text-textSecondary' : 'text-gray-400'}`}>{employee.email}</p>
                        <div className="flex items-center gap-4 mt-1 text-sm text-textSecondary">
                          <span>ID: {employee.employee_id || 'Not assigned'}</span>
                          <span className="flex items-center gap-1">
                            <Building className="h-4 w-4" />
                            {getDepartmentName(employee.department_id)}
                          </span>
                          <span>Role: {employee.role}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {employee.is_active ? (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingEmployee(employee)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            console.log('Delete button clicked for employee:', employee.id, employee.full_name);
                            setDeleteConfirm(employee.id);
                            setDeleteType(null); // Reset delete type
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          console.log('Reactivate button clicked for employee:', employee.id, employee.full_name);
                          reactivateMutation.mutate(employee.id);
                        }}
                        isLoading={reactivateMutation.isPending}
                      >
                        Reactivate
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create/Edit Form Modal */}
      {showForm && (
        <EmployeeForm
          departments={departments?.data?.data || []}
          onSubmit={handleCreate}
          onCancel={() => setShowForm(false)}
          isLoading={createMutation.isPending}
        />
      )}

      {/* Edit Form Modal */}
      {editingEmployee && (
        <EmployeeForm
          initialData={editingEmployee}
          departments={departments?.data?.data || []}
          onSubmit={handleUpdate}
          onCancel={() => setEditingEmployee(null)}
          isLoading={updateMutation.isPending}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-textPrimary mb-4">
              Delete Employee
            </h3>
            
            {!deleteType ? (
              <>
                <p className="text-textSecondary mb-6">
                  How would you like to delete this employee?
                </p>
                <div className="space-y-3 mb-6">
                  <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer" onClick={() => setDeleteType('soft')}>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 border-2 border-orange-500 rounded-full"></div>
                      <div>
                        <h4 className="font-medium text-textPrimary">Deactivate Employee</h4>
                        <p className="text-sm text-textSecondary">Employee will be deactivated but all data will be preserved. Can be reactivated later.</p>
                      </div>
                    </div>
                  </div>
                  <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer" onClick={() => setDeleteType('hard')}>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 border-2 border-red-500 rounded-full"></div>
                      <div>
                        <h4 className="font-medium text-textPrimary">Permanently Delete</h4>
                        <p className="text-sm text-textSecondary">Employee and all related data will be permanently removed. This cannot be undone.</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setDeleteConfirm(null);
                      setDeleteType(null);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="text-textSecondary mb-6">
                  {deleteType === 'soft' 
                    ? 'Are you sure you want to deactivate this employee? The employee will be deactivated but all data will be preserved.'
                    : 'Are you sure you want to permanently delete this employee? This action cannot be undone and all related data will be lost.'
                  }
                </p>
                <div className="flex items-center gap-3">
                  <Button
                    variant={deleteType === 'soft' ? 'outline' : 'danger'}
                    onClick={() => {
                      console.log(`${deleteType} delete confirmation clicked for employee ID:`, deleteConfirm);
                      if (deleteType === 'soft') {
                        softDeleteMutation.mutate(deleteConfirm);
                      } else {
                        hardDeleteMutation.mutate(deleteConfirm);
                      }
                    }}
                    isLoading={deleteType === 'soft' ? softDeleteMutation.isPending : hardDeleteMutation.isPending}
                  >
                    {deleteType === 'soft' ? 'Deactivate' : 'Permanently Delete'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setDeleteType(null);
                    }}
                  >
                    Back
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
