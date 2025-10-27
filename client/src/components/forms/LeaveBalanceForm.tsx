import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { Employee, LeaveType, EmployeeLeaveBalance } from '../../types';

const leaveBalanceSchema = z.object({
  user_id: z.string().min(1, 'Employee is required'),
  leave_type_id: z.string().min(1, 'Leave type is required'),
  remaining_days: z.number().min(0, 'Remaining days must be 0 or greater'),
  is_unlimited: z.boolean().default(false),
  year: z.number().min(2020).max(2030),
});

type LeaveBalanceFormData = z.infer<typeof leaveBalanceSchema>;

interface LeaveBalanceFormProps {
  employees: Employee[];
  leaveTypes: LeaveType[];
  initialData?: EmployeeLeaveBalance;
  onSubmit: (data: LeaveBalanceFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const LeaveBalanceForm: React.FC<LeaveBalanceFormProps> = ({
  employees,
  leaveTypes,
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<LeaveBalanceFormData>({
    resolver: zodResolver(leaveBalanceSchema),
    defaultValues: initialData ? {
      user_id: initialData.user_id,
      leave_type_id: initialData.leave_type_id,
      remaining_days: initialData.remaining_days,
      is_unlimited: initialData.is_unlimited,
      year: initialData.year,
    } : {
      user_id: employees.length === 1 ? employees[0].id : '',
      year: new Date().getFullYear(),
      is_unlimited: false,
      remaining_days: 0,
    },
  });

  const selectedEmployeeId = watch('user_id');
  const selectedLeaveTypeId = watch('leave_type_id');
  const isUnlimited = watch('is_unlimited');

  // Get selected employee's gender
  const selectedEmployee = employees.find(emp => emp.id === selectedEmployeeId);
  const employeeGender = selectedEmployee?.gender;

  // Filter leave types based on employee's gender
  const availableLeaveTypes = leaveTypes.filter(leaveType => {
    // If leave type is not gender-specific, it's available to all
    if (!leaveType.is_gender_specific) {
      return true;
    }
    // If leave type is gender-specific, check if it matches employee's gender
    return leaveType.applicable_gender === employeeGender;
  });

  // Auto-populate leave type settings when leave type is selected
  useEffect(() => {
    if (selectedLeaveTypeId && !initialData) {
      const selectedLeaveType = availableLeaveTypes.find(lt => lt.id === selectedLeaveTypeId);
      if (selectedLeaveType) {
        setValue('is_unlimited', selectedLeaveType.is_unlimited);
        setValue('remaining_days', selectedLeaveType.is_unlimited ? 0 : selectedLeaveType.default_days);
      }
    }
  }, [selectedLeaveTypeId, availableLeaveTypes, setValue, initialData]);

  // Clear leave type selection when employee changes (if not editing)
  useEffect(() => {
    if (!initialData && selectedEmployeeId) {
      setValue('leave_type_id', '');
    }
  }, [selectedEmployeeId, setValue, initialData]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-textPrimary">
            {initialData ? 'Edit Leave Balance' : 'Assign Leave Balance'}
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onCancel}
            className="text-textSecondary hover:text-textPrimary"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          {employees.length > 1 && (
            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Employee
              </label>
              <select
                {...register('user_id')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="">Select Employee</option>
                {Array.isArray(employees) && employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.full_name} ({employee.employee_id})
                  </option>
                ))}
              </select>
              {errors.user_id && (
                <p className="text-red-500 text-sm mt-1">{errors.user_id.message}</p>
              )}
            </div>
          )}
          
          {employees.length === 1 && (
            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Employee
              </label>
              <div className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-md text-textPrimary">
                {employees[0].full_name} ({employees[0].employee_id})
              </div>
              <input type="hidden" {...register('user_id')} value={employees[0].id} />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Leave Type
            </label>
            <select
              {...register('leave_type_id')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              disabled={!selectedEmployeeId}
            >
              <option value="">
                {!selectedEmployeeId ? 'Select Employee First' : 'Select Leave Type'}
              </option>
              {Array.isArray(availableLeaveTypes) && availableLeaveTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name} {type.is_unlimited ? '(Unlimited)' : `(${type.default_days} days)`}
                  {type.is_gender_specific && ` - ${type.applicable_gender} only`}
                </option>
              ))}
            </select>
            {errors.leave_type_id && (
              <p className="text-red-500 text-sm mt-1">{errors.leave_type_id.message}</p>
            )}
            {selectedEmployeeId && availableLeaveTypes.length === 0 && (
              <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                <p className="text-sm text-yellow-800">
                  No leave types available for {employeeGender} employees.
                </p>
              </div>
            )}
            {selectedLeaveTypeId && (
              <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-md">
                {(() => {
                  const selectedType = availableLeaveTypes.find(lt => lt.id === selectedLeaveTypeId);
                  return selectedType ? (
                    <div className="text-sm">
                      <p className="font-medium text-blue-800">
                        {selectedType.name} - {selectedType.is_unlimited ? 'Unlimited Leave' : `${selectedType.default_days} days per year`}
                      </p>
                      {selectedType.description && (
                        <p className="text-blue-600 mt-1">{selectedType.description}</p>
                      )}
                      {selectedType.is_gender_specific && (
                        <p className="text-blue-600 mt-1">
                          <span className="font-medium">Gender-specific:</span> {selectedType.applicable_gender} employees only
                        </p>
                      )}
                    </div>
                  ) : null;
                })()}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Year
            </label>
            <Input
              type="number"
              {...register('year', { valueAsNumber: true })}
              min="2020"
              max="2030"
              className="w-full"
            />
            {errors.year && (
              <p className="text-red-500 text-sm mt-1">{errors.year.message}</p>
            )}
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h4 className="text-sm font-medium text-textPrimary mb-3">Leave Balance Configuration</h4>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-textSecondary">Leave Type:</span>
                <span className="text-sm font-medium text-textPrimary">
                  {isUnlimited ? 'Unlimited' : 'Limited'}
                </span>
              </div>
              
              {!isUnlimited && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-textSecondary">Default Days:</span>
                  <span className="text-sm font-medium text-textPrimary">
                    {watch('remaining_days')} days
                  </span>
                </div>
              )}
              
              <div className="text-xs text-textSecondary">
                {isUnlimited 
                  ? 'This leave type provides unlimited days off'
                  : `This leave type provides ${watch('remaining_days')} days per year`
                }
              </div>
            </div>
            
            {/* Hidden inputs to ensure values are submitted */}
            <input type="hidden" {...register('is_unlimited')} />
            <input type="hidden" {...register('remaining_days', { valueAsNumber: true })} />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isLoading}
              disabled={isLoading}
            >
              {initialData ? 'Update Balance' : 'Assign Balance'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
