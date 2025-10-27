import React, { useState } from 'react';
import { X, Plus, Edit, Trash2, Gift, Calendar, DollarSign, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import { EmployeeBenefitForm } from './EmployeeBenefitForm';
import type { EmployeeBenefit, BenefitType, Employee } from '../../types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../services/api';

interface EmployeeBenefitsModalProps {
  employee: Employee;
  benefits: EmployeeBenefit[];
  benefitTypes: BenefitType[];
  onClose: () => void;
}

export const EmployeeBenefitsModal: React.FC<EmployeeBenefitsModalProps> = ({
  employee,
  benefits,
  benefitTypes,
  onClose,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingBenefit, setEditingBenefit] = useState<EmployeeBenefit | null>(null);
  const queryClient = useQueryClient();

  // Remove benefit mutation
  const removeBenefitMutation = useMutation({
    mutationFn: (id: string) => api.benefits.removeBenefit(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-benefits'] });
    },
  });

  // Reactivate benefit mutation
  const reactivateBenefitMutation = useMutation({
    mutationFn: (id: string) => api.benefits.reactivateAssignment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-benefits'] });
    },
  });

  // Assign benefit mutation
  const assignBenefitMutation = useMutation({
    mutationFn: (data: any) => api.benefits.assignBenefit(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-benefits'] });
      setShowAddForm(false);
    },
  });

  // Update benefit assignment mutation
  const updateBenefitMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => api.benefits.updateAssignment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-benefits'] });
      setEditingBenefit(null);
    },
  });

  const getBenefitTypeName = (benefitTypeId: string) => {
    const benefitType = benefitTypes.find(bt => bt.id === benefitTypeId);
    return benefitType?.name || 'Unknown Benefit';
  };

  const getBenefitTypeDetails = (benefitTypeId: string) => {
    const benefitType = benefitTypes.find(bt => bt.id === benefitTypeId);
    return benefitType;
  };

  const activeBenefits = benefits.filter(b => b.is_active);
  const inactiveBenefits = benefits.filter(b => !b.is_active);

  const handleAssignBenefit = (data: any) => {
    const benefitData = {
      ...data,
      user_id: employee.id,
    };
    assignBenefitMutation.mutate(benefitData);
  };

  const handleUpdateBenefit = (data: any) => {
    if (editingBenefit) {
      updateBenefitMutation.mutate({ id: editingBenefit.id, data });
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-textPrimary">
              {employee.full_name}'s Benefits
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
              Add Benefit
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
                <div className="text-2xl font-bold text-textPrimary">{activeBenefits.length}</div>
                <div className="text-sm text-textSecondary">Active Benefits</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-textPrimary">{inactiveBenefits.length}</div>
                <div className="text-sm text-textSecondary">Inactive Benefits</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-textPrimary">
                  ₱{activeBenefits.reduce((sum, b) => {
                    const benefitType = getBenefitTypeDetails(b.benefit_type_id);
                    const value = Number(benefitType?.value || 0);
                    return sum + value;
                  }, 0).toLocaleString()}
                </div>
                <div className="text-sm text-textSecondary">Total Monthly Value</div>
              </div>
            </div>
          </div>

          {/* Active Benefits */}
          {activeBenefits.length > 0 && (
            <div className="px-6 py-4">
              <h3 className="text-lg font-semibold text-textPrimary mb-4 flex items-center">
                <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                Active Benefits ({activeBenefits.length})
              </h3>
              <div className="space-y-3">
                {activeBenefits.map((benefit) => {
                  const benefitType = getBenefitTypeDetails(benefit.benefit_type_id);
                  return (
                    <div key={benefit.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <Gift className="h-5 w-5 text-blue-600" />
                            <div>
                              <h4 className="font-semibold text-textPrimary">
                                {getBenefitTypeName(benefit.benefit_type_id)}
                              </h4>
                              {benefitType?.description && (
                                <p className="text-sm text-textSecondary mt-1">
                                  {benefitType.description}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-4 mt-3 text-sm text-textSecondary">
                            <div className="flex items-center gap-1">
                              <DollarSign className="h-4 w-4" />
                              <span>₱{Number(benefitType?.value || 0).toLocaleString()}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              <span>{benefitType?.frequency}</span>
                            </div>
                            <span>Assigned: {new Date(benefit.assigned_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingBenefit(benefit)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => removeBenefitMutation.mutate(benefit.id)}
                            isLoading={removeBenefitMutation.isPending}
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

          {/* Inactive Benefits */}
          {inactiveBenefits.length > 0 && (
            <div className="px-6 py-4 border-t border-gray-200">
              <h3 className="text-lg font-semibold text-textPrimary mb-4 flex items-center">
                <XCircle className="h-5 w-5 text-red-600 mr-2" />
                Inactive Benefits ({inactiveBenefits.length})
              </h3>
              <div className="space-y-3">
                {inactiveBenefits.map((benefit) => {
                  const benefitType = getBenefitTypeDetails(benefit.benefit_type_id);
                  return (
                    <div key={benefit.id} className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <Gift className="h-5 w-5 text-gray-400" />
                            <div>
                              <h4 className="font-semibold text-gray-600">
                                {getBenefitTypeName(benefit.benefit_type_id)}
                              </h4>
                              {benefitType?.description && (
                                <p className="text-sm text-gray-500 mt-1">
                                  {benefitType.description}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
                            <div className="flex items-center gap-1">
                              <DollarSign className="h-4 w-4" />
                              <span>₱{Number(benefitType?.value || 0).toLocaleString()}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              <span>{benefitType?.frequency}</span>
                            </div>
                            <span>Deactivated: {new Date(benefit.updated_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => reactivateBenefitMutation.mutate(benefit.id)}
                            isLoading={reactivateBenefitMutation.isPending}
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

          {/* No Benefits Message */}
          {benefits.length === 0 && (
            <div className="px-6 py-12 text-center">
              <Gift className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-textPrimary mb-2">
                No Benefits Assigned
              </h3>
              <p className="text-textSecondary mb-4">
                This employee doesn't have any benefits assigned yet.
              </p>
              <Button
                onClick={() => setShowAddForm(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Assign First Benefit
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Add Benefit Form Modal */}
      {showAddForm && (
        <EmployeeBenefitForm
          employees={[employee]}
          benefitTypes={benefitTypes}
          onSubmit={handleAssignBenefit}
          onCancel={() => setShowAddForm(false)}
          isLoading={assignBenefitMutation.isPending}
        />
      )}

      {/* Edit Benefit Form Modal */}
      {editingBenefit && (
        <EmployeeBenefitForm
          employees={[employee]}
          benefitTypes={benefitTypes}
          initialData={editingBenefit}
          onSubmit={handleUpdateBenefit}
          onCancel={() => setEditingBenefit(null)}
          isLoading={updateBenefitMutation.isPending}
        />
      )}
    </div>
  );
};
