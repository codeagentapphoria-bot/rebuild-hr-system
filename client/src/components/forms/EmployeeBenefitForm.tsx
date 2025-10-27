import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { Employee, BenefitType, EmployeeBenefit } from '../../types';

const employeeBenefitSchema = z.object({
  user_id: z.string().min(1, 'Employee is required'),
  benefit_type_id: z.string().min(1, 'Benefit type is required'),
});

type EmployeeBenefitFormData = z.infer<typeof employeeBenefitSchema>;

interface EmployeeBenefitFormProps {
  initialData?: EmployeeBenefit;
  employees: Employee[];
  benefitTypes: BenefitType[];
  onSubmit: (data: EmployeeBenefitFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const EmployeeBenefitForm: React.FC<EmployeeBenefitFormProps> = ({
  initialData,
  employees,
  benefitTypes,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EmployeeBenefitFormData>({
    resolver: zodResolver(employeeBenefitSchema),
    defaultValues: initialData || {
      user_id: employees.length === 1 ? employees[0].id : '',
      benefit_type_id: '',
    },
  });

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-textPrimary">
            {initialData ? 'Edit Benefit Assignment' : 'Assign Benefit'}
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
                {employees.map((employee) => (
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
          
          {employees.length === 1 && (
            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Employee
              </label>
              <div className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-md text-textPrimary">
                {employees[0].full_name}
              </div>
              <input type="hidden" {...register('user_id')} value={employees[0].id} />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Benefit Type
            </label>
            <select
              {...register('benefit_type_id')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              <option value="">Select Benefit Type</option>
              {benefitTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
            {errors.benefit_type_id && (
              <p className="text-red-500 text-sm mt-1">{errors.benefit_type_id.message}</p>
            )}
          </div>


          <div className="flex items-center gap-3 pt-4">
            <Button
              type="submit"
              isLoading={isLoading}
              className="flex-1"
            >
              {initialData ? 'Update Assignment' : 'Assign Benefit'}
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