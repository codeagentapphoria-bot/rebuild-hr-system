import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { PayrollPeriod } from '../../types';

const payrollPeriodSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().min(1, 'End date is required'),
  status: z.enum(['draft', 'active', 'closed']).default('draft'),
});

type PayrollPeriodFormData = z.infer<typeof payrollPeriodSchema>;

interface PayrollPeriodFormProps {
  initialData?: PayrollPeriod;
  onSubmit: (data: PayrollPeriodFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const PayrollPeriodForm: React.FC<PayrollPeriodFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PayrollPeriodFormData>({
    resolver: zodResolver(payrollPeriodSchema),
    defaultValues: initialData || {
      name: '',
      description: '',
      start_date: '',
      end_date: '',
      status: 'draft',
    },
  });

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-textPrimary">
            {initialData ? 'Edit Payroll Period' : 'Create Payroll Period'}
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
          <div>
            <Input
              label="Name"
              placeholder="Enter period name"
              {...register('name')}
              error={errors.name?.message}
            />
          </div>

          <div>
            <Input
              label="Description"
              placeholder="Enter description (optional)"
              {...register('description')}
              error={errors.description?.message}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Input
                label="Start Date"
                type="date"
                {...register('start_date')}
                error={errors.start_date?.message}
              />
            </div>
            <div>
              <Input
                label="End Date"
                type="date"
                {...register('end_date')}
                error={errors.end_date?.message}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Status
            </label>
            <select
              {...register('status')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="closed">Closed</option>
            </select>
            {errors.status && (
              <p className="text-red-500 text-sm mt-1">{errors.status.message}</p>
            )}
          </div>

          <div className="flex items-center gap-3 pt-4">
            <Button
              type="submit"
              isLoading={isLoading}
              className="flex-1"
            >
              {initialData ? 'Update Period' : 'Create Period'}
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