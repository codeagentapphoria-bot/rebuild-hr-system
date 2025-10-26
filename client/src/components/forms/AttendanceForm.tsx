import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { AttendanceRecord, Employee } from '../../types';

const attendanceSchema = z.object({
  user_id: z.string().min(1, 'Employee is required'),
  date: z.string().min(1, 'Date is required'),
  clock_in_time: z.string().min(1, 'Clock in time is required'),
  clock_out_time: z.string().optional(),
  notes: z.string().optional(),
});

type AttendanceFormData = z.infer<typeof attendanceSchema>;

interface AttendanceFormProps {
  initialData?: AttendanceRecord;
  employees: Employee[];
  onSubmit: (data: AttendanceFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const AttendanceForm: React.FC<AttendanceFormProps> = ({
  initialData,
  employees,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AttendanceFormData>({
    resolver: zodResolver(attendanceSchema),
    defaultValues: initialData || {
      user_id: '',
      date: new Date().toISOString().split('T')[0],
      clock_in_time: '',
      clock_out_time: '',
      notes: '',
    },
  });

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-textPrimary">
            {initialData ? 'Edit Attendance Record' : 'Add Attendance Record'}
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
              Employee
            </label>
            <select
              {...register('user_id')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              <option value="">Select Employee</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.full_name}
                </option>
              ))}
            </select>
            {errors.user_id && (
              <p className="text-red-500 text-sm mt-1">{errors.user_id.message}</p>
            )}
          </div>

          <div>
            <Input
              label="Date"
              type="date"
              {...register('date')}
              error={errors.date?.message}
            />
          </div>

          <div>
            <Input
              label="Clock In Time"
              type="datetime-local"
              {...register('clock_in_time')}
              error={errors.clock_in_time?.message}
            />
          </div>

          <div>
            <Input
              label="Clock Out Time (Optional)"
              type="datetime-local"
              {...register('clock_out_time')}
              error={errors.clock_out_time?.message}
            />
          </div>

          <div>
            <Input
              label="Notes (Optional)"
              placeholder="Enter any notes"
              {...register('notes')}
              error={errors.notes?.message}
            />
          </div>

          <div className="flex items-center gap-3 pt-4">
            <Button
              type="submit"
              isLoading={isLoading}
              className="flex-1"
            >
              {initialData ? 'Update Record' : 'Add Record'}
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