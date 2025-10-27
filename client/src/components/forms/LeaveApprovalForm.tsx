import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, CheckCircle, XCircle } from 'lucide-react';

import { Button } from '../ui/Button';
import type { LeaveRequest, Employee } from '../../types';

const approvalSchema = z.object({
  action: z.enum(['approve', 'deny']),
  comments: z.string().optional(),
});

type ApprovalFormData = z.infer<typeof approvalSchema>;

interface LeaveApprovalFormProps {
  request: LeaveRequest;
  employee?: Employee;
  onSubmit: (data: ApprovalFormData) => void;
  onDeny: (data: ApprovalFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const LeaveApprovalForm: React.FC<LeaveApprovalFormProps> = ({
  request,
  employee,
  onSubmit,
  onDeny,
  onCancel,
  isLoading = false,
}) => {
  const [isActionInProgress, setIsActionInProgress] = useState(false);
  
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ApprovalFormData>({
    resolver: zodResolver(approvalSchema),
    defaultValues: {
      action: 'approve',
      comments: '',
    },
  });

  const handleApprove = (data: ApprovalFormData) => {
    if (isActionInProgress || isLoading) {
      console.log('Action already in progress, ignoring duplicate call');
      return;
    }
    setIsActionInProgress(true);
    // Only send comments to backend API
    onSubmit({ comments: data.comments });
  };

  const handleDeny = (data: ApprovalFormData) => {
    if (isActionInProgress || isLoading) {
      console.log('Action already in progress, ignoring duplicate call');
      return;
    }
    setIsActionInProgress(true);
    // Only send comments to backend API
    onDeny({ comments: data.comments });
  };

  // Prevent form submission on button click
  const handleButtonClick = (action: 'approve' | 'deny', e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (isActionInProgress || isLoading) {
      console.log('Action already in progress, ignoring duplicate call');
      return;
    }
    
    // Get form data manually - only send comments for backend API
    const formData = {
      comments: (document.querySelector('textarea[name="comments"]') as HTMLTextAreaElement)?.value || ''
    };
    
    if (action === 'approve') {
      handleApprove(formData);
    } else {
      handleDeny(formData);
    }
  };

  // Reset action state when loading changes or form is closed
  useEffect(() => {
    if (!isLoading) {
      setIsActionInProgress(false);
    }
  }, [isLoading]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-textPrimary">Review Leave Request</h2>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
        <div className="p-6 space-y-6">

        {/* Request Details */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <h4 className="font-semibold text-textPrimary mb-2">Request Details</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-textSecondary">Employee:</span>
              <p className="font-medium">{employee?.full_name || (request as any).employee_name || 'Unknown'}</p>
            </div>
            <div>
              <span className="text-textSecondary">Leave Type:</span>
              <p className="font-medium">{(request as any).leave_type_name || request.leave_type_id}</p>
            </div>
            <div>
              <span className="text-textSecondary">Start Date:</span>
              <p className="font-medium">{new Date(request.start_date).toLocaleDateString()}</p>
            </div>
            <div>
              <span className="text-textSecondary">End Date:</span>
              <p className="font-medium">{new Date(request.end_date).toLocaleDateString()}</p>
            </div>
            <div>
              <span className="text-textSecondary">Total Days:</span>
              <p className="font-medium">{request.total_days}</p>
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
              Comments
            </label>
            <textarea
              {...register('comments')}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              placeholder="Enter your comments (optional)"
            />
          </div>

          {/* Show action buttons for department head to approve/deny */}
          {request.status === 'pending_department_head' && (
            <div className="flex items-center gap-3 pt-4">
              <Button
                type="button"
                onClick={(e) => handleButtonClick('approve', e)}
                isLoading={isLoading || isActionInProgress}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Approve
              </Button>
              <Button
                type="button"
                onClick={(e) => handleButtonClick('deny', e)}
                isLoading={isLoading || isActionInProgress}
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
          {/* Show action buttons for HR to approve/deny (after department head approval) */}
          {request.status === 'approved_department_head' && (
            <div className="flex items-center gap-3 pt-4">
              <Button
                type="button"
                onClick={(e) => handleButtonClick('approve', e)}
                isLoading={isLoading || isActionInProgress}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Approve
              </Button>
              <Button
                type="button"
                onClick={(e) => handleButtonClick('deny', e)}
                isLoading={isLoading || isActionInProgress}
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
          {/* If already approved/denied by HR, only show close button */}
          {(request.status === 'approved_hr' || request.status === 'denied_hr') && (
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
      </div>
    </div>
  );
};