import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, User, Building, Mail, Briefcase, Crown } from 'lucide-react';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { DepartmentHead, Department } from '../../types';

const departmentHeadSchema = z.object({
  email: z.string().email('Invalid email address'),
  full_name: z.string().min(1, 'Full name is required'),
  position: z.string().min(1, 'Position is required'),
  gender: z.enum(['male', 'female']).optional(),
  department_id: z.string().min(1, 'Department is required'),
  is_active: z.boolean().default(true),
});

type DepartmentHeadFormData = z.infer<typeof departmentHeadSchema>;

interface DepartmentHeadFormProps {
  initialData?: DepartmentHead;
  onSubmit: (data: DepartmentHeadFormData) => void;
  onCancel: () => void;
  departments: Department[];
  isLoading?: boolean;
}

export const DepartmentHeadForm: React.FC<DepartmentHeadFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  departments,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DepartmentHeadFormData>({
    resolver: zodResolver(departmentHeadSchema),
    defaultValues: initialData ? {
      email: initialData.email,
      full_name: initialData.full_name,
      position: initialData.position,
      gender: initialData.gender || 'male',
      department_id: initialData.department_id,
      is_active: initialData.is_active,
    } : {
      email: '',
      full_name: '',
      position: '',
      gender: 'male',
      department_id: '',
      is_active: true,
    },
  });

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                <Crown className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-textPrimary">
                  {initialData ? 'Edit Department Head' : 'Add Department Head'}
                </h2>
                <p className="text-sm text-textSecondary">
                  {initialData ? 'Update department head information' : 'Create a new department head account'}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={onCancel}
              className="p-2"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {!initialData && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-blue-800">
                    Department Head Account Creation
                  </h3>
                  <div className="mt-1 text-sm text-blue-700">
                    <p>
                      This form creates department head accounts. The system will automatically:
                    </p>
                    <ul className="mt-2 list-disc list-inside space-y-1">
                      <li>Set role as "Department Head" (no employee ID or salary)</li>
                      <li>Generate a temporary password</li>
                      <li>Send a setup email to the department head</li>
                      <li>Allow the department head to create their own password</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="Enter email address"
                  leftIcon={<Mail className="h-4 w-4 text-textSecondary" />}
                  {...register('email')}
                  error={errors.email?.message}
                />
              </div>

              <div>
                <Input
                  label="Full Name"
                  type="text"
                  placeholder="Enter full name"
                  leftIcon={<User className="h-4 w-4 text-textSecondary" />}
                  {...register('full_name')}
                  error={errors.full_name?.message}
                />
              </div>

              <div>
                <Input
                  label="Position"
                  type="text"
                  placeholder="Enter position"
                  leftIcon={<Briefcase className="h-4 w-4 text-textSecondary" />}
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

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_active"
                  {...register('is_active')}
                  className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded"
                />
                <label htmlFor="is_active" className="ml-2 block text-sm text-textPrimary">
                  Active
                </label>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-4">
              <Button
                type="submit"
                isLoading={isLoading}
                className="flex-1"
              >
                {initialData ? 'Update Department Head' : 'Create Department Head'}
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
    </div>
  );
};