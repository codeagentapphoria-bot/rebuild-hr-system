import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Edit, Trash2, CreditCard, Users } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { DeductionTypeForm } from '../../components/forms/DeductionTypeForm';
import { DeductionCategoryForm } from '../../components/forms/DeductionCategoryForm';
import { EmployeeDeductionForm } from '../../components/forms/EmployeeDeductionForm';
import { EmployeeDeductionBulkImport } from '../../components/forms/EmployeeDeductionBulkImport';
import { EmployeeDeductionsModal } from '../../components/forms/EmployeeDeductionsModal';
import { api } from '../../services/api';
import type { DeductionType, DeductionCategory, Employee, EmployeeDeduction } from '../../types';

export const DeductionsManagement: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'categories' | 'types' | 'assignments'>('categories');
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [showTypeForm, setShowTypeForm] = useState(false);
  const [showAssignmentForm, setShowAssignmentForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<DeductionCategory | null>(null);
  const [editingType, setEditingType] = useState<DeductionType | null>(null);
  const [editingAssignment, setEditingAssignment] = useState<EmployeeDeduction | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleteType, setDeleteType] = useState<'soft' | 'hard' | null>(null);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [feedback, setFeedback] = useState<{ variant: 'success' | 'error' | 'warning' | 'info'; message: string } | null>(null);
  const [feedbackDetails, setFeedbackDetails] = useState<any[] | null>(null);
  const [showFeedbackDetails, setShowFeedbackDetails] = useState(false);
  const queryClient = useQueryClient();

  // Helper function to safely extract array data from API response
  const getArrayData = (data: any): any[] => {
    if (Array.isArray(data?.data?.data)) return data.data.data;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data)) return data;
    return [];
  };

  // Fetch deduction categories
  const { data: deductionCategories, isLoading: categoriesLoading, error: categoriesError } = useQuery({
    queryKey: ['deduction-categories'],
    queryFn: () => api.deductionCategories.getAll(),
  });

  // Fetch deduction types
  const { data: deductionTypes, isLoading: typesLoading, error: typesError } = useQuery({
    queryKey: ['deduction-types'],
    queryFn: () => api.deductions.getTypes(),
  });

  // Fetch employee deductions
  const { data: employeeDeductions, isLoading: assignmentsLoading, error: assignmentsError } = useQuery({
    queryKey: ['employee-deductions'],
    queryFn: () => api.deductions.getAllAssignments(),
  });

  // Fetch employees
  const { data: employees } = useQuery({
    queryKey: ['employees'],
    queryFn: () => api.employees.getAll(),
  });

  // Create deduction category mutation
  const createCategoryMutation = useMutation({
    mutationFn: (data: any) => api.deductionCategories.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deduction-categories'] });
      setShowCategoryForm(false);
    },
  });

  // Update deduction category mutation
  const updateCategoryMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => api.deductionCategories.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deduction-categories'] });
      setEditingCategory(null);
    },
  });

  // Delete deduction category mutation
  const deleteCategoryMutation = useMutation({
    mutationFn: (id: string) => api.deductionCategories.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deduction-categories'] });
      setDeleteConfirm(null);
    },
  });

  // Create deduction type mutation
  const createTypeMutation = useMutation({
    mutationFn: (data: any) => api.deductions.createType(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deduction-types'] });
      setShowTypeForm(false);
    },
  });

  // Update deduction type mutation
  const updateTypeMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      api.deductions.updateType(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deduction-types'] });
      setEditingType(null);
    },
  });

  // Delete deduction type mutation
  const deleteTypeMutation = useMutation({
    mutationFn: (id: string) => api.deductions.deleteType(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deduction-types'] });
      setDeleteConfirm(null);
    },
  });

  // Assign deduction mutation
  const assignDeductionMutation = useMutation({
    mutationFn: (data: any) => api.deductions.assignDeduction(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-deductions'] });
      setShowAssignmentForm(false);
    },
  });

  // Update assignment mutation
  const updateAssignmentMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      api.deductions.updateAssignment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-deductions'] });
      setEditingAssignment(null);
    },
  });

  // Remove assignment mutation (soft delete)
  const removeAssignmentMutation = useMutation({
    mutationFn: (id: string) => api.deductions.removeDeduction(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-deductions'] });
      setDeleteConfirm(null);
      setDeleteType(null);
    },
  });

  // Hard delete assignment mutation
  const hardDeleteAssignmentMutation = useMutation({
    mutationFn: (id: string) => api.deductions.hardDeleteAssignment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-deductions'] });
      setDeleteConfirm(null);
      setDeleteType(null);
    },
  });

  // Reactivate assignment mutation
  const reactivateAssignmentMutation = useMutation({
    mutationFn: (id: string) => api.deductions.reactivateAssignment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-deductions'] });
    },
  });

  // Category handlers
  const handleCreateCategory = (data: any) => {
    createCategoryMutation.mutate(data);
  };

  const handleUpdateCategory = (data: any) => {
    if (editingCategory) {
      updateCategoryMutation.mutate({ id: editingCategory.id, data });
    }
  };

  const handleDeleteCategory = (id: string) => {
    deleteCategoryMutation.mutate(id);
  };

  const handleDeleteType = (id: string) => {
    deleteTypeMutation.mutate(id);
  };


  // Filter deduction categories
  const filteredCategories = getArrayData(deductionCategories).filter((category: DeductionCategory) =>
    category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    category.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Filter deduction types
  const filteredTypes = deductionTypes?.data?.data?.filter((type: DeductionType) =>
    type.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    type.description?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  // Filter employee deductions
  const filteredAssignments = employeeDeductions?.data?.data?.filter((assignment: EmployeeDeduction) => {
    const employee = employees?.data?.data?.find((emp: Employee) => emp.id === assignment.user_id);
    const deductionType = deductionTypes?.data?.data?.find((type: DeductionType) => type.id === assignment.deduction_type_id);
    
    if (!employee || !deductionType) return false;
    
    const matchesSearch = 
      (employee.full_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (deductionType.name?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  }) || [];

  // Group assignments by employee
  const groupedAssignments = filteredAssignments.reduce((acc: Record<string, { employee: Employee; deductions: EmployeeDeduction[] }>, assignment: EmployeeDeduction) => {
    const employee = employees?.data?.data?.find((emp: Employee) => emp.id === assignment.user_id);
    if (!employee) return acc;
    
    if (!acc[employee.id]) {
      acc[employee.id] = { employee, deductions: [] };
    }
    acc[employee.id].deductions.push(assignment);
    return acc;
  }, {});

  const groupedAssignmentsList: { employee: Employee; deductions: EmployeeDeduction[] }[] = Object.values(groupedAssignments);

  const handleCreateType = (data: any) => {
    createTypeMutation.mutate(data);
  };

  const handleUpdateType = (data: any) => {
    if (editingType) {
      updateTypeMutation.mutate({ id: editingType.id, data });
    }
  };

  const handleAssignDeduction = (data: any) => {
    assignDeductionMutation.mutate(data);
  };

  const handleUpdateAssignment = (data: any) => {
    if (editingAssignment) {
      updateAssignmentMutation.mutate({ id: editingAssignment.id, data });
    }
  };


  const getEmployeeName = (userId: string) => {
    const employee = employees?.data?.data?.find((emp: Employee) => emp.id === userId);
    return employee ? employee.full_name : 'Unknown Employee';
  };

  const getDeductionTypeName = (typeId: string) => {
    const type = deductionTypes?.data?.data?.find((t: DeductionType) => t.id === typeId);
    return type?.name || 'Unknown Type';
  };

  const getEmployeeTotalDeductionValue = (deductions: EmployeeDeduction[]) => {
    return deductions.reduce((total, deduction) => {
      return total + (deduction.is_active ? Number(deduction.monthly_deduction || 0) : 0);
    }, 0);
  };

  const isLoading = typesLoading || assignmentsLoading;
  const error = typesError || assignmentsError;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="error" title="Error Loading Deductions">
        Failed to load deductions data. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">Deductions Management</h1>
          <p className="text-textSecondary">Manage deduction types and employee deduction assignments</p>
        </div>
        <div className="flex items-center gap-3">
          {activeTab === 'categories' ? (
            <Button
              onClick={() => setShowCategoryForm(true)}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Category
            </Button>
          ) : activeTab === 'types' ? (
            <Button
              onClick={() => setShowTypeForm(true)}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Deduction Type
            </Button>
          ) : (
            <>
              <Button
                onClick={() => setShowAssignmentForm(true)}
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Assign Deduction
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowBulkImport(true)}
                className="flex items-center gap-2"
              >
                Bulk Import
              </Button>
            </>
          )}
        </div>
      </div>

      {feedback && (
        <Alert
          variant={feedback.variant}
          title={feedback.variant === 'success' ? 'Success' : feedback.variant === 'error' ? 'Error' : undefined}
          onClose={() => { setFeedback(null); setFeedbackDetails(null); setShowFeedbackDetails(false); }}
          className="-mt-2"
        >
          <div className="space-y-2">
            <div>{feedback.message}</div>
            {Array.isArray(feedbackDetails) && feedbackDetails.length > 0 && (
              <div>
                <button
                  className="text-sm text-blue-700 underline"
                  onClick={() => setShowFeedbackDetails((s) => !s)}
                >
                  {showFeedbackDetails ? 'Hide details' : `Show details (${feedbackDetails.length})`}
                </button>
                {showFeedbackDetails && (
                  <div className="mt-2 max-h-40 overflow-y-auto border border-gray-200 rounded-md p-2 bg-gray-50">
                    <ul className="list-disc list-inside space-y-1 text-sm">
                      {feedbackDetails.slice(0, 100).map((e: any, idx: number) => (
                        <li key={idx} className="text-red-700">Row {e.index}: {e.error}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </Alert>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('categories')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'categories'
                ? 'border-primary text-primary'
                : 'border-transparent text-textSecondary hover:text-textPrimary hover:border-gray-300'
            }`}
          >
            <CreditCard className="h-4 w-4 inline mr-2" />
            Categories
          </button>
          <button
            onClick={() => setActiveTab('types')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'types'
                ? 'border-primary text-primary'
                : 'border-transparent text-textSecondary hover:text-textPrimary hover:border-gray-300'
            }`}
          >
            <CreditCard className="h-4 w-4 inline mr-2" />
            Deduction Types
          </button>
          <button
            onClick={() => setActiveTab('assignments')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'assignments'
                ? 'border-primary text-primary'
                : 'border-transparent text-textSecondary hover:text-textPrimary hover:border-gray-300'
            }`}
          >
            <Users className="h-4 w-4 inline mr-2" />
            Employee Assignments
          </button>
        </nav>
      </div>

      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <Input
            placeholder={`Search ${activeTab === 'categories' ? 'categories' : activeTab === 'types' ? 'deduction types' : 'employee assignments'}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-textSecondary" />}
          />
        </div>
      </div>

      {/* Categories Tab */}
      {activeTab === 'categories' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-textPrimary">
              Deduction Categories ({filteredCategories.length})
            </h3>
          </div>
          <div className="p-6">
            {categoriesLoading ? (
              <div className="flex justify-center py-8">
                <LoadingSpinner />
              </div>
            ) : categoriesError ? (
              <Alert variant="error" title="Error loading categories">
                {categoriesError.message}
              </Alert>
            ) : filteredCategories.length === 0 ? (
              <div className="text-center py-8">
                <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-textSecondary">No categories found</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {filteredCategories.map((category: DeductionCategory) => (
                  <div key={category.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div>
                      <h4 className="font-medium text-textPrimary">{category.name}</h4>
                      {category.description && (
                        <p className="text-sm text-textSecondary mt-1">{category.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingCategory(category)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setDeleteConfirm(category.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Deduction Types Tab */}
      {activeTab === 'types' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-textPrimary">
              Deduction Types ({filteredTypes.length})
            </h3>
          </div>
          
          {filteredTypes.length === 0 ? (
            <div className="p-8 text-center">
              <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-textSecondary">
                No deduction types found. Create your first deduction type.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredTypes.map((type: DeductionType) => (
                <div key={type.id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h4 className="text-lg font-semibold text-textPrimary">
                        {type.name}
                      </h4>
                      {type.description && (
                        <p className="text-textSecondary mt-1">
                          {type.description}
                        </p>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-sm text-textSecondary">
                        <span>Category: {type.category_id}</span>
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          type.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {type.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingType(type)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setDeleteConfirm(type.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Employee Assignments Tab */}
      {activeTab === 'assignments' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-textPrimary">
              Employee Deduction Assignments ({groupedAssignmentsList.length} employees)
            </h3>
          </div>
          
          {groupedAssignmentsList.length === 0 ? (
            <div className="p-8 text-center">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-textSecondary">
                No deduction assignments found. Assign deductions to employees.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {groupedAssignmentsList.map(({ employee, deductions }: { employee: Employee; deductions: EmployeeDeduction[] }) => {
                const activeDeductions = deductions.filter((d: EmployeeDeduction) => d.is_active);
                const totalValue = getEmployeeTotalDeductionValue(deductions);
                
                return (
                  <div 
                    key={employee.id} 
                    className="p-6 hover:bg-gray-50 cursor-pointer transition-colors"
                    onClick={() => setSelectedEmployee(employee)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="text-lg font-semibold text-textPrimary">
                          {employee.full_name}
                        </h4>
                        <p className="text-textSecondary">
                          {employee.employee_id} • {employee.department_name}
                        </p>
                        <div className="flex items-center gap-4 mt-2 text-sm text-textSecondary">
                          <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs">
                            {activeDeductions.length} Active Deductions
                          </span>
                          <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded-full text-xs">
                            {deductions.length - activeDeductions.length} Inactive
                          </span>
                          <span className="font-medium text-red-600">
                            Total: ₱{totalValue.toLocaleString()}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEmployee(employee);
                          }}
                        >
                          View Details
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Create/Edit Deduction Type Form Modal */}
      {showTypeForm && (
        <DeductionTypeForm
          deductionCategories={getArrayData(deductionCategories)}
          onSubmit={handleCreateType}
          onCancel={() => setShowTypeForm(false)}
          isLoading={createTypeMutation.isPending}
        />
      )}

      {/* Edit Deduction Type Form Modal */}
      {editingType && (
        <DeductionTypeForm
          initialData={editingType}
          deductionCategories={getArrayData(deductionCategories)}
          onSubmit={handleUpdateType}
          onCancel={() => setEditingType(null)}
          isLoading={updateTypeMutation.isPending}
        />
      )}

      {/* Create/Edit Deduction Category Form Modal */}
      {showCategoryForm && (
        <DeductionCategoryForm
          onSubmit={handleCreateCategory}
          onCancel={() => setShowCategoryForm(false)}
          isLoading={createCategoryMutation.isPending}
        />
      )}

      {/* Edit Deduction Category Form Modal */}
      {editingCategory && (
        <DeductionCategoryForm
          initialData={editingCategory}
          onSubmit={handleUpdateCategory}
          onCancel={() => setEditingCategory(null)}
          isLoading={updateCategoryMutation.isPending}
        />
      )}

      {/* Assign Deduction Form Modal */}
      {showAssignmentForm && (
        <EmployeeDeductionForm
          employees={getArrayData(employees)}
          deductionTypes={getArrayData(deductionTypes)}
          onSubmit={handleAssignDeduction}
          onCancel={() => setShowAssignmentForm(false)}
          isLoading={assignDeductionMutation.isPending}
        />
      )}

      {/* Edit Assignment Form Modal */}
      {editingAssignment && (
        <EmployeeDeductionForm
          initialData={editingAssignment}
          employees={getArrayData(employees)}
          deductionTypes={getArrayData(deductionTypes)}
          onSubmit={handleUpdateAssignment}
          onCancel={() => setEditingAssignment(null)}
          isLoading={updateAssignmentMutation.isPending}
        />
      )}

      {/* Bulk Import Modal */}
      {showBulkImport && (
        <EmployeeDeductionBulkImport
          onSuccess={(result: any) => {
            const total = result?.summary?.total ?? result?.data?.length ?? 0;
            const success = result?.summary?.success ?? result?.data?.length ?? 0;
            const failed = result?.summary?.failed ?? result?.errors?.length ?? 0;
            setShowBulkImport(false);
            setFeedbackDetails(result?.errors || []);
            setShowFeedbackDetails(false);
            setFeedback({
              variant: failed > 0 ? 'warning' : 'success',
              message: failed > 0
                ? `Deduction bulk import completed. Success: ${success}/${total}. Some rows failed. Click "Show details" to view errors.`
                : `Deduction bulk import completed. Success: ${success}/${total}.`,
            });
          }}
          onCancel={() => setShowBulkImport(false)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-textPrimary mb-4">
              Delete {activeTab === 'categories' ? 'Deduction Category' : activeTab === 'types' ? 'Deduction Type' : 'Deduction Assignment'}
            </h3>
            
            {activeTab === 'assignments' && !deleteType ? (
              <>
                <p className="text-textSecondary mb-6">
                  How would you like to delete this deduction assignment?
                </p>
                <div className="space-y-3 mb-6">
                  <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer" onClick={() => setDeleteType('soft')}>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 border-2 border-orange-500 rounded-full"></div>
                      <div>
                        <h4 className="font-medium text-textPrimary">Deactivate Assignment</h4>
                        <p className="text-sm text-textSecondary">Assignment will be deactivated but all data will be preserved. Can be reactivated later.</p>
                      </div>
                    </div>
                  </div>
                  <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer" onClick={() => setDeleteType('hard')}>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 border-2 border-red-500 rounded-full"></div>
                      <div>
                        <h4 className="font-medium text-textPrimary">Permanently Delete</h4>
                        <p className="text-sm text-textSecondary">Assignment and all related data will be permanently removed. This cannot be undone.</p>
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
            ) : activeTab === 'assignments' && deleteType ? (
              <>
                <p className="text-textSecondary mb-6">
                  {deleteType === 'soft' 
                    ? 'Are you sure you want to deactivate this deduction assignment? The assignment will be deactivated but all data will be preserved.'
                    : 'Are you sure you want to permanently delete this deduction assignment? This action cannot be undone and all related data will be lost.'
                  }
                </p>
                <div className="flex items-center gap-3">
                  <Button
                    variant={deleteType === 'soft' ? 'outline' : 'danger'}
                    onClick={() => {
                      console.log(`${deleteType} delete confirmation clicked for assignment ID:`, deleteConfirm);
                      if (deleteConfirm) {
                        if (deleteType === 'soft') {
                          removeAssignmentMutation.mutate(deleteConfirm);
                        } else {
                          hardDeleteAssignmentMutation.mutate(deleteConfirm);
                        }
                      }
                    }}
                    isLoading={deleteType === 'soft' ? removeAssignmentMutation.isPending : hardDeleteAssignmentMutation.isPending}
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
            ) : (
              <>
                <p className="text-textSecondary mb-6">
                  Are you sure you want to delete this {activeTab === 'categories' ? 'category' : 'deduction type'}? This action cannot be undone.
                </p>
                <div className="flex items-center gap-3">
                  <Button
                    variant="danger"
                    onClick={() => {
                      if (activeTab === 'categories') {
                        handleDeleteCategory(deleteConfirm);
                      } else {
                        handleDeleteType(deleteConfirm);
                      }
                    }}
                    isLoading={activeTab === 'categories' ? deleteCategoryMutation.isPending : deleteTypeMutation.isPending}
                  >
                    Delete
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setDeleteConfirm(null)}
                  >
                    Cancel
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Employee Deductions Modal */}
      {selectedEmployee && (
        <EmployeeDeductionsModal
          employee={selectedEmployee}
          deductions={groupedAssignments[selectedEmployee.id]?.deductions || []}
          deductionTypes={getArrayData(deductionTypes)}
          onClose={() => setSelectedEmployee(null)}
        />
      )}
    </div>
  );
};
