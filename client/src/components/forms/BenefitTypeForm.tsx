import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import type { BenefitType, BenefitCategory } from '../../types';

const benefitTypeSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  value: z.number().min(0, 'Value must be positive'),
  frequency: z.enum(['monthly', 'yearly'], {
    required_error: 'Frequency is required',
  }),
  category_id: z.string().min(1, 'Category is required'),
  payment_month: z.number().min(1).max(12).optional(),
  payment_day: z.number().min(1).max(31).optional(),
  is_active: z.boolean().default(true),
  is_taxable: z.boolean().default(false),
});

type BenefitTypeFormData = z.infer<typeof benefitTypeSchema>;

interface BenefitTypeFormProps {
  initialData?: BenefitType;
  categories: BenefitCategory[];
  onSubmit: (data: BenefitTypeFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const BenefitTypeForm: React.FC<BenefitTypeFormProps> = ({
  initialData,
  categories,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<BenefitTypeFormData>({
    resolver: zodResolver(benefitTypeSchema),
    defaultValues: initialData || {
      name: '',
      description: '',
      value: 0,
      frequency: 'monthly',
      category_id: '',
      payment_month: undefined,
      payment_day: undefined,
      is_active: true,
      is_taxable: false,
    },
  });

  const frequency = watch('frequency');
  const categoryOptions = categories.map(cat => ({
    value: cat.id,
    label: cat.name,
  }));

  const frequencyOptions = [
    { value: 'monthly', label: 'Monthly' },
    { value: 'yearly', label: 'Yearly' },
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-textPrimary">
            {initialData ? 'Edit Benefit Type' : 'Create Benefit Type'}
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
              placeholder="Enter benefit type name"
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

          <div>
            <Input
              label="Value"
              type="number"
              step="0.01"
              placeholder="Enter value"
              {...register('value', { valueAsNumber: true })}
              error={errors.value?.message}
            />
          </div>

          <div>
            <Select
              label="Frequency"
              placeholder="Select frequency"
              options={frequencyOptions}
              value={frequency}
              onChange={(value) => setValue('frequency', value as 'monthly' | 'yearly')}
              error={errors.frequency?.message}
              required
            />
          </div>

          <div>
            <Select
              label="Category"
              placeholder="Select category"
              options={categoryOptions}
              value={watch('category_id')}
              onChange={(value) => setValue('category_id', value)}
              error={errors.category_id?.message}
              required
            />
          </div>

          {frequency === 'yearly' && (
            <>
              <div>
                <Input
                  label="Payment Month"
                  type="number"
                  min="1"
                  max="12"
                  placeholder="Enter payment month (1-12)"
                  {...register('payment_month', { valueAsNumber: true })}
                  error={errors.payment_month?.message}
                />
              </div>
              <div>
                <Input
                  label="Payment Day"
                  type="number"
                  min="1"
                  max="31"
                  placeholder="Enter payment day (1-31)"
                  {...register('payment_day', { valueAsNumber: true })}
                  error={errors.payment_day?.message}
                />
              </div>
            </>
          )}

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                {...register('is_active')}
                className="rounded border-gray-300 text-primary focus:ring-primary"
              />
              <span className="text-sm text-textPrimary">Active</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                {...register('is_taxable')}
                className="rounded border-gray-300 text-primary focus:ring-primary"
              />
              <span className="text-sm text-textPrimary">Taxable</span>
            </label>
          </div>

          <div className="flex items-center gap-3 pt-4">
            <Button
              type="submit"
              isLoading={isLoading}
              className="flex-1"
            >
              {initialData ? 'Update Type' : 'Create Type'}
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