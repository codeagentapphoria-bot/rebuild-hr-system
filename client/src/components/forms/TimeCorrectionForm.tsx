import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { AttendanceRecord } from '../../types';

const timeCorrectionSchema = z.object({
  attendance_record_id: z.string().min(1, 'Attendance record is required'),
  requested_clock_in_time: z.string().min(1, 'Requested clock in time is required'),
  requested_clock_out_time: z.string().optional(),
  reason: z.string().min(1, 'Reason is required').max(500, 'Reason must be less than 500 characters'),
  supporting_document: z.string().optional(),
});

type TimeCorrectionFormData = z.infer<typeof timeCorrectionSchema>;

interface TimeCorrectionFormProps {
  initialData?: AttendanceRecord | null;
  onSubmit: (data: TimeCorrectionFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const TimeCorrectionForm: React.FC<TimeCorrectionFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<TimeCorrectionFormData>({
    resolver: zodResolver(timeCorrectionSchema),
    defaultValues: {
      attendance_record_id: initialData?.id || '',
      requested_clock_in_time: initialData?.clock_in_time ? new Date(initialData.clock_in_time).toISOString().slice(0, 16) : '',
      requested_clock_out_time: initialData?.clock_out_time ? new Date(initialData.clock_out_time).toISOString().slice(0, 16) : '',
      reason: '',
      supporting_document: '',
    },
  });

  const handleFormSubmit = (data: TimeCorrectionFormData) => {
    onSubmit(data);
    reset();
  };

  const handleCancel = () => {
    reset();
    onCancel();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-textPrimary">
            Request Time Correction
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

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          {/* Current Record Info */}
          {initialData && (
            <div className="bg-gray-50 p-4 rounded-md">
              <h4 className="font-medium text-textPrimary mb-2">Current Record</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-textSecondary">Date:</p>
                  <p className="font-medium">{new Date(initialData.date).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-textSecondary">Clock In:</p>
                  <p className="font-medium">
                    {new Date(initialData.clock_in_time).toLocaleTimeString()}
                  </p>
                </div>
                <div>
                  <p className="text-textSecondary">Clock Out:</p>
                  <p className="font-medium">
                    {initialData.clock_out_time 
                      ? new Date(initialData.clock_out_time).toLocaleTimeString()
                      : 'Not recorded'
                    }
                  </p>
                </div>
                <div>
                  <p className="text-textSecondary">Status:</p>
                  <p className="font-medium">
                    {initialData.is_late ? 'Late' : initialData.is_early_departure ? 'Early Departure' : 'Normal'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Requested Clock In Time */}
          <div>
            <label htmlFor="requested_clock_in_time" className="block text-sm font-medium text-textPrimary mb-2">
              Requested Clock In Time *
            </label>
            <Input
              id="requested_clock_in_time"
              type="datetime-local"
              {...register('requested_clock_in_time')}
              error={errors.requested_clock_in_time?.message}
            />
            <p className="text-xs text-textSecondary mt-1">
              Enter the correct clock in time
            </p>
          </div>

          {/* Requested Clock Out Time */}
          <div>
            <label htmlFor="requested_clock_out_time" className="block text-sm font-medium text-textPrimary mb-2">
              Requested Clock Out Time
            </label>
            <Input
              id="requested_clock_out_time"
              type="datetime-local"
              {...register('requested_clock_out_time')}
              error={errors.requested_clock_out_time?.message}
            />
            <p className="text-xs text-textSecondary mt-1">
              Enter the correct clock out time (if applicable)
            </p>
          </div>

          {/* Reason */}
          <div>
            <label htmlFor="reason" className="block text-sm font-medium text-textPrimary mb-2">
              Reason for Correction *
            </label>
            <textarea
              id="reason"
              {...register('reason')}
              placeholder="Please explain why this time correction is needed..."
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
            />
            {errors.reason && (
              <p className="text-sm text-red-600 mt-1">{errors.reason.message}</p>
            )}
            <p className="text-xs text-textSecondary mt-1">
              Provide a detailed explanation for the time correction request
            </p>
          </div>

          {/* Supporting Document */}
          <div>
            <label htmlFor="supporting_document" className="block text-sm font-medium text-textPrimary mb-2">
              Supporting Document
            </label>
            <Input
              id="supporting_document"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              {...register('supporting_document')}
              error={errors.supporting_document?.message}
            />
            <p className="text-xs text-textSecondary mt-1">
              Upload any supporting documents (PDF, images, or documents)
            </p>
          </div>

          {/* Form Actions */}
          <div className="flex items-center gap-3 pt-4">
            <Button
              type="submit"
              isLoading={isLoading}
              className="flex-1"
            >
              Submit Correction Request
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
