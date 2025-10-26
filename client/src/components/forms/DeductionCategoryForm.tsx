import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Alert } from '../ui/Alert';
import type { DeductionCategory } from '../../types';

const deductionCategorySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
});

type DeductionCategoryFormData = z.infer<typeof deductionCategorySchema>;

interface DeductionCategoryFormProps {
  initialData?: DeductionCategory;
  onSubmit: (data: DeductionCategoryFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const DeductionCategoryForm: React.FC<DeductionCategoryFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DeductionCategoryFormData>({
    resolver: zodResolver(deductionCategorySchema),
    defaultValues: {
      name: initialData?.name || '',
      description: initialData?.description || '',
    },
  });

  const handleFormSubmit = (data: DeductionCategoryFormData) => {
    onSubmit(data);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-textPrimary">
            {initialData ? 'Edit Deduction Category' : 'Add Deduction Category'}
          </h3>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600"
            disabled={isLoading}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Name *
            </label>
            <Input
              {...register('name')}
              placeholder="Enter category name"
              error={errors.name?.message}
              disabled={isLoading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Description
            </label>
            <textarea
              {...register('description')}
              placeholder="Enter category description"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
              rows={3}
              disabled={isLoading}
            />
            {errors.description && (
              <p className="text-red-500 text-sm mt-1">{errors.description.message}</p>
            )}
          </div>

          <div className="flex items-center gap-3 pt-4">
            <Button
              type="submit"
              isLoading={isLoading}
              disabled={isLoading}
            >
              {initialData ? 'Update Category' : 'Create Category'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isLoading}
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
