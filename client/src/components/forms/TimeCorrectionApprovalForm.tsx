import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, CheckCircle, XCircle } from 'lucide-react';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { TimeCorrectionRequest } from '../../types';

const timeCorrectionApprovalSchema = z.object({
  approved_time: z.string().min(1, 'Approved time is required'),
  approval_comments: z.string().min(1, 'Approval comments are required').max(500, 'Comments must be less than 500 characters'),
});

type TimeCorrectionApprovalData = z.infer<typeof timeCorrectionApprovalSchema>;

interface TimeCorrectionApprovalFormProps {
  request: TimeCorrectionRequest;
  onApprove: (data: TimeCorrectionApprovalData) => void;
  onDeny: (data: TimeCorrectionApprovalData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const TimeCorrectionApprovalForm: React.FC<TimeCorrectionApprovalFormProps> = ({
  request,
  onApprove,
  onDeny,
  onCancel,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<TimeCorrectionApprovalData>({
    resolver: zodResolver(timeCorrectionApprovalSchema),
    defaultValues: {
      approved_time: request.requested_time,
      approval_comments: '',
    },
  });

  const handleApprove = (data: TimeCorrectionApprovalData) => {
    onApprove(data);
    reset();
  };

  const handleDeny = (data: TimeCorrectionApprovalData) => {
    onDeny(data);
    reset();
  };

  const handleCancel = () => {
    reset();
    onCancel();
  };

  const getCorrectionTypeLabel = (type: string) => {
    switch (type) {
      case 'morning_in': return 'Morning Clock In';
      case 'morning_out': return 'Morning Clock Out';
      case 'afternoon_in': return 'Afternoon Clock In';
      case 'afternoon_out': return 'Afternoon Clock Out';
      default: return type;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-textPrimary">
            Review Time Correction Request
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCancel}
            className="p-1"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form className="space-y-4">
          {/* Request Details */}
          <div className="bg-gray-50 p-4 rounded-md">
            <h4 className="font-medium text-textPrimary mb-3">Request Details</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-textSecondary">Employee:</p>
                <p className="font-medium">{request.employee_name || 'Unknown Employee'}</p>
              </div>
              <div>
                <p className="text-textSecondary">Date:</p>
                <p className="font-medium">{new Date(request.date).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-textSecondary">Correction Type:</p>
                <p className="font-medium">{getCorrectionTypeLabel(request.correction_type)}</p>
              </div>
              <div>
                <p className="text-textSecondary">Requested Time:</p>
                <p className="font-medium">{request.requested_time}</p>
              </div>
              <div className="col-span-2">
                <p className="text-textSecondary">Reason:</p>
                <p className="font-medium">{request.reason}</p>
              </div>
            </div>
          </div>

          {/* Approved Time */}
          <div>
            <label htmlFor="approved_time" className="block text-sm font-medium text-textPrimary mb-2">
              Approved Time *
            </label>
            <Input
              id="approved_time"
              type="time"
              {...register('approved_time')}
              error={errors.approved_time?.message}
            />
            <p className="text-xs text-textSecondary mt-1">
              Modify the requested time if needed (between 06:00 and 20:00)
            </p>
          </div>

          {/* Approval Comments */}
          <div>
            <label htmlFor="approval_comments" className="block text-sm font-medium text-textPrimary mb-2">
              Approval Comments *
            </label>
            <textarea
              id="approval_comments"
              {...register('approval_comments')}
              placeholder="Provide comments explaining your decision..."
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
            />
            {errors.approval_comments && (
              <p className="text-sm text-red-600 mt-1">{errors.approval_comments.message}</p>
            )}
            <p className="text-xs text-textSecondary mt-1">
              Explain your decision to approve or deny this request
            </p>
          </div>

          {/* Form Actions */}
          <div className="flex items-center gap-3 pt-4">
            <Button
              type="button"
              onClick={handleSubmit(handleApprove)}
              isLoading={isLoading}
              className="flex-1"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Approve Request
            </Button>
            <Button
              type="button"
              onClick={handleSubmit(handleDeny)}
              isLoading={isLoading}
              variant="outline"
              className="flex-1"
            >
              <XCircle className="h-4 w-4 mr-2" />
              Deny Request
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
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
