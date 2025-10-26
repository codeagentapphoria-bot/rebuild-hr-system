import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';

import { Button } from '../ui/Button';
import type { PayrollPeriod } from '../../types';

const payrollGenerationSchema = z.object({
  periodId: z.string().min(1, 'Period is required'),
  includeBenefits: z.boolean().default(true),
  includeDeductions: z.boolean().default(true),
  notes: z.string().optional(),
});

type PayrollGenerationFormData = z.infer<typeof payrollGenerationSchema>;

interface PayrollGenerationFormProps {
  periods: PayrollPeriod[];
  onSubmit: (data: PayrollGenerationFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const PayrollGenerationForm: React.FC<PayrollGenerationFormProps> = ({
  periods,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PayrollGenerationFormData>({
    resolver: zodResolver(payrollGenerationSchema),
    defaultValues: {
      periodId: '',
      includeBenefits: true,
      includeDeductions: true,
      notes: '',
    },
  });

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-textPrimary">
            Generate Payroll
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
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Payroll Period
            </label>
            <select
              {...register('periodId')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              <option value="">Select Period</option>
              {periods.map((period) => (
                <option key={period.id} value={period.id}>
                  {period.name} ({new Date(period.start_date).toLocaleDateString()} - {new Date(period.end_date).toLocaleDateString()})
                </option>
              ))}
            </select>
            {errors.periodId && (
              <p className="text-red-500 text-sm mt-1">{errors.periodId.message}</p>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center">
              <input
                type="checkbox"
                {...register('includeBenefits')}
                className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded"
              />
              <label className="ml-2 text-sm text-textPrimary">
                Include Benefits
              </label>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                {...register('includeDeductions')}
                className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded"
              />
              <label className="ml-2 text-sm text-textPrimary">
                Include Deductions
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Notes (Optional)
            </label>
            <textarea
              {...register('notes')}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              placeholder="Enter any notes about this payroll generation"
            />
            {errors.notes && (
              <p className="text-red-500 text-sm mt-1">{errors.notes.message}</p>
            )}
          </div>

          <div className="flex items-center gap-3 pt-4">
            <Button
              type="submit"
              isLoading={isLoading}
              className="flex-1"
            >
              Generate Payroll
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