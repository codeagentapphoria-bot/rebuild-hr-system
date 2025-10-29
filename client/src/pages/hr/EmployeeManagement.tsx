import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Edit, Trash2, User, Building, Upload } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmployeeForm } from '../../components/forms/EmployeeForm';
import { EmployeeBulkImport } from '../../components/forms/EmployeeBulkImport';
import { api } from '../../services/api';
import type { Employee, Department } from '../../types';

export const EmployeeManagement: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleteType, setDeleteType] = useState<'soft' | 'hard' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Fetch employees
  const { data: employees, isLoading, error } = useQuery({
    queryKey: ['employees'],
    queryFn: () => api.employees.getAll(),
  });

  // Fetch departments for assignment
  const { data: departments, isLoading: isLoadingDepartments } = useQuery({
    queryKey: ['departments'],
    queryFn: () => api.departments.getAll(),
  });

  // Create employee mutation
  const createMutation = useMutation({
    mutationFn: (data: any) => {
      console.log('Mutation function called with data:', data);
      return api.employees.create(data);
    },
    onSuccess: (response, variables, context) => {
      console.log('✅ Employee creation SUCCESS - onSuccess callback triggered');
      console.log('Response:', response);
      console.log('showForm state BEFORE setShowForm(false):', showForm);
      
      // Close modal immediately
      setShowForm(false);
      setErrorMessage(null);
      
      console.log('showForm state AFTER setShowForm(false):', false);
      
      // Show success message
      setSuccessMessage('Employee created successfully!');
      setTimeout(() => setSuccessMessage(null), 3000);
      
      // Invalidate and refetch employees list
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
    onError: (error: any) => {
      console.error('❌ Employee creation ERROR - onError callback triggered');
      console.error('Error:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      console.error('Full error object:', JSON.stringify(error.response?.data, null, 2));
      
      // Try to extract the most useful error message
      const errorData = error.response?.data;
      let errorMsg = 'Failed to create employee. Please try again.';
      
      if (errorData?.error?.message) {
        errorMsg = errorData.error.message;
      } else if (errorData?.message) {
        errorMsg = errorData.message;
      } else if (errorData?.error) {
        errorMsg = JSON.stringify(errorData.error);
      } else if (error.message) {
        errorMsg = error.message;
      }
      
      console.log('Setting error message:', errorMsg);
      setErrorMessage(errorMsg);
      
      // Keep modal open so user can see the error and fix it
      // If you want to auto-close on error, uncomment the following:
      // setTimeout(() => {
      //   setShowForm(false);
      //   setErrorMessage(null);
      // }, 5000);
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
    console.log('📤 handleCreate called with data:', data);
    console.log('Current showForm state:', showForm);
    createMutation.mutate(data, {
      onSuccess: (response) => {
        console.log('🎉 Mutation onSuccess in handleCreate');
        console.log('Response:', response);
      },
      onError: (error) => {
        console.log('💥 Mutation onError in handleCreate');
        console.log('Error:', error);
      }
    });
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
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={() => setShowBulkImport(true)}
            className="flex items-center gap-2"
          >
            <Upload className="h-4 w-4" />
            Bulk Import
          </Button>
          <Button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Employee
          </Button>
        </div>
      </div>

      {/* Error Message */}
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <span className="font-medium">Error: {errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-red-400 hover:text-red-600 transition-colors"
          >
            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      )}

      {/* Success Message */}
      {successMessage && (
        <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg className="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span className="font-medium">{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-green-400 hover:text-green-600 transition-colors"
          >
            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      )}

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

      {/* Bulk Import Modal */}
      {showBulkImport && (
        <EmployeeBulkImport
          departments={departments?.data?.data || []}
          onSuccess={() => {
            setShowBulkImport(false);
            queryClient.invalidateQueries({ queryKey: ['employees'] });
          }}
          onCancel={() => setShowBulkImport(false)}
        />
      )}
    </div>
  );
};
