import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Edit, Trash2, Gift, Users } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { ConfirmationModal } from '../../components/ui/ConfirmationModal';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { BenefitTypeForm } from '../../components/forms/BenefitTypeForm';
import { BenefitCategoryForm } from '../../components/forms/BenefitCategoryForm';
import { EmployeeBenefitForm } from '../../components/forms/EmployeeBenefitForm';
import { EmployeeBenefitsModal } from '../../components/forms/EmployeeBenefitsModal';
import { api } from '../../services/api';
import type { BenefitType, Employee, EmployeeBenefit, BenefitCategory } from '../../types';

export const BenefitsManagement: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'categories' | 'types' | 'assignments'>('categories');
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [showTypeForm, setShowTypeForm] = useState(false);
  const [showAssignmentForm, setShowAssignmentForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<BenefitCategory | null>(null);
  const [editingType, setEditingType] = useState<BenefitType | null>(null);
  const [editingAssignment, setEditingAssignment] = useState<EmployeeBenefit | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleteType, setDeleteType] = useState<'soft' | 'hard' | null>(null);
  const [showInitConfirm, setShowInitConfirm] = useState(false);
  const [feedback, setFeedback] = useState<{ variant: 'success' | 'error' | 'warning' | 'info'; message: string } | null>(null);
  const queryClient = useQueryClient();

  // Fetch benefit types
  const { data: benefitTypes, isLoading: typesLoading, error: typesError } = useQuery({
    queryKey: ['benefit-types'],
    queryFn: () => api.benefits.getTypes(),
  });

  // Fetch employee benefits
  const { data: employeeBenefits, isLoading: assignmentsLoading, error: assignmentsError } = useQuery({
    queryKey: ['employee-benefits'],
    queryFn: () => api.benefits.getAllAssignments(),
  });

  // Fetch employees
  const { data: employees } = useQuery({
    queryKey: ['employees'],
    queryFn: () => api.employees.getAll(),
  });

  // Fetch benefit categories
  const { data: benefitCategories, isLoading: categoriesLoading, error: categoriesError } = useQuery({
    queryKey: ['benefit-categories'],
    queryFn: () => api.benefitCategories.getAll(),
  });

  // Create benefit category mutation
  const createCategoryMutation = useMutation({
    mutationFn: (data: any) => api.benefitCategories.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['benefit-categories'] });
      setShowCategoryForm(false);
    },
  });

  // Update benefit category mutation
  const updateCategoryMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      api.benefitCategories.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['benefit-categories'] });
      setEditingCategory(null);
    },
  });

  // Delete benefit category mutation
  const deleteCategoryMutation = useMutation({
    mutationFn: (id: string) => api.benefitCategories.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['benefit-categories'] });
      setDeleteConfirm(null);
    },
  });

  // Create benefit type mutation
  const createTypeMutation = useMutation({
    mutationFn: (data: any) => api.benefits.createType(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['benefit-types'] });
      setShowTypeForm(false);
    },
  });

  // Update benefit type mutation
  const updateTypeMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      api.benefits.updateType(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['benefit-types'] });
      setEditingType(null);
    },
  });

  // Delete benefit type mutation
  const deleteTypeMutation = useMutation({
    mutationFn: (id: string) => api.benefits.deleteType(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['benefit-types'] });
      setDeleteConfirm(null);
    },
  });

  // Assign benefit mutation
  const assignBenefitMutation = useMutation({
    mutationFn: (data: any) => api.benefits.assignBenefit(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-benefits'] });
      setShowAssignmentForm(false);
    },
    onError: (error: any) => {
      console.error('Error assigning benefit:', error);
      console.error('Error response:', error.response?.data);
    },
  });

  // Update assignment mutation
  const updateAssignmentMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      api.benefits.updateAssignment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-benefits'] });
      setEditingAssignment(null);
    },
  });

  // Soft delete assignment mutation
  const softDeleteAssignmentMutation = useMutation({
    mutationFn: (id: string) => {
      console.log('Attempting to soft delete employee benefit assignment with ID:', id);
      return api.benefits.removeBenefit(id);
    },
    onSuccess: () => {
      console.log('Employee benefit assignment soft deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['employee-benefits'] });
      setDeleteConfirm(null);
      setDeleteType(null);
    },
    onError: (error: any) => {
      console.error('Employee benefit assignment soft deletion error:', error);
      console.error('Error response:', error.response?.data);
    },
  });

  // Initialize all employee benefits mutation
  const initializeAllBenefitsMutation = useMutation({
    mutationFn: () => api.benefits.initializeAllAssignments(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-benefits'] });
      setFeedback({ variant: 'success', message: 'Benefits initialized for all employees.' });
      setShowInitConfirm(false);
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message || 'Failed to initialize benefits for all employees.';
      setFeedback({ variant: 'error', message: msg });
    },
  });

  // Hard delete assignment mutation
  const hardDeleteAssignmentMutation = useMutation({
    mutationFn: (id: string) => {
      console.log('Attempting to hard delete employee benefit assignment with ID:', id);
      return api.benefits.hardDeleteAssignment(id);
    },
    onSuccess: () => {
      console.log('Employee benefit assignment hard deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['employee-benefits'] });
      setDeleteConfirm(null);
      setDeleteType(null);
    },
    onError: (error: any) => {
      console.error('Employee benefit assignment hard deletion error:', error);
      console.error('Error response:', error.response?.data);
    },
  });

  // Filter benefit categories
  const filteredCategories = benefitCategories?.data?.data?.filter((category: BenefitCategory) =>
    category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    category.description?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  // Filter benefit types
  const filteredTypes = benefitTypes?.data?.data?.filter((type: BenefitType) =>
    type.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    type.description?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  // Filter employee benefits
  const filteredAssignments = employeeBenefits?.data?.data?.filter((assignment: EmployeeBenefit) => {
    const employee = employees?.data?.data?.find((emp: Employee) => emp.id === assignment.user_id);
    const benefitType = benefitTypes?.data?.data?.find((type: BenefitType) => type.id === assignment.benefit_type_id);
    
    if (!employee || !benefitType) return false;
    
    const matchesSearch = 
      employee.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      benefitType.name.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  }) || [];

  // Group assignments by employee
  const groupedAssignments = filteredAssignments.reduce((acc: Record<string, { employee: Employee; benefits: EmployeeBenefit[] }>, assignment: EmployeeBenefit) => {
    const employee = employees?.data?.data?.find((emp: Employee) => emp.id === assignment.user_id);
    if (!employee) return acc;
    
    if (!acc[employee.id]) {
      acc[employee.id] = { employee, benefits: [] };
    }
    acc[employee.id].benefits.push(assignment);
    return acc;
  }, {});

  const groupedAssignmentsList: { employee: Employee; benefits: EmployeeBenefit[] }[] = Object.values(groupedAssignments);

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

  const handleCreateType = (data: any) => {
    createTypeMutation.mutate(data);
  };

  const handleUpdateType = (data: any) => {
    if (editingType) {
      updateTypeMutation.mutate({ id: editingType.id, data });
    }
  };

  const handleDeleteType = (id: string) => {
    deleteTypeMutation.mutate(id);
  };

  const handleAssignBenefit = (data: any) => {
    console.log('Assigning benefit with data:', data);
    assignBenefitMutation.mutate(data);
  };

  const handleUpdateAssignment = (data: any) => {
    if (editingAssignment) {
      updateAssignmentMutation.mutate({ id: editingAssignment.id, data });
    }
  };



  const getCategoryName = (categoryId: string) => {
    const category = benefitCategories?.data?.data?.find((c: BenefitCategory) => c.id === categoryId);
    return category?.name || 'Unknown Category';
  };

  const getEmployeeTotalBenefitValue = (benefits: EmployeeBenefit[]) => {
    return benefits.reduce((total, benefit) => {
      const benefitType = benefitTypes?.data?.data?.find((bt: BenefitType) => bt.id === benefit.benefit_type_id);
      const value = Number(benefitType?.value || 0);
      return total + (benefit.is_active ? value : 0);
    }, 0);
  };

  const isLoading = categoriesLoading || typesLoading || assignmentsLoading;
  const error = categoriesError || typesError || assignmentsError;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="error" title="Error Loading Benefits">
        Failed to load benefits data. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">Benefits Management</h1>
          <p className="text-textSecondary">Manage benefit types and employee benefit assignments</p>
        </div>
        <div className="flex items-center gap-3">
          {activeTab === 'categories' && (
            <Button
              onClick={() => setShowCategoryForm(true)}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Category
            </Button>
          )}
          {activeTab === 'types' && (
            <Button
              onClick={() => setShowTypeForm(true)}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Benefit Type
            </Button>
          )}
          {activeTab === 'assignments' && (
            <>
              <Button
                onClick={() => setShowAssignmentForm(true)}
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Assign Benefit
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowInitConfirm(true)}
                isLoading={initializeAllBenefitsMutation.isPending}
                className="flex items-center gap-2"
              >
                Initialize Benefits
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Feedback Alert */}
      {feedback && (
        <Alert
          variant={feedback.variant}
          title={feedback.variant === 'success' ? 'Success' : feedback.variant === 'error' ? 'Error' : undefined}
          onClose={() => setFeedback(null)}
          className="mt-2"
        >
          {feedback.message}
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
            <Gift className="h-4 w-4 inline mr-2" />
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
            <Gift className="h-4 w-4 inline mr-2" />
            Benefit Types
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
            placeholder={`Search ${activeTab === 'categories' ? 'categories' : activeTab === 'types' ? 'benefit types' : 'employee assignments'}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-textSecondary" />}
          />
        </div>
      </div>

      {/* Benefit Categories Tab */}
      {activeTab === 'categories' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-textPrimary">
              Benefit Categories ({filteredCategories.length})
            </h3>
          </div>
          
          {filteredCategories.length === 0 ? (
            <div className="p-8 text-center">
              <Gift className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-textSecondary">
                No benefit categories found. Create your first category.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredCategories.map((category: BenefitCategory) => (
                <div key={category.id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h4 className="text-lg font-semibold text-textPrimary">
                        {category.name}
                      </h4>
                      {category.description && (
                        <p className="text-textSecondary mt-1">
                          {category.description}
                        </p>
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
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Benefit Types Tab */}
      {activeTab === 'types' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-textPrimary">
              Benefit Types ({filteredTypes.length})
            </h3>
          </div>
          
          {filteredTypes.length === 0 ? (
            <div className="p-8 text-center">
              <Gift className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-textSecondary">
                No benefit types found. Create your first benefit type.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredTypes.map((type: BenefitType) => (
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
                        <span>Value: ₱{type.value}</span>
                        <span>Frequency: {type.frequency}</span>
                        <span>Category: {getCategoryName(type.category_id)}</span>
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
              Employee Benefit Assignments ({groupedAssignmentsList.length} employees)
            </h3>
          </div>
          
          {groupedAssignmentsList.length === 0 ? (
            <div className="p-8 text-center">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-textSecondary">
                No benefit assignments found. Assign benefits to employees.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {groupedAssignmentsList.map(({ employee, benefits }: { employee: Employee; benefits: EmployeeBenefit[] }) => {
                const activeBenefits = benefits.filter((b: EmployeeBenefit) => b.is_active);
                const totalValue = getEmployeeTotalBenefitValue(benefits);
                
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
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                            {activeBenefits.length} Active Benefits
                          </span>
                          <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded-full text-xs">
                            {benefits.length - activeBenefits.length} Inactive
                          </span>
                          <span className="font-medium text-green-600">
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

      {/* Create/Edit Benefit Category Form Modal */}
      {showCategoryForm && (
        <BenefitCategoryForm
          onSubmit={handleCreateCategory}
          onCancel={() => setShowCategoryForm(false)}
          isLoading={createCategoryMutation.isPending}
        />
      )}

      {/* Edit Benefit Category Form Modal */}
      {editingCategory && (
        <BenefitCategoryForm
          initialData={editingCategory}
          onSubmit={handleUpdateCategory}
          onCancel={() => setEditingCategory(null)}
          isLoading={updateCategoryMutation.isPending}
        />
      )}

      {/* Create/Edit Benefit Type Form Modal */}
      {showTypeForm && (
        <BenefitTypeForm
          categories={benefitCategories?.data?.data || []}
          onSubmit={handleCreateType}
          onCancel={() => setShowTypeForm(false)}
          isLoading={createTypeMutation.isPending}
        />
      )}

      {/* Edit Benefit Type Form Modal */}
      {editingType && (
        <BenefitTypeForm
          initialData={editingType}
          categories={benefitCategories?.data?.data || []}
          onSubmit={handleUpdateType}
          onCancel={() => setEditingType(null)}
          isLoading={updateTypeMutation.isPending}
        />
      )}

      {/* Assign Benefit Form Modal */}
      {showAssignmentForm && (
        <EmployeeBenefitForm
          employees={employees?.data?.data || []}
          benefitTypes={benefitTypes?.data?.data || []}
          onSubmit={handleAssignBenefit}
          onCancel={() => setShowAssignmentForm(false)}
          isLoading={assignBenefitMutation.isPending}
        />
      )}

      {/* Edit Assignment Form Modal */}
      {editingAssignment && (
        <EmployeeBenefitForm
          initialData={editingAssignment}
          employees={employees?.data?.data || []}
          benefitTypes={benefitTypes?.data?.data || []}
          onSubmit={handleUpdateAssignment}
          onCancel={() => setEditingAssignment(null)}
          isLoading={updateAssignmentMutation.isPending}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-textPrimary mb-4">
              Delete {activeTab === 'categories' ? 'Benefit Category' : activeTab === 'types' ? 'Benefit Type' : 'Benefit Assignment'}
            </h3>
            
            {activeTab === 'assignments' && !deleteType ? (
              <>
                <p className="text-textSecondary mb-6">
                  How would you like to delete this benefit assignment?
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
                    ? 'Are you sure you want to deactivate this benefit assignment? The assignment will be deactivated but all data will be preserved.'
                    : 'Are you sure you want to permanently delete this benefit assignment? This action cannot be undone and all related data will be lost.'
                  }
                </p>
                <div className="flex items-center gap-3">
                  <Button
                    variant={deleteType === 'soft' ? 'outline' : 'danger'}
                    onClick={() => {
                      console.log(`${deleteType} delete confirmation clicked for assignment ID:`, deleteConfirm);
                      if (deleteConfirm) {
                        if (deleteType === 'soft') {
                          softDeleteAssignmentMutation.mutate(deleteConfirm);
                        } else {
                          hardDeleteAssignmentMutation.mutate(deleteConfirm);
                        }
                      }
                    }}
                    isLoading={deleteType === 'soft' ? softDeleteAssignmentMutation.isPending : hardDeleteAssignmentMutation.isPending}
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
                  Are you sure you want to delete this {activeTab === 'categories' ? 'category' : 'benefit type'}? This action cannot be undone.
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

      {/* Initialize All Benefits Confirmation */}
      <ConfirmationModal
        isOpen={showInitConfirm}
        onClose={() => setShowInitConfirm(false)}
        onConfirm={() => initializeAllBenefitsMutation.mutate()}
        title="Initialize Benefits for All Employees"
        message="This will assign all active benefits to every active employee. Do you want to continue?"
        confirmText="Initialize"
        cancelText="Cancel"
        variant="warning"
        isLoading={initializeAllBenefitsMutation.isPending}
      />

      {/* Employee Benefits Modal */}
      {selectedEmployee && (
        <EmployeeBenefitsModal
          employee={selectedEmployee}
          benefits={groupedAssignments[selectedEmployee.id]?.benefits || []}
          benefitTypes={benefitTypes?.data?.data || []}
          onClose={() => setSelectedEmployee(null)}
        />
      )}
    </div>
  );
};
