import React, { useState } from 'react';
import { X, Plus, Edit, Trash2, CreditCard, Calendar, DollarSign, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import { EmployeeDeductionForm } from './EmployeeDeductionForm';
import type { EmployeeDeduction, DeductionType, Employee } from '../../types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../services/api';

interface EmployeeDeductionsModalProps {
  employee: Employee;
  deductions: EmployeeDeduction[];
  deductionTypes: DeductionType[];
  onClose: () => void;
}

export const EmployeeDeductionsModal: React.FC<EmployeeDeductionsModalProps> = ({
  employee,
  deductions,
  deductionTypes,
  onClose,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingDeduction, setEditingDeduction] = useState<EmployeeDeduction | null>(null);
  const queryClient = useQueryClient();

  // Remove deduction mutation
  const removeDeductionMutation = useMutation({
    mutationFn: (id: string) => api.deductions.removeDeduction(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-deductions'] });
    },
  });

  // Reactivate deduction mutation
  const reactivateDeductionMutation = useMutation({
    mutationFn: (id: string) => api.deductions.reactivateAssignment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-deductions'] });
    },
  });

  // Assign deduction mutation
  const assignDeductionMutation = useMutation({
    mutationFn: (data: any) => api.deductions.assignDeduction(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-deductions'] });
      setShowAddForm(false);
    },
  });

  // Update deduction assignment mutation
  const updateDeductionMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => api.deductions.updateAssignment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-deductions'] });
      setEditingDeduction(null);
    },
  });

  const getDeductionTypeName = (deductionTypeId: string) => {
    const deductionType = deductionTypes.find(dt => dt.id === deductionTypeId);
    return deductionType?.name || 'Unknown Deduction';
  };

  const getDeductionTypeDetails = (deductionTypeId: string) => {
    const deductionType = deductionTypes.find(dt => dt.id === deductionTypeId);
    return deductionType;
  };

  const activeDeductions = deductions.filter(d => d.is_active);
  const inactiveDeductions = deductions.filter(d => !d.is_active);

  const handleAssignDeduction = (data: any) => {
    const deductionData = {
      ...data,
      user_id: employee.id,
    };
    assignDeductionMutation.mutate(deductionData);
  };

  const handleUpdateDeduction = (data: any) => {
    if (editingDeduction) {
      updateDeductionMutation.mutate({ id: editingDeduction.id, data });
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-textPrimary">
              {employee.full_name}'s Deductions
            </h2>
            <p className="text-textSecondary text-sm">
              Employee ID: {employee.employee_id || 'Not assigned'} | Department: {employee.department_name || 'Not assigned'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAddForm(true)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Deduction
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(90vh-120px)]">
          {/* Summary Stats */}
          <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-textPrimary">{activeDeductions.length}</div>
                <div className="text-sm text-textSecondary">Active Deductions</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-textPrimary">{inactiveDeductions.length}</div>
                <div className="text-sm text-textSecondary">Inactive Deductions</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-textPrimary">
                  ₱{activeDeductions.reduce((sum, d) => {
                    return sum + Number(d.monthly_deduction || 0);
                  }, 0).toLocaleString()}
                </div>
                <div className="text-sm text-textSecondary">Total Monthly Deduction</div>
              </div>
            </div>
          </div>

          {/* Active Deductions */}
          {activeDeductions.length > 0 && (
            <div className="px-6 py-4">
              <h3 className="text-lg font-semibold text-textPrimary mb-4 flex items-center">
                <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                Active Deductions ({activeDeductions.length})
              </h3>
              <div className="space-y-3">
                {activeDeductions.map((deduction) => {
                  const deductionType = getDeductionTypeDetails(deduction.deduction_type_id);
                  return (
                    <div key={deduction.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <CreditCard className="h-5 w-5 text-red-600" />
                            <div>
                              <h4 className="font-semibold text-textPrimary">
                                {getDeductionTypeName(deduction.deduction_type_id)}
                              </h4>
                              {deductionType?.description && (
                                <p className="text-sm text-textSecondary mt-1">
                                  {deductionType.description}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-4 mt-3 text-sm text-textSecondary">
                            <div className="flex items-center gap-1">
                              <DollarSign className="h-4 w-4" />
                              <span>Monthly: ₱{Number(deduction.monthly_deduction || 0).toLocaleString()}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <DollarSign className="h-4 w-4" />
                              <span>Remaining: ₱{Number(deduction.remaining_balance || 0).toLocaleString()}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              <span>Start: {new Date(deduction.loan_start_date).toLocaleDateString()}</span>
                            </div>
                            {deduction.loan_end_date && (
                              <div className="flex items-center gap-1">
                                <Calendar className="h-4 w-4" />
                                <span>End: {new Date(deduction.loan_end_date).toLocaleDateString()}</span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingDeduction(deduction)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => removeDeductionMutation.mutate(deduction.id)}
                            isLoading={removeDeductionMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Inactive Deductions */}
          {inactiveDeductions.length > 0 && (
            <div className="px-6 py-4 border-t border-gray-200">
              <h3 className="text-lg font-semibold text-textPrimary mb-4 flex items-center">
                <XCircle className="h-5 w-5 text-red-600 mr-2" />
                Inactive Deductions ({inactiveDeductions.length})
              </h3>
              <div className="space-y-3">
                {inactiveDeductions.map((deduction) => {
                  const deductionType = getDeductionTypeDetails(deduction.deduction_type_id);
                  return (
                    <div key={deduction.id} className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <CreditCard className="h-5 w-5 text-gray-400" />
                            <div>
                              <h4 className="font-semibold text-gray-600">
                                {getDeductionTypeName(deduction.deduction_type_id)}
                              </h4>
                              {deductionType?.description && (
                                <p className="text-sm text-gray-500 mt-1">
                                  {deductionType.description}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
                            <div className="flex items-center gap-1">
                              <DollarSign className="h-4 w-4" />
                              <span>Monthly: ₱{Number(deduction.monthly_deduction || 0).toLocaleString()}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <DollarSign className="h-4 w-4" />
                              <span>Remaining: ₱{Number(deduction.remaining_balance || 0).toLocaleString()}</span>
                            </div>
                            <span>Deactivated: {new Date(deduction.updated_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => reactivateDeductionMutation.mutate(deduction.id)}
                            isLoading={reactivateDeductionMutation.isPending}
                          >
                            Reactivate
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* No Deductions Message */}
          {deductions.length === 0 && (
            <div className="px-6 py-12 text-center">
              <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-textPrimary mb-2">
                No Deductions Assigned
              </h3>
              <p className="text-textSecondary mb-4">
                This employee doesn't have any deductions assigned yet.
              </p>
              <Button
                onClick={() => setShowAddForm(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Assign First Deduction
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Add Deduction Form Modal */}
      {showAddForm && (
        <EmployeeDeductionForm
          employees={[employee]}
          deductionTypes={deductionTypes}
          onSubmit={handleAssignDeduction}
          onCancel={() => setShowAddForm(false)}
          isLoading={assignDeductionMutation.isPending}
        />
      )}

      {/* Edit Deduction Form Modal */}
      {editingDeduction && (
        <EmployeeDeductionForm
          employees={[employee]}
          deductionTypes={deductionTypes}
          initialData={editingDeduction}
          onSubmit={handleUpdateDeduction}
          onCancel={() => setEditingDeduction(null)}
          isLoading={updateDeductionMutation.isPending}
        />
      )}
    </div>
  );
};
