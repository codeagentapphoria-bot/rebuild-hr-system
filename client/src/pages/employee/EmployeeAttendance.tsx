import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Clock, Calendar, Download, AlertCircle, CheckCircle, Users, Building } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { TimeCorrectionForm } from '../../components/forms/TimeCorrectionForm';
import { api } from '../../services/api';
import type { AttendanceRecord, Employee, Department } from '../../types';

export const EmployeeAttendance: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [showCorrectionForm, setShowCorrectionForm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  const queryClient = useQueryClient();

  // Fetch employee's attendance records
  const { data: attendanceRecords, isLoading, error } = useQuery({
    queryKey: ['attendance', 'me', selectedDate],
    queryFn: () => api.attendance.getMyRecords(),
  });

  // Fetch employee data
  const { data: employeeData } = useQuery({
    queryKey: ['employee', 'me'],
    queryFn: () => api.employees.getMe(),
  });

  // Fetch departments
  const { data: departments } = useQuery({
    queryKey: ['departments'],
    queryFn: () => api.departments.getAll(),
  });

  // Debug logging
  console.log('Attendance records response:', attendanceRecords);
  console.log('Attendance records data:', attendanceRecords?.data);
  console.log('Is data an array?', Array.isArray(attendanceRecords?.data));

  // Clock in/out removed - only available through kiosk system

  // Filter records by selected date
  const filteredRecords = Array.isArray(attendanceRecords?.data) 
    ? attendanceRecords.data.filter((record: AttendanceRecord) => {
        const recordDate = new Date(record.date).toISOString().split('T')[0];
        return recordDate === selectedDate;
      })
    : [];

  const todayRecord = filteredRecords.find((record: AttendanceRecord) => {
    const recordDate = new Date(record.date).toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];
    return recordDate === today;
  });

  const getDepartmentName = () => {
    const department = departments?.data?.data?.find((dept: Department) => dept.id === employeeData?.data?.department_id);
    return department?.name || 'No Department';
  };

  const formatTime = (timeString?: string) => {
    if (!timeString) return 'N/A';
    try {
      return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch (error) {
      return timeString;
    }
  };

  const calculateHours = (record: AttendanceRecord) => {
    // First check if total_hours_worked is already calculated
    if (record.total_hours_worked !== undefined && record.total_hours_worked !== null && record.total_hours_worked > 0) {
      const hours = typeof record.total_hours_worked === 'string' ? parseFloat(record.total_hours_worked) : record.total_hours_worked;
      return `${hours.toFixed(1)} hrs`;
    }
    
    // If not, calculate from session hours
    if (record.morning_hours_worked !== undefined || record.afternoon_hours_worked !== undefined) {
      const morning = typeof record.morning_hours_worked === 'string' ? parseFloat(record.morning_hours_worked) : (record.morning_hours_worked || 0);
      const afternoon = typeof record.afternoon_hours_worked === 'string' ? parseFloat(record.afternoon_hours_worked) : (record.afternoon_hours_worked || 0);
      const total = morning + afternoon;
      return total > 0 ? `${total.toFixed(1)} hrs` : 'In Progress';
    }
    
    // Fallback to legacy total_hours
    if (record.total_hours !== undefined && record.total_hours !== null) {
      const hours = typeof record.total_hours === 'string' ? parseFloat(record.total_hours) : record.total_hours;
      return `${hours.toFixed(1)} hrs`;
    }
    
    return 'In Progress';
  };

  // Clock in/out handlers removed - only available through kiosk system

  const handleTimeCorrection = (data: any) => {
    // This would call the time correction API
    console.log('Time correction request:', data);
    setShowCorrectionForm(false);
    setSelectedRecord(null);
  };


  const getStatusIcon = (record: AttendanceRecord) => {
    if (record.is_late) return <AlertCircle className="h-5 w-5 text-orange-500" />;
    if (record.is_early_departure) return <AlertCircle className="h-5 w-5 text-red-500" />;
    return <CheckCircle className="h-5 w-5 text-green-500" />;
  };

  const getStatusText = (record: AttendanceRecord) => {
    if (record.is_late && record.is_early_departure) return 'Late & Early Departure';
    if (record.is_late) return 'Late Arrival';
    if (record.is_early_departure) return 'Early Departure';
    return 'Normal';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="error" title="Error Loading Attendance">
        Failed to load your attendance records. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">My Attendance</h1>
          <p className="text-textSecondary">Track your daily attendance and working hours</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={() => setShowCorrectionForm(true)}
            className="flex items-center gap-2"
          >
            <AlertCircle className="h-4 w-4" />
            Request Time Correction
          </Button>
          <Button
            variant="outline"
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Export Records
          </Button>
        </div>
      </div>

      {/* Today's Status */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-textPrimary mb-4">Today's Status</h3>
        {todayRecord ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                  <Clock className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-textPrimary">
                    {new Date(todayRecord.date).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </h4>
                  <p className="text-textSecondary">
                    Clocked in at {formatTime(todayRecord.clock_in_time)}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-textSecondary">Total Hours</p>
                <p className="text-xl font-bold text-textPrimary">
                  {calculateHours(todayRecord.clock_in_time, todayRecord.clock_out_time)}
                </p>
              </div>
            </div>
            
            {/* Clock out removed - use kiosk system */}
          </div>
        ) : (
          <div className="text-center py-8">
            <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-textSecondary mb-4">No attendance recorded today</p>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 max-w-md mx-auto">
              <div className="flex items-center gap-2 text-blue-700 mb-2">
                <Clock className="h-4 w-4" />
                <span className="font-medium">Use Kiosk System</span>
              </div>
              <p className="text-blue-600 text-sm">
                To record your attendance, please use the kiosk terminal at the office entrance.
                Scan your ID card QR code and take a photo.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Date Filter */}
      <div className="flex items-center gap-4">
        <div className="w-48">
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            leftIcon={<Calendar className="h-4 w-4 text-textSecondary" />}
          />
        </div>
        <p className="text-sm text-textSecondary">
          View attendance records for the selected date
        </p>
      </div>

      {/* Attendance Records */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-textPrimary">
            Attendance Records ({filteredRecords.length})
          </h3>
        </div>
        
        {filteredRecords.length === 0 ? (
          <div className="p-8 text-center">
            <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-textSecondary">
              No attendance records found for the selected date.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredRecords.map((record: AttendanceRecord) => (
              <div key={record.id} className="p-6 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                      <Users className="h-6 w-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-lg font-semibold text-textPrimary">
                        {employeeData?.data?.full_name || 'Your Name'}
                      </h4>
                      <div className="flex items-center gap-4 mt-1 text-sm text-textSecondary">
                        <span className="flex items-center gap-1">
                          <Building className="h-4 w-4" />
                          {getDepartmentName()}
                        </span>
                        <span>Date: {new Date(record.date).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-4 w-2/3">
                    {/* Morning Session */}
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-textSecondary uppercase tracking-wide">Morning Session</p>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-textSecondary w-16">Clock In:</span>
                          <span className="font-semibold text-sm text-textPrimary">
                            {record.morning_login_time ? formatTime(record.morning_login_time) : '-'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-textSecondary w-16">Clock Out:</span>
                          <span className="font-semibold text-sm text-textPrimary">
                            {record.morning_logout_time ? formatTime(record.morning_logout_time) : '-'}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Afternoon Session */}
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-textSecondary uppercase tracking-wide">Afternoon Session</p>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-textSecondary w-16">Clock In:</span>
                          <span className="font-semibold text-sm text-textPrimary">
                            {record.afternoon_login_time ? formatTime(record.afternoon_login_time) : '-'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-textSecondary w-16">Clock Out:</span>
                          <span className="font-semibold text-sm text-textPrimary">
                            {record.afternoon_logout_time ? formatTime(record.afternoon_logout_time) : '-'}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Total Hours */}
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-textSecondary uppercase tracking-wide">Total Hours</p>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-textSecondary w-16">Worked:</span>
                          <span className="font-semibold text-sm text-textPrimary">
                            {calculateHours(record)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-textSecondary w-16">Status:</span>
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                            record.status === 'present' ? 'bg-green-100 text-green-800' :
                            record.status === 'late' ? 'bg-yellow-100 text-yellow-800' :
                            record.status === 'half_day' ? 'bg-blue-100 text-blue-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {record.status || 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Session Status Indicator */}
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-textSecondary uppercase tracking-wide">Session Status</p>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${
                            record.morning_login_time && record.morning_logout_time ? 'bg-green-500' :
                            record.morning_login_time ? 'bg-yellow-500' : 'bg-gray-300'
                          }`}></span>
                          <span className="text-xs text-textSecondary">Morning</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${
                            record.afternoon_login_time && record.afternoon_logout_time ? 'bg-green-500' :
                            record.afternoon_login_time ? 'bg-yellow-500' : 'bg-gray-300'
                          }`}></span>
                          <span className="text-xs text-textSecondary">Afternoon</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                {record.notes && (
                  <div className="mt-3 p-3 bg-gray-50 rounded-md">
                    <p className="text-sm text-textSecondary">
                      <strong>Notes:</strong> {record.notes}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Time Correction Form Modal */}
      {showCorrectionForm && (
        <TimeCorrectionForm
          initialData={selectedRecord}
          onSubmit={handleTimeCorrection}
          onCancel={() => {
            setShowCorrectionForm(false);
            setSelectedRecord(null);
          }}
        />
      )}
    </div>
  );
};
