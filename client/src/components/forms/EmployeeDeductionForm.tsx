import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Alert } from '../ui/Alert';
import type { Employee, DeductionType, EmployeeDeduction } from '../../types';

const employeeDeductionSchema = z.object({
  user_id: z.string().min(1, 'Employee is required'),
  deduction_type_id: z.string().min(1, 'Deduction type is required'),
  original_amount: z.number().positive('Original amount must be positive'),
  remaining_balance: z.number().min(0, 'Remaining balance cannot be negative'),
  monthly_deduction: z.number().positive('Monthly deduction must be positive'),
  loan_start_date: z.string().min(1, 'Loan start date is required'),
  loan_end_date: z.string().optional(),
});

type EmployeeDeductionFormData = z.infer<typeof employeeDeductionSchema>;

interface EmployeeDeductionFormProps {
  initialData?: EmployeeDeduction;
  employees: Employee[];
  deductionTypes: DeductionType[];
  onSubmit: (data: EmployeeDeductionFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const EmployeeDeductionForm: React.FC<EmployeeDeductionFormProps> = ({
  initialData,
  employees,
  deductionTypes,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<EmployeeDeductionFormData>({
    resolver: zodResolver(employeeDeductionSchema),
    defaultValues: initialData ? {
      user_id: initialData.user_id,
      deduction_type_id: initialData.deduction_type_id,
      original_amount: initialData.original_amount,
      remaining_balance: initialData.remaining_balance,
      monthly_deduction: initialData.monthly_deduction,
      loan_start_date: initialData.loan_start_date ? new Date(initialData.loan_start_date).toISOString().split('T')[0] : '',
      loan_end_date: initialData.loan_end_date ? new Date(initialData.loan_end_date).toISOString().split('T')[0] : '',
    } : {
      user_id: employees.length === 1 ? employees[0].id : '',
      deduction_type_id: '',
      original_amount: 0,
      remaining_balance: 0,
      monthly_deduction: 0,
      loan_start_date: '',
      loan_end_date: '',
    },
  });

  const handleFormSubmit = (data: EmployeeDeductionFormData) => {
    onSubmit(data);
    if (!initialData) {
      reset();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-textPrimary">
            {initialData ? 'Edit Deduction Assignment' : 'Assign Deduction to Employee'}
          </h3>
          <button
            onClick={onCancel}
            className="text-textSecondary hover:text-textPrimary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          {employees.length > 1 && (
            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Employee *
              </label>
              <select
                {...register('user_id')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="">Select an employee</option>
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
              Deduction Type *
            </label>
            <select
              {...register('deduction_type_id')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              <option value="">Select a deduction type</option>
              {Array.isArray(deductionTypes) && deductionTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
            {errors.deduction_type_id && (
              <p className="text-red-500 text-sm mt-1">{errors.deduction_type_id.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Original Amount *
            </label>
            <Input
              {...register('original_amount', { valueAsNumber: true })}
              type="number"
              step="0.01"
              placeholder="Enter original loan amount"
              error={errors.original_amount?.message}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Remaining Balance *
            </label>
            <Input
              {...register('remaining_balance', { valueAsNumber: true })}
              type="number"
              step="0.01"
              placeholder="Enter remaining balance"
              error={errors.remaining_balance?.message}
            />
            <p className="text-sm text-textSecondary mt-1">
              Usually same as original amount for new loans
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Monthly Deduction *
            </label>
            <Input
              {...register('monthly_deduction', { valueAsNumber: true })}
              type="number"
              step="0.01"
              placeholder="Enter monthly deduction amount"
              error={errors.monthly_deduction?.message}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Loan Start Date *
            </label>
            <Input
              {...register('loan_start_date')}
              type="date"
              error={errors.loan_start_date?.message}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Loan End Date
            </label>
            <Input
              {...register('loan_end_date')}
              type="date"
              error={errors.loan_end_date?.message}
            />
            <p className="text-sm text-textSecondary mt-1">
              Leave empty for indefinite loans
            </p>
          </div>

          {errors.root && (
            <Alert variant="error" title="Error">
              {errors.root.message}
            </Alert>
          )}

          <div className="flex items-center gap-3 pt-4">
            <Button
              type="submit"
              isLoading={isLoading}
              className="flex-1"
            >
              {initialData ? 'Update' : 'Assign'}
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