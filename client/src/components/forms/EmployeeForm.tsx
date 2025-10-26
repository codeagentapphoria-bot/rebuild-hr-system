import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { Employee, Department } from '../../types';

const employeeSchema = z.object({
  email: z.string().email('Invalid email address'),
  full_name: z.string().min(1, 'Full name is required'),
  position: z.string().min(1, 'Position is required'),
  gender: z.enum(['male', 'female']).optional(),
  role: z.enum(['employee']).default('employee'),
  department_id: z.string().min(1, 'Department is required'),
  monthly_salary: z.number().min(0, 'Salary must be positive').optional(),
  is_active: z.boolean().default(true),
});

type EmployeeFormData = z.infer<typeof employeeSchema>;

interface EmployeeFormProps {
  initialData?: Employee;
  departments: Department[];
  onSubmit: (data: EmployeeFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const EmployeeForm: React.FC<EmployeeFormProps> = ({
  initialData,
  departments,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<EmployeeFormData>({
    resolver: zodResolver(employeeSchema),
    defaultValues: initialData ? {
      email: initialData.email,
      full_name: initialData.full_name,
      position: initialData.position,
      gender: initialData.gender || 'male',
      role: initialData.role,
      department_id: initialData.department_id,
      monthly_salary: initialData.role === 'employee' ? (initialData.salary || 0) : undefined,
    } : {
      email: '',
      full_name: '',
      position: '',
      gender: 'male',
      role: 'employee',
      department_id: '',
      monthly_salary: undefined,
      is_active: true,
    },
  });

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-textPrimary">
            {initialData ? 'Edit Employee' : 'Create Employee'}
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
          {!initialData && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-blue-800">
                    Employee Account Creation
                  </h3>
                  <div className="mt-1 text-sm text-blue-700">
                    <p>
                      This form creates employee accounts. The system will automatically:
                    </p>
                    <ul className="mt-2 list-disc list-inside space-y-1">
                      <li>Set role as "Employee" (HR and Department Head roles are created separately)</li>
                      <li>Generate a unique employee ID (EMP-YEAR-0000001)</li>
                      <li>Generate a temporary password</li>
                      <li>Send a setup email to the employee</li>
                      <li>Allow the employee to create their own password</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Input
                label="Email"
                type="email"
                placeholder="Enter email address"
                {...register('email')}
                error={errors.email?.message}
              />
            </div>

            <div>
              <Input
                label="Full Name"
                placeholder="Enter full name"
                {...register('full_name')}
                error={errors.full_name?.message}
              />
            </div>

            <div>
              <Input
                label="Position"
                placeholder="Enter position"
                {...register('position')}
                error={errors.position?.message}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Gender
              </label>
              <select
                {...register('gender')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
              {errors.gender && (
                <p className="text-red-500 text-sm mt-1">{errors.gender.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Role
              </label>
              <select
                {...register('role')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="employee">Employee</option>
              </select>
              {errors.role && (
                <p className="text-red-500 text-sm mt-1">{errors.role.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Department
              </label>
              <select
                {...register('department_id')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="">Select Department</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
              {errors.department_id && (
                <p className="text-red-500 text-sm mt-1">{errors.department_id.message}</p>
              )}
            </div>

            {watch('role') === 'employee' && (
              <div>
                <Input
                  label="Monthly Salary"
                  type="number"
                  step="0.01"
                  placeholder="Enter monthly salary"
                  {...register('monthly_salary', { valueAsNumber: true })}
                  error={errors.monthly_salary?.message}
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 pt-4">
            <Button
              type="submit"
              isLoading={isLoading}
              className="flex-1"
            >
              {initialData ? 'Update Employee' : 'Create Employee'}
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