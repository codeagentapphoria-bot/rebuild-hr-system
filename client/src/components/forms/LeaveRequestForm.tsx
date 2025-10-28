import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';

import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { Input } from '../ui/Input';
import type { Employee, LeaveType, LeaveRequest } from '../../types';

const leaveRequestSchema = z.object({
  user_id: z.string().optional(), // Optional for employee self-service
  leave_type_id: z.string().min(1, 'Leave type is required'),
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().min(1, 'End date is required'),
  total_days: z.number().min(1, 'Total days must be at least 1'),
  reason: z.string().min(1, 'Reason is required'),
});

type LeaveRequestFormData = z.infer<typeof leaveRequestSchema>;

interface LeaveRequestFormProps {
  employees: Employee[];
  leaveTypes: LeaveType[];
  leaveBalances?: any[]; // Employee leave balances for showing remaining days
  initialData?: LeaveRequest;
  onSubmit: (data: LeaveRequestFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
  isEmployeeSelfService?: boolean; // New prop to indicate if this is employee self-service
  submitError?: string | null;
}

export const LeaveRequestForm: React.FC<LeaveRequestFormProps> = ({
  employees,
  leaveTypes,
  leaveBalances = [],
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
  isEmployeeSelfService = false,
  submitError,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<LeaveRequestFormData>({
    resolver: zodResolver(leaveRequestSchema),
    defaultValues: initialData ? {
      user_id: initialData.user_id,
      leave_type_id: initialData.leave_type_id,
      start_date: initialData.start_date,
      end_date: initialData.end_date,
      total_days: initialData.total_days,
      reason: initialData.reason,
    } : {
      user_id: '',
      leave_type_id: '',
      start_date: '',
      end_date: '',
      total_days: 1,
      reason: '',
    },
  });

  const startDate = watch('start_date');
  const endDate = watch('end_date');

  // Calculate total days when dates change
  React.useEffect(() => {
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      
      // Ensure end date is not before start date
      if (end < start) {
        setValue('total_days', 0);
        return;
      }
      
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      
      if (diffDays > 0) {
        setValue('total_days', diffDays);
      }
    }
  }, [startDate, endDate, setValue]);

  const selectedLeaveTypeId = watch('leave_type_id');
  
  // Get selected leave type for date validation
  const selectedLeaveType = leaveTypes.find(lt => lt.id === selectedLeaveTypeId);
  
  // Calculate minimum date based on leave type
  const getMinDate = () => {
    const today = new Date();
    const todayString = today.toISOString().split('T')[0];
    
    // For sick leave or emergency leave, allow same day
    if (selectedLeaveType && (
      selectedLeaveType.name.toLowerCase().includes('sick') ||
      selectedLeaveType.name.toLowerCase().includes('emergency')
    )) {
      return todayString;
    }
    
    // For other leave types, require 7 days advance notice
    const oneWeekFromNow = new Date();
    oneWeekFromNow.setDate(oneWeekFromNow.getDate() + 7);
    return oneWeekFromNow.toISOString().split('T')[0];
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-textPrimary">
            {initialData ? 'Edit Leave Request' : 'Create Leave Request'}
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={onCancel}
            className="p-1"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {submitError && (
            <Alert variant="error" title="Submission Failed">
              {submitError}
            </Alert>
          )}
          {!isEmployeeSelfService && (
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
                    {employee.full_name}
                  </option>
                ))}
              </select>
              {errors.user_id && (
                <p className="text-red-500 text-sm mt-1">{errors.user_id.message}</p>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Leave Type
            </label>
            <select
              {...register('leave_type_id')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              <option value="">Select Leave Type</option>
              {Array.isArray(leaveTypes) ? leaveTypes.map((type) => {
                const balance = leaveBalances.find(b => b.leave_type_id === type.id);
                const remainingDays = balance ? (balance.is_unlimited ? 'Unlimited' : balance.remaining_days) : 0;
                return (
                  <option key={type.id} value={type.id}>
                    {type.name} ({remainingDays} days remaining)
                  </option>
                );
              }) : null}
            </select>
            {errors.leave_type_id && (
              <p className="text-red-500 text-sm mt-1">{errors.leave_type_id.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Input
                label="Start Date"
                type="date"
                {...register('start_date')}
                error={errors.start_date?.message}
                min={getMinDate()}
              />
            </div>
            <div>
              <Input
                label="End Date"
                type="date"
                {...register('end_date')}
                error={errors.end_date?.message}
                min={getMinDate()}
              />
            </div>
          </div>
          
          {selectedLeaveType && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
              <p className="text-sm text-blue-800">
                {selectedLeaveType.name.toLowerCase().includes('sick') || 
                 selectedLeaveType.name.toLowerCase().includes('emergency') 
                  ? 'This leave type allows same-day requests.'
                  : 'This leave type requires at least 7 days advance notice.'
                }
              </p>
            </div>
          )}

          <div>
            <Input
              label="Total Days (Auto-calculated)"
              type="number"
              min="1"
              {...register('total_days', { valueAsNumber: true })}
              error={errors.total_days?.message}
              readOnly
              className="bg-gray-50 cursor-not-allowed"
            />
            <p className="text-xs text-textSecondary mt-1">
              Total days are automatically calculated based on your selected date range
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Reason
            </label>
            <textarea
              {...register('reason')}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              placeholder="Enter reason for leave"
            />
            {errors.reason && (
              <p className="text-red-500 text-sm mt-1">{errors.reason.message}</p>
            )}
          </div>

          <div className="flex items-center gap-3 pt-4">
            <Button
              type="submit"
              isLoading={isLoading}
              className="flex-1"
            >
              {initialData ? 'Update Request' : 'Create Request'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};