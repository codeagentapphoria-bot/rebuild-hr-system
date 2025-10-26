import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle, XCircle } from 'lucide-react';

import { Button } from '../ui/Button';

const approvalSchema = z.object({
  comments: z.string().optional(),
  approved_hours: z.number().min(0).optional(),
});

type ApprovalFormData = z.infer<typeof approvalSchema>;

interface OvertimeApprovalFormProps {
  request: any;
  onSubmit: (data: ApprovalFormData) => void;
  onDeny: (data: ApprovalFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const OvertimeApprovalForm: React.FC<OvertimeApprovalFormProps> = ({
  request,
  onSubmit,
  onDeny,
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
      approved_hours: request.requested_hours || 0,
    },
  });

  const handleApprove = (data: ApprovalFormData) => {
    onSubmit(data);
  };

  const handleDeny = (data: ApprovalFormData) => {
    onDeny(data);
  };

  return (
    <div className="space-y-6">
      {/* Request Details */}
      <div className="bg-gray-50 rounded-lg p-4 mb-6">
        <h4 className="font-semibold text-textPrimary mb-2">Request Details</h4>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-textSecondary">Employee:</span>
            <p className="font-medium">{request.employee_name || 'Unknown'}</p>
          </div>
          <div>
            <span className="text-textSecondary">Date:</span>
            <p className="font-medium">{new Date(request.date).toLocaleDateString()}</p>
          </div>
          <div>
            <span className="text-textSecondary">Requested Hours:</span>
            <p className="font-medium">{request.requested_hours} hours</p>
          </div>
          <div>
            <span className="text-textSecondary">Start Time:</span>
            <p className="font-medium">{request.start_time || 'N/A'}</p>
          </div>
          <div>
            <span className="text-textSecondary">End Time:</span>
            <p className="font-medium">{request.end_time || 'N/A'}</p>
          </div>
          <div>
            <span className="text-textSecondary">Status:</span>
            <p className="font-medium">{request.status}</p>
          </div>
        </div>
        <div className="mt-3">
          <span className="text-textSecondary">Reason:</span>
          <p className="font-medium mt-1">{request.reason}</p>
        </div>
      </div>

      <form className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-textPrimary mb-1">
            Approved Hours (optional)
          </label>
          <input
            {...register('approved_hours', { valueAsNumber: true })}
            type="number"
            step="0.5"
            min="0"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            placeholder={`Default: ${request.requested_hours} hours`}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-textPrimary mb-1">
            Comments
          </label>
          <textarea
            {...register('comments')}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            placeholder="Enter your comments (optional)"
          />
        </div>

        {/* Show action buttons for pending requests */}
        {request.status === 'pending' && (
          <div className="flex items-center gap-3 pt-4">
            <Button
              type="button"
              onClick={handleSubmit(handleApprove)}
              isLoading={isLoading}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Approve
            </Button>
            <Button
              type="button"
              onClick={handleSubmit(handleDeny)}
              isLoading={isLoading}
              variant="danger"
              className="flex-1"
            >
              <XCircle className="h-4 w-4 mr-2" />
              Reject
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
        )}
        {/* If already approved/denied, only show close button */}
        {(request.status === 'approved' || request.status === 'denied') && (
          <div className="flex items-center justify-end pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
            >
              Close
            </Button>
          </div>
        )}
      </form>
    </div>
  );
};
