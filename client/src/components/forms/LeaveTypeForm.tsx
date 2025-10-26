import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Alert } from '../ui/Alert';
import type { LeaveType } from '../../types';

const leaveTypeSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  is_unlimited: z.boolean(),
  default_days: z.number().min(0, 'Default days must be 0 or greater').optional(),
  is_gender_specific: z.boolean(),
  applicable_gender: z.enum(['male', 'female']).optional(),
});

type LeaveTypeFormData = z.infer<typeof leaveTypeSchema>;

interface LeaveTypeFormProps {
  initialData?: LeaveType;
  onSubmit: (data: LeaveTypeFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const LeaveTypeForm: React.FC<LeaveTypeFormProps> = ({
  initialData,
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
    reset,
  } = useForm<LeaveTypeFormData>({
    resolver: zodResolver(leaveTypeSchema),
    defaultValues: initialData || {
      name: '',
      description: '',
      is_unlimited: false,
      default_days: 0,
      is_gender_specific: false,
      applicable_gender: undefined,
    },
  });

  const isUnlimited = watch('is_unlimited');
  const isGenderSpecific = watch('is_gender_specific');

  const handleFormSubmit = (data: LeaveTypeFormData) => {
    onSubmit(data);
    if (!initialData) {
      reset();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-textPrimary">
            {initialData ? 'Edit Leave Type' : 'Create Leave Type'}
          </h3>
          <button
            onClick={onCancel}
            className="text-textSecondary hover:text-textPrimary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Name *
              </label>
              <Input
                {...register('name')}
                placeholder="Enter leave type name"
                error={errors.name?.message}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Description
              </label>
              <Input
                {...register('description')}
                placeholder="Enter description (optional)"
                error={errors.description?.message}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Leave Type
              </label>
              <div className="space-y-2">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    value="limited"
                    checked={!isUnlimited}
                    onChange={() => setValue('is_unlimited', false)}
                    className="text-primary focus:ring-primary"
                  />
                  <span className="text-sm text-textPrimary">Limited Days</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    value="unlimited"
                    checked={isUnlimited}
                    onChange={() => setValue('is_unlimited', true)}
                    className="text-primary focus:ring-primary"
                  />
                  <span className="text-sm text-textPrimary">Unlimited</span>
                </label>
              </div>
            </div>

            {!isUnlimited && (
              <div>
                <label className="block text-sm font-medium text-textPrimary mb-1">
                  Default Days *
                </label>
                <Input
                  {...register('default_days', { valueAsNumber: true })}
                  type="number"
                  min="0"
                  placeholder="Enter default days"
                  error={errors.default_days?.message}
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Gender Specific
            </label>
            <div className="space-y-2">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="no"
                  checked={!isGenderSpecific}
                  onChange={() => setValue('is_gender_specific', false)}
                  className="text-primary focus:ring-primary"
                />
                <span className="text-sm text-textPrimary">Available to All</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="yes"
                  checked={isGenderSpecific}
                  onChange={() => setValue('is_gender_specific', true)}
                  className="text-primary focus:ring-primary"
                />
                <span className="text-sm text-textPrimary">Gender Specific</span>
              </label>
            </div>
          </div>

          {isGenderSpecific && (
            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Applicable Gender *
              </label>
              <div className="space-y-2">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    value="male"
                    {...register('applicable_gender')}
                    className="text-primary focus:ring-primary"
                  />
                  <span className="text-sm text-textPrimary">Male Only</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    value="female"
                    {...register('applicable_gender')}
                    className="text-primary focus:ring-primary"
                  />
                  <span className="text-sm text-textPrimary">Female Only</span>
                </label>
              </div>
              {errors.applicable_gender && (
                <p className="text-red-500 text-sm mt-1">{errors.applicable_gender.message}</p>
              )}
            </div>
          )}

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
