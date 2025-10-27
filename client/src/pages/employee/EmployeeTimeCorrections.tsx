import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Calendar, Plus, Search, Filter, CheckCircle, XCircle, AlertCircle, Edit } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { api } from '../../services/api';

interface TimeCorrectionRequest {
  id: string;
  date: string;
  correction_type: 'morning_in' | 'morning_out' | 'afternoon_in' | 'afternoon_out';
  requested_time: string;
  reason: string;
  status: 'pending' | 'approved' | 'denied';
  created_at: string;
  approved_by?: string;
  approved_at?: string;
}

export const EmployeeTimeCorrections: React.FC = () => {
  const queryClient = useQueryClient();
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formErrors, setFormErrors] = useState<{[key: string]: string}>({});
  const [requestForm, setRequestForm] = useState({
    date: '',
    correction_type: '',
    requested_time: '',
    reason: '',
  });

  // Fetch time correction requests
  const { data: timeCorrections, isLoading, error } = useQuery({
    queryKey: ['employee-time-corrections'],
    queryFn: () => api.employee.getTimeCorrections(),
  });

  // Validate time correction form
  const validateForm = () => {
    const errors: {[key: string]: string} = {};
    
    if (!requestForm.date) {
      errors.date = 'Date is required';
    }
    
    if (!requestForm.correction_type) {
      errors.correction_type = 'Correction type is required';
    }
    
    if (!requestForm.requested_time) {
      errors.requested_time = 'Requested time is required';
    } else {
      // Validate time is between 06:00 and 20:00
      const time = requestForm.requested_time;
      const [hours, minutes] = time.split(':').map(Number);
      const timeInMinutes = hours * 60 + minutes;
      const minTime = 6 * 60; // 06:00
      const maxTime = 20 * 60; // 20:00
      
      if (timeInMinutes < minTime || timeInMinutes > maxTime) {
        errors.requested_time = 'Time must be between 06:00 and 20:00';
      }
    }
    
    if (!requestForm.reason.trim()) {
      errors.reason = 'Reason is required';
    } else if (requestForm.reason.trim().length < 10) {
      errors.reason = 'Reason must be at least 10 characters long';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form before submission
    if (!validateForm()) {
      return;
    }
    
    try {
      await api.employee.submitTimeCorrectionRequest(requestForm);
      setShowRequestForm(false);
      setRequestForm({
        date: '',
        correction_type: '',
        requested_time: '',
        reason: '',
      });
      setFormErrors({});
      
      // Invalidate and refetch the time corrections data
      await queryClient.invalidateQueries({ queryKey: ['employee-time-corrections'] });
    } catch (error) {
      console.error('Failed to submit time correction request:', error);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setRequestForm(prev => ({
      ...prev,
      [field]: value,
    }));
    
    // Clear error for this field when user starts typing
    if (formErrors[field]) {
      setFormErrors(prev => ({
        ...prev,
        [field]: '',
      }));
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'denied':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'pending':
        return <AlertCircle className="h-4 w-4 text-yellow-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'denied':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getCorrectionTypeLabel = (type: string) => {
    switch (type) {
      case 'morning_in':
        return 'Morning Clock In';
      case 'morning_out':
        return 'Morning Clock Out';
      case 'afternoon_in':
        return 'Afternoon Clock In';
      case 'afternoon_out':
        return 'Afternoon Clock Out';
      default:
        return type;
    }
  };

  // Debug logging
  console.log('Time corrections response:', timeCorrections);
  console.log('Time corrections data:', timeCorrections?.data);
  console.log('Time corrections data.data:', timeCorrections?.data?.data);
  console.log('Is data.data an array?', Array.isArray(timeCorrections?.data?.data));

  // Filter requests with proper data access
  const filteredRequests = Array.isArray(timeCorrections?.data?.data) 
    ? timeCorrections.data.data.filter((request: TimeCorrectionRequest) => {
        const matchesSearch = request.reason.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === 'all' || request.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
    : [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-textSecondary">Loading time correction requests...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="error" title="Error Loading Time Corrections">
        Failed to load your time correction requests. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">Time Corrections</h1>
          <p className="text-textSecondary">Request corrections for your attendance records</p>
        </div>
        <Button onClick={() => setShowRequestForm(true)} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Request Correction
        </Button>
      </div>

      {/* Request Form Modal */}
      {showRequestForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-textPrimary mb-4">Submit Time Correction Request</h3>
            
            <form onSubmit={handleSubmitRequest} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-textPrimary mb-1">
                  Date *
                </label>
                <Input
                  type="date"
                  value={requestForm.date}
                  onChange={(e) => handleInputChange('date', e.target.value)}
                  required
                />
                {formErrors.date && (
                  <p className="text-red-500 text-sm mt-1">{formErrors.date}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-textPrimary mb-1">
                  Correction Type *
                </label>
                <select
                  value={requestForm.correction_type}
                  onChange={(e) => handleInputChange('correction_type', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  required
                >
                  <option value="">Select correction type</option>
                  <option value="morning_in">Morning Clock In</option>
                  <option value="morning_out">Morning Clock Out</option>
                  <option value="afternoon_in">Afternoon Clock In</option>
                  <option value="afternoon_out">Afternoon Clock Out</option>
                </select>
                {formErrors.correction_type && (
                  <p className="text-red-500 text-sm mt-1">{formErrors.correction_type}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-textPrimary mb-1">
                  Requested Time *
                </label>
                <Input
                  type="time"
                  value={requestForm.requested_time}
                  onChange={(e) => handleInputChange('requested_time', e.target.value)}
                  required
                />
                {formErrors.requested_time && (
                  <p className="text-red-500 text-sm mt-1">{formErrors.requested_time}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-textPrimary mb-1">
                  Reason *
                </label>
                <textarea
                  value={requestForm.reason}
                  onChange={(e) => handleInputChange('reason', e.target.value)}
                  placeholder="Enter reason for time correction"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  rows={3}
                  required
                />
                {formErrors.reason && (
                  <p className="text-red-500 text-sm mt-1">{formErrors.reason}</p>
                )}
              </div>

              <div className="flex items-center gap-3 pt-4">
                <Button type="submit" className="flex-1">
                  Submit Request
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowRequestForm(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search corrections..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="denied">Denied</option>
            </select>
          </div>
        </div>
      </div>

      {/* Time Correction Requests List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-textPrimary">Time Correction Requests</h3>
        </div>
        
        {!filteredRequests || filteredRequests.length === 0 ? (
          <div className="p-8 text-center">
            <Edit className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-textSecondary">No time correction requests found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredRequests?.map((request: TimeCorrectionRequest) => (
              <div key={request.id} className="p-4 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <span className="font-medium text-textPrimary">
                        {new Date(request.date).toLocaleDateString()}
                      </span>
                      <span className="text-textSecondary">
                        {getCorrectionTypeLabel(request.correction_type)}
                      </span>
                      <span className="text-textSecondary">
                        {request.requested_time}
                      </span>
                    </div>
                    <p className="text-textSecondary text-sm mb-2">{request.reason}</p>
                    <div className="flex items-center gap-4 text-sm text-textSecondary">
                      <span>Submitted: {new Date(request.created_at).toLocaleDateString()}</span>
                      {request.approved_by && (
                        <span>Approved by: {request.approved_by}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(request.status)}
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                      {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Time Correction Guidelines */}
      <div className="bg-blue-50 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-blue-900 mb-4">Time Correction Guidelines</h3>
        <ul className="space-y-2 text-sm text-blue-800">
          <li>• Time corrections must be submitted within 7 days of the attendance date</li>
          <li>• You can submit up to 10 time corrections per month</li>
          <li>• Provide a clear reason for the correction request</li>
          <li>• Corrections are subject to supervisor approval</li>
          <li>• Approved corrections will update your attendance record</li>
        </ul>
      </div>
    </div>
  );
};
