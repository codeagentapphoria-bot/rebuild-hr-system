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
  monthly_salary: z.preprocess(
    (val) => val === '' || val === undefined ? undefined : Number(val),
    z.number().min(0, 'Salary must be positive').optional()
  ),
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
      role: 'employee',
      department_id: initialData.department_id,
      monthly_salary: initialData.role === 'employee' ? (initialData.monthly_salary || initialData.salary || undefined) : undefined,
      is_active: initialData.is_active,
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

  const handleFormSubmit = (data: EmployeeFormData) => {
    console.log('Form data before cleanup:', data);
    
    // Clean up the data
    const cleanedData: any = {};
    
    // Process each field
    for (const [key, value] of Object.entries(data)) {
      // Skip undefined values
      if (value === undefined) continue;
      
      // For department_id, convert empty string to null
      if (key === 'department_id') {
        cleanedData[key] = value === '' ? null : value;
      }
      // For gender, keep as is
      else if (key === 'gender') {
        cleanedData[key] = value;
      }
      // For monthly_salary, skip if NaN or empty
      else if (key === 'monthly_salary') {
        if (value !== '' && value !== null && !(typeof value === 'number' && isNaN(value))) {
          cleanedData[key] = value;
        }
      }
      // For other fields, skip empty strings
      else if (value !== '') {
        cleanedData[key] = value;
      }
    }

    console.log('Form submitted with cleaned data:', cleanedData);
    console.log('Data keys:', Object.keys(cleanedData));
    
    onSubmit(cleanedData);
  };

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

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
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