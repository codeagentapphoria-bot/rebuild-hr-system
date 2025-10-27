import React, { useState } from 'react';
import { X, Plus, Edit, Trash2, Calendar, Clock, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import { LeaveBalanceForm } from './LeaveBalanceForm';
import type { EmployeeLeaveBalance, LeaveType, Employee } from '../../types';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';

interface EmployeeLeaveBalancesModalProps {
  employee: Employee;
  leaveTypes: LeaveType[];
  onClose: () => void;
}

export const EmployeeLeaveBalancesModal: React.FC<EmployeeLeaveBalancesModalProps> = ({
  employee,
  leaveTypes,
  onClose,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingBalance, setEditingBalance] = useState<EmployeeLeaveBalance | null>(null);
  const queryClient = useQueryClient();

  // Fetch employee's leave balances directly
  const { data: employeeBalancesData, isLoading: balancesLoading } = useQuery({
    queryKey: ['employee-leave-balances', employee.id],
    queryFn: () => api.leaveBalances.getByUser(employee.id),
  });

  // Helper function to safely extract array data from API response
  const getArrayData = (data: any): any[] => {
    if (Array.isArray(data?.data?.data)) return data.data.data;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data)) return data;
    return [];
  };

  const balances = getArrayData(employeeBalancesData);

  // Remove balance mutation
  const removeBalanceMutation = useMutation({
    mutationFn: (id: string) => api.leaveBalances.softDelete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-leave-balances', employee.id] });
      queryClient.invalidateQueries({ queryKey: ['employee-leave-balances'] });
    },
    onError: (error) => {
      console.error('Error removing leave balance:', error);
    },
  });

  // Reactivate balance mutation
  const reactivateBalanceMutation = useMutation({
    mutationFn: (id: string) => api.leaveBalances.reactivate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-leave-balances', employee.id] });
      queryClient.invalidateQueries({ queryKey: ['employee-leave-balances'] });
    },
    onError: (error) => {
      console.error('Error reactivating leave balance:', error);
    },
  });

  // Assign balance mutation
  const assignBalanceMutation = useMutation({
    mutationFn: (data: any) => api.leaveBalances.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-leave-balances', employee.id] });
      queryClient.invalidateQueries({ queryKey: ['employee-leave-balances'] });
      setShowAddForm(false);
    },
  });

  // Update balance mutation
  const updateBalanceMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => api.leaveBalances.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-leave-balances', employee.id] });
      queryClient.invalidateQueries({ queryKey: ['employee-leave-balances'] });
      setEditingBalance(null);
    },
  });

  const getLeaveTypeName = (leaveTypeId: string) => {
    const leaveType = leaveTypes.find(lt => lt.id === leaveTypeId);
    return leaveType?.name || 'Unknown Leave Type';
  };

  const getLeaveTypeDetails = (leaveTypeId: string) => {
    const leaveType = leaveTypes.find(lt => lt.id === leaveTypeId);
    return leaveType;
  };

  const activeBalances = balances.filter(b => b.is_active);
  const inactiveBalances = balances.filter(b => !b.is_active);

  const handleAssignBalance = (data: any) => {
    const balanceData = {
      ...data,
      user_id: employee.id,
    };
    assignBalanceMutation.mutate(balanceData);
  };

  const handleUpdateBalance = (data: any) => {
    if (editingBalance) {
      updateBalanceMutation.mutate({ id: editingBalance.id, data });
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-textPrimary">
              {employee.full_name}'s Leave Balances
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
              Add Balance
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
          {balancesLoading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-textSecondary">Loading leave balances...</p>
            </div>
          ) : (
            <>
              {/* Summary Stats */}
              <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-textPrimary">{activeBalances.length}</div>
                <div className="text-sm text-textSecondary">Active Balances</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-textPrimary">{inactiveBalances.length}</div>
                <div className="text-sm text-textSecondary">Inactive Balances</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-textPrimary">
                  {(() => {
                    const total = activeBalances.reduce((sum, b) => {
                      const days = b.is_unlimited ? 999 : Number(b.remaining_days || 0);
                      return sum + days;
                    }, 0);
                    return total >= 999 ? 'Unlimited' : total;
                  })()}
                </div>
                <div className="text-sm text-textSecondary">Total Days Available</div>
              </div>
            </div>
          </div>

          {/* Active Balances */}
          {activeBalances.length > 0 && (
            <div className="px-6 py-4">
              <h3 className="text-lg font-semibold text-textPrimary mb-4 flex items-center">
                <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                Active Leave Balances ({activeBalances.length})
              </h3>
              <div className="space-y-3">
                {activeBalances.map((balance) => {
                  const leaveType = getLeaveTypeDetails(balance.leave_type_id);
                  return (
                    <div key={balance.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <Calendar className="h-5 w-5 text-blue-600" />
                            <div>
                              <h4 className="font-semibold text-textPrimary">
                                {getLeaveTypeName(balance.leave_type_id)}
                              </h4>
                              {leaveType?.description && (
                                <p className="text-sm text-textSecondary mt-1">
                                  {leaveType.description}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-4 mt-3 text-sm text-textSecondary">
                            <div className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              <span>
                                {balance.is_unlimited ? 'Unlimited' : `${balance.remaining_days} days remaining`}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              <span>Year: {balance.year}</span>
                            </div>
                            <span>Created: {new Date(balance.created_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingBalance(balance)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => removeBalanceMutation.mutate(balance.id)}
                            isLoading={removeBalanceMutation.isPending}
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

          {/* Inactive Balances */}
          {inactiveBalances.length > 0 && (
            <div className="px-6 py-4 border-t border-gray-200">
              <h3 className="text-lg font-semibold text-textPrimary mb-4 flex items-center">
                <XCircle className="h-5 w-5 text-red-600 mr-2" />
                Inactive Leave Balances ({inactiveBalances.length})
              </h3>
              <div className="space-y-3">
                {inactiveBalances.map((balance) => {
                  const leaveType = getLeaveTypeDetails(balance.leave_type_id);
                  return (
                    <div key={balance.id} className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <Calendar className="h-5 w-5 text-gray-400" />
                            <div>
                              <h4 className="font-semibold text-gray-600">
                                {getLeaveTypeName(balance.leave_type_id)}
                              </h4>
                              {leaveType?.description && (
                                <p className="text-sm text-gray-500 mt-1">
                                  {leaveType.description}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
                            <div className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              <span>
                                {balance.is_unlimited ? 'Unlimited' : `${balance.remaining_days} days remaining`}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              <span>Year: {balance.year}</span>
                            </div>
                            <span>Deactivated: {new Date(balance.updated_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => reactivateBalanceMutation.mutate(balance.id)}
                            isLoading={reactivateBalanceMutation.isPending}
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

          {/* No Balances Message */}
          {balances.length === 0 && (
            <div className="px-6 py-12 text-center">
              <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-textPrimary mb-2">
                No Leave Balances Assigned
              </h3>
              <p className="text-textSecondary mb-4">
                This employee doesn't have any leave balances assigned yet.
              </p>
              <Button
                onClick={() => setShowAddForm(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Assign First Balance
              </Button>
            </div>
          )}
            </>
          )}
        </div>
      </div>

      {/* Add Balance Form Modal */}
      {showAddForm && (
        <LeaveBalanceForm
          employees={[employee]}
          leaveTypes={leaveTypes}
          onSubmit={handleAssignBalance}
          onCancel={() => setShowAddForm(false)}
          isLoading={assignBalanceMutation.isPending}
        />
      )}

      {/* Edit Balance Form Modal */}
      {editingBalance && (
        <LeaveBalanceForm
          employees={[employee]}
          leaveTypes={leaveTypes}
          initialData={editingBalance}
          onSubmit={handleUpdateBalance}
          onCancel={() => setEditingBalance(null)}
          isLoading={updateBalanceMutation.isPending}
        />
      )}
    </div>
  );
};
