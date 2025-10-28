import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clock, Calendar, Plus, Search, Filter, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { ConfirmationModal } from '../../components/ui/ConfirmationModal';
import { api } from '../../services/api';

interface OvertimeRequest {
  id: string;
  date: string;
  requested_hours: number;
  start_time: string;
  end_time: string;
  reason: string;
  status: 'pending' | 'approved' | 'denied';
  created_at: string;
  approved_by?: string;
  approved_at?: string;
}

export const EmployeeOvertime: React.FC = () => {
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [editingRequest, setEditingRequest] = useState<OvertimeRequest | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [requestToDelete, setRequestToDelete] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [requestForm, setRequestForm] = useState({
    date: '',
    start_time: '',
    end_time: '',
    reason: '',
  });

  // Fetch overtime requests
  const { data: overtimeRequests, isLoading, error, refetch } = useQuery({
    queryKey: ['employee-overtime'],
    queryFn: () => api.employee.getOvertimeRequests(),
  });

  // Fetch overtime history
  const { data: overtimeHistory } = useQuery({
    queryKey: ['employee-overtime-history'],
    queryFn: () => api.employee.getOvertimeHistory(),
  });



  const handleInputChange = (field: string, value: string | number) => {
    setRequestForm(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  // Calculate requested hours from start and end time
  const calculateRequestedHours = (startTime: string, endTime: string): number => {
    if (!startTime || !endTime) return 0;
    
    const toIsoTime = (t: string) => (t.length === 5 ? `${t}:00` : t);
    const start = new Date(`2000-01-01T${toIsoTime(startTime)}`);
    const end = new Date(`2000-01-01T${toIsoTime(endTime)}`);
    
    // Handle case where end time is next day (e.g., 23:00 to 01:00)
    if (end <= start) {
      end.setDate(end.getDate() + 1);
    }
    
    const diffMs = end.getTime() - start.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    
    return Math.round(diffHours * 2) / 2; // Round to nearest 0.5 hours
  };

  // Get calculated hours for display
  const calculatedHours = calculateRequestedHours(requestForm.start_time, requestForm.end_time);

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

  // Handle edit request
  const handleEditRequest = (request: OvertimeRequest) => {
    setEditingRequest(request);
    setSubmitError(null);
    setRequestForm({
      date: request.date.split('T')[0], // Extract date from ISO string
      start_time: request.start_time,
      end_time: request.end_time,
      reason: request.reason,
    });
    setShowRequestForm(true);
  };

  // Handle delete request
  const handleDeleteRequest = async () => {
    if (!requestToDelete) return;
    
    try {
      await api.employee.cancelOvertimeRequest(requestToDelete);
      setShowDeleteConfirm(false);
      setRequestToDelete(null);
      refetch();
    } catch (error) {
      console.error('Failed to delete overtime request:', error);
    }
  };

  // Handle submit (create or update)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate that we have valid start and end times
    if (!requestForm.start_time || !requestForm.end_time) {
      setSubmitError('Please enter both start and end time.');
      return;
    }
    
    if (calculatedHours <= 0) {
      setSubmitError('End time must be after start time.');
      return;
    }
    
    try {
      setSubmitError(null);
      setIsSubmitting(true);
      const formData = {
        ...requestForm,
        requested_hours: calculatedHours,
        // Ensure times are HH:MM:SS to satisfy server validation
        start_time: requestForm.start_time ? (requestForm.start_time.length === 5 ? `${requestForm.start_time}:00` : requestForm.start_time) : undefined,
        end_time: requestForm.end_time ? (requestForm.end_time.length === 5 ? `${requestForm.end_time}:00` : requestForm.end_time) : undefined,
      };
      
      if (editingRequest) {
        // Update existing request
        await api.employee.updateOvertimeRequest(editingRequest.id, formData);
      } else {
        // Create new request
        await api.employee.submitOvertimeRequest(formData);
      }
      
      setShowRequestForm(false);
      setEditingRequest(null);
      setRequestForm({
        date: '',
        start_time: '',
        end_time: '',
        reason: '',
      });
      refetch();
    } catch (error: any) {
      const code = error?.response?.data?.error?.code;
      const message = error?.response?.data?.error?.message || error?.response?.data?.message;
      let userMessage = message || 'Failed to submit overtime request. Please try again.';
      if (error?.response?.status === 429 || code === 'OVERTIME_RATE_LIMIT_EXCEEDED') {
        const retryAfter = error?.response?.data?.retryAfter;
        const minutes = retryAfter ? Math.ceil(retryAfter / 60) : 15;
        userMessage = `Too many requests. Please try again in about ${minutes} minutes.`;
      } else if (code === 'OVERTIME_OVERLAP') {
        userMessage = 'This overtime overlaps with an existing request or work schedule.';
      } else if (code === 'OVERTIME_MAX_HOURS_EXCEEDED') {
        userMessage = 'Requested hours exceed the allowed maximum.';
      } else if (code === 'VALIDATION_ERROR') {
        userMessage = 'Please review the form fields and try again.';
      }
      setSubmitError(userMessage);
    }
    finally {
      setIsSubmitting(false);
    }
  };

  // Debug logging
  console.log('Overtime requests response:', overtimeRequests);
  console.log('Overtime requests data:', overtimeRequests?.data);
  console.log('Overtime requests data.data:', overtimeRequests?.data?.data);
  console.log('Is data an array?', Array.isArray(overtimeRequests?.data?.data));

  // Filter requests with proper data access (data.data for the actual array)
  const filteredRequests = Array.isArray(overtimeRequests?.data?.data) 
    ? overtimeRequests.data.data.filter((request: OvertimeRequest) => {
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
          <p className="text-textSecondary">Loading overtime requests...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="error" title="Error Loading Overtime Requests">
        Failed to load your overtime requests. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">Overtime Requests</h1>
          <p className="text-textSecondary">Submit and track your overtime requests</p>
        </div>
        <Button onClick={() => { setSubmitError(null); setShowRequestForm(true); }} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Request Overtime
        </Button>
      </div>

      {/* Request Form Modal */}
      {showRequestForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-textPrimary mb-4">
              {editingRequest ? 'Edit Overtime Request' : 'Submit Overtime Request'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              {submitError && (
                <Alert variant="error" title="Submission Failed">
                  {submitError}
                </Alert>
              )}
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
              </div>

              <div>
                <label className="block text-sm font-medium text-textPrimary mb-1">
                  Calculated Hours
                </label>
                <div className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-700">
                  {calculatedHours > 0 ? `${calculatedHours} hours` : 'Enter start and end time to calculate hours'}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Hours are automatically calculated from start and end time
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-textPrimary mb-1">
                    Start Time *
                  </label>
                  <Input
                    type="time"
                    value={requestForm.start_time}
                    onChange={(e) => handleInputChange('start_time', e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-textPrimary mb-1">
                    End Time *
                  </label>
                  <Input
                    type="time"
                    value={requestForm.end_time}
                    onChange={(e) => handleInputChange('end_time', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-textPrimary mb-1">
                  Reason *
                </label>
                <textarea
                  value={requestForm.reason}
                  onChange={(e) => handleInputChange('reason', e.target.value)}
                  placeholder="Enter reason for overtime"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  rows={3}
                  required
                />
              </div>

              <div className="flex items-center gap-3 pt-4">
                <Button 
                  type="submit" 
                  className="flex-1"
                  disabled={calculatedHours <= 0 || isSubmitting}
                  isLoading={isSubmitting}
                >
                  {editingRequest ? 'Update Request' : 'Submit Request'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowRequestForm(false);
                    setEditingRequest(null);
                    setSubmitError(null);
                    setRequestForm({
                      date: '',
                      start_time: '',
                      end_time: '',
                      reason: '',
                    });
                  }}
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
                placeholder="Search requests..."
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

      {/* Overtime Requests List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-textPrimary">Overtime Requests</h3>
        </div>
        
        {!filteredRequests || filteredRequests.length === 0 ? (
          <div className="p-8 text-center">
            <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-textSecondary">No overtime requests found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredRequests?.map((request: OvertimeRequest) => (
              <div key={request.id} className="p-4 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <span className="font-medium text-textPrimary">
                        {new Date(request.date).toLocaleDateString()}
                      </span>
                      <span className="text-textSecondary">
                        {request.requested_hours} hours
                      </span>
                      <span className="text-textSecondary">
                        {request.start_time} - {request.end_time}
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
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(request.status)}
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                        {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                      </span>
                    </div>
                    
                    {request.status === 'pending' && (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditRequest(request)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setRequestToDelete(request.id);
                            setShowDeleteConfirm(true);
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Overtime Statistics */}
      {overtimeHistory?.data && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-textPrimary mb-4">Overtime Statistics</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">
                {overtimeHistory.data.total_hours || 0}
              </div>
              <div className="text-sm text-textSecondary">Total Hours This Month</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {overtimeHistory.data.approved_requests || 0}
              </div>
              <div className="text-sm text-textSecondary">Approved Requests</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">
                {overtimeHistory.data.pending_requests || 0}
              </div>
              <div className="text-sm text-textSecondary">Pending Requests</div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setRequestToDelete(null);
        }}
        onConfirm={handleDeleteRequest}
        title="Cancel Overtime Request"
        message="Are you sure you want to cancel this overtime request? This action cannot be undone."
        confirmText="Cancel Request"
        variant="danger"
      />
    </div>
  );
};
