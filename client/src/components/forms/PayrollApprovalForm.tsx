import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, CheckCircle } from 'lucide-react';

import { Button } from '../ui/Button';
import type { PayrollRecord } from '../../types';

const approvalSchema = z.object({
  comments: z.string().min(1, 'Comments are required'),
});

type ApprovalFormData = z.infer<typeof approvalSchema>;

interface PayrollApprovalFormProps {
  record: PayrollRecord;
  onSubmit: (data: ApprovalFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const PayrollApprovalForm: React.FC<PayrollApprovalFormProps> = ({
  record,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ApprovalFormData>({
    resolver: zodResolver(approvalSchema),
    defaultValues: {
      comments: '',
    },
  });

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-textPrimary">
            Approve Payroll Record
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

        {/* Record Details */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <h4 className="font-semibold text-textPrimary mb-2">Payroll Details</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-textSecondary">Employee:</span>
              <p className="font-medium">{record.employee_name}</p>
            </div>
            <div>
              <span className="text-textSecondary">Employee ID:</span>
              <p className="font-medium">{record.employee_id_number}</p>
            </div>
            <div>
              <span className="text-textSecondary">Department:</span>
              <p className="font-medium">{record.department_name}</p>
            </div>
            <div>
              <span className="text-textSecondary">Monthly Salary:</span>
              <p className="font-medium">${record.monthly_salary.toLocaleString()}</p>
            </div>
            <div>
              <span className="text-textSecondary">Total Hours:</span>
              <p className="font-medium">{record.total_hours}</p>
            </div>
            <div>
              <span className="text-textSecondary">Gross Pay:</span>
              <p className="font-medium">${record.gross_pay.toLocaleString()}</p>
            </div>
            <div>
              <span className="text-textSecondary">Benefits:</span>
              <p className="font-medium">${record.total_benefits.toLocaleString()}</p>
            </div>
            <div>
              <span className="text-textSecondary">Deductions:</span>
              <p className="font-medium">${record.total_deductions.toLocaleString()}</p>
            </div>
            <div className="col-span-2">
              <span className="text-textSecondary">Net Pay:</span>
              <p className="font-medium text-lg text-green-600">${record.net_pay.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Approval Comments
            </label>
            <textarea
              {...register('comments')}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              placeholder="Enter your approval comments"
            />
            {errors.comments && (
              <p className="text-red-500 text-sm mt-1">{errors.comments.message}</p>
            )}
          </div>

          <div className="flex items-center gap-3 pt-4">
            <Button
              type="submit"
              isLoading={isLoading}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Approve Payroll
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