import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { BenefitCategory } from '../../types';

const benefitCategorySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
});

type BenefitCategoryFormData = z.infer<typeof benefitCategorySchema>;

interface BenefitCategoryFormProps {
  initialData?: BenefitCategory;
  onSubmit: (data: BenefitCategoryFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const BenefitCategoryForm: React.FC<BenefitCategoryFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BenefitCategoryFormData>({
    resolver: zodResolver(benefitCategorySchema),
    defaultValues: initialData || {
      name: '',
      description: '',
    },
  });

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-textPrimary">
            {initialData ? 'Edit Benefit Category' : 'Create Benefit Category'}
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
              placeholder="Enter category name"
              {...register('name')}
              error={errors.name?.message}
              required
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

          <div className="flex items-center gap-3 pt-4">
            <Button
              type="submit"
              isLoading={isLoading}
              className="flex-1"
            >
              {initialData ? 'Update Category' : 'Create Category'}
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
