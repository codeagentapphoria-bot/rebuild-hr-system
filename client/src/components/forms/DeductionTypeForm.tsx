import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Alert } from '../ui/Alert';
import type { DeductionType, DeductionCategory } from '../../types';

const deductionTypeSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  category_id: z.string().min(1, 'Category is required'),
  is_active: z.boolean().default(true),
});

type DeductionTypeFormData = z.infer<typeof deductionTypeSchema>;

interface DeductionTypeFormProps {
  initialData?: DeductionType;
  deductionCategories: DeductionCategory[];
  onSubmit: (data: DeductionTypeFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const DeductionTypeForm: React.FC<DeductionTypeFormProps> = ({
  initialData,
  deductionCategories,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<DeductionTypeFormData>({
    resolver: zodResolver(deductionTypeSchema),
    defaultValues: initialData || {
      name: '',
      description: '',
      category_id: '',
      is_active: true,
    },
  });

  const handleFormSubmit = (data: DeductionTypeFormData) => {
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
            {initialData ? 'Edit Deduction Type' : 'Create Deduction Type'}
          </h3>
          <button
            onClick={onCancel}
            className="text-textSecondary hover:text-textPrimary"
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
              placeholder="Enter deduction type name"
              error={errors.name?.message}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Description
            </label>
            <textarea
              {...register('description')}
              placeholder="Enter description (optional)"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              rows={3}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Category *
            </label>
            <select
              {...register('category_id')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              <option value="">Select a category</option>
              {Array.isArray(deductionCategories) && deductionCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {errors.category_id && (
              <p className="text-red-500 text-sm mt-1">{errors.category_id.message}</p>
            )}
          </div>

          <div className="flex items-center">
            <input
              {...register('is_active')}
              type="checkbox"
              id="is_active"
              className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded"
            />
            <label htmlFor="is_active" className="ml-2 block text-sm text-textPrimary">
              Active
            </label>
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
              {initialData ? 'Update' : 'Create'}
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