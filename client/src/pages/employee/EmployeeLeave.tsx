import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, Plus, Clock, CheckCircle, XCircle } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ConfirmationModal } from '../../components/ui/ConfirmationModal';
import { LeaveRequestForm } from '../../components/forms/LeaveRequestForm';
import { api } from '../../services/api';
import { useAuthStore } from '../../store/auth';
import type { LeaveRequest, LeaveType } from '../../types';

export const EmployeeLeave: React.FC = () => {
  const [showForm, setShowForm] = useState(false);
  const [editingRequest, setEditingRequest] = useState<LeaveRequest | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [requestToDelete, setRequestToDelete] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  // Fetch employee's leave requests
  const { data: leaveRequests, isLoading, error } = useQuery({
    queryKey: ['leave-requests', 'me'],
    queryFn: () => api.leave.getMyRequests(),
  });

  // Fetch leave types
  const { data: leaveTypes } = useQuery({
    queryKey: ['leave-types'],
    queryFn: () => api.leave.getTypes(),
  });

  // Fetch employee's leave balances
  const { data: leaveBalances } = useQuery({
    queryKey: ['employee-leave-balances', user?.id],
    queryFn: () => api.employee.getLeaveBalance(),
    enabled: !!user?.id,
  });

  // Filter available leave types based on employee's remaining balance
  const getAvailableLeaveTypes = () => {
    if (!leaveTypes?.data?.data || !leaveBalances?.data?.data) return [];
    
    // The leave balances are in the 'balances' field of the response
    const balances = Array.isArray(leaveBalances.data.data.balances) ? leaveBalances.data.data.balances : [];
    const types = Array.isArray(leaveTypes.data.data) ? leaveTypes.data.data : [];
    
    return types.filter((leaveType: any) => {
      const balance = balances.find((b: any) => b.leave_type_id === leaveType.id);
      if (!balance) return false;
      
      // Show leave type if employee has remaining balance or if it's unlimited
      return balance.is_unlimited || balance.remaining_days > 0;
    });
  };

  // Create leave request mutation
  const createMutation = useMutation({
    mutationFn: (data: any) => api.leave.createRequest(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave-requests'] });
      setShowForm(false);
      setSubmitError(null);
    },
    onError: (err: any) => {
      const code = err?.response?.data?.error?.code;
      const message = err?.response?.data?.error?.message || err?.response?.data?.message;
      let userMessage = message || 'Failed to submit leave request. Please try again.';
      if (code === 'LEAVE_BALANCE_INSUFFICIENT') {
        userMessage = 'You do not have enough leave balance for this request.';
      } else if (code === 'LEAVE_OVERLAP') {
        userMessage = 'This request overlaps with an existing leave.';
      } else if (code === 'VALIDATION_ERROR') {
        userMessage = 'Please review the form fields and try again.';
      }
      setSubmitError(userMessage);
    }
  });

  // Update leave request mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      api.leave.updateRequest(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave-requests'] });
      setEditingRequest(null);
      setSubmitError(null);
    },
    onError: (err: any) => {
      const code = err?.response?.data?.error?.code;
      const message = err?.response?.data?.error?.message || err?.response?.data?.message;
      let userMessage = message || 'Failed to update leave request. Please try again.';
      if (code === 'LEAVE_BALANCE_INSUFFICIENT') {
        userMessage = 'You do not have enough leave balance for this request.';
      } else if (code === 'LEAVE_OVERLAP') {
        userMessage = 'This request overlaps with an existing leave.';
      } else if (code === 'VALIDATION_ERROR') {
        userMessage = 'Please review the form fields and try again.';
      }
      setSubmitError(userMessage);
    }
  });

  // Cancel leave request mutation
  const cancelMutation = useMutation({
    mutationFn: (id: string) => api.leave.cancelRequest(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave-requests'] });
    },
    onError: (err: any) => {
      const message = err?.response?.data?.error?.message || err?.response?.data?.message || 'Failed to cancel the request.';
      setSubmitError(message);
    }
  });

  const handleCreate = (data: any) => {
    setSubmitError(null);
    // For employee self-service, automatically set the user_id
    // Remove total_days as it's calculated by the backend
    const { total_days, ...formData } = data;
    const requestData = {
      ...formData,
      user_id: user?.id || data.user_id, // Use current user ID or fallback to form data
    };
    createMutation.mutate(requestData);
  };

  const handleUpdate = (data: any) => {
    if (editingRequest) {
      setSubmitError(null);
      // For employee self-service, automatically set the user_id
      // Remove total_days as it's calculated by the backend
      const { total_days, ...formData } = data;
      const requestData = {
        ...formData,
        user_id: user?.id || data.user_id, // Use current user ID or fallback to form data
      };
      updateMutation.mutate({ id: editingRequest.id, data: requestData });
    }
  };

  const handleCancel = (id: string) => {
    setRequestToDelete(id);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    if (requestToDelete) {
      cancelMutation.mutate(requestToDelete);
      setShowDeleteConfirm(false);
      setRequestToDelete(null);
    }
  };

  const cancelDelete = () => {
    setShowDeleteConfirm(false);
    setRequestToDelete(null);
  };

  const getLeaveTypeName = (leaveTypeId: string) => {
    const types = Array.isArray(leaveTypes?.data?.data) ? leaveTypes.data.data : [];
    const leaveType = types.find((type: LeaveType) => type.id === leaveTypeId);
    return leaveType?.name || 'Unknown Type';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending_department_head':
        return 'bg-yellow-100 text-yellow-800';
      case 'approved_department_head':
        return 'bg-blue-100 text-blue-800';
      case 'approved_hr':
        return 'bg-green-100 text-green-800';
      case 'denied_department_head':
      case 'denied_hr':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved_hr':
        return <CheckCircle className="h-4 w-4" />;
      case 'denied_department_head':
      case 'denied_hr':
        return <XCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const canEdit = (request: LeaveRequest) => {
    return request.status === 'pending_department_head';
  };

  const canCancel = (request: LeaveRequest) => {
    return request.status === 'pending_department_head' || request.status === 'approved_department_head';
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
      <Alert variant="error" title="Error Loading Leave Requests">
        Failed to load your leave requests. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">My Leave Requests</h1>
          <p className="text-textSecondary">Manage your leave requests and track their status</p>
        </div>
        <Button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Request Leave
        </Button>
      </div>

      {/* Leave Balance Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 rounded-md bg-green-100 text-green-600">
              <Calendar className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Available Leave</p>
              <p className="text-2xl font-bold text-textPrimary">15 days</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 rounded-md bg-blue-100 text-blue-600">
              <Clock className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Pending Requests</p>
              <p className="text-2xl font-bold text-textPrimary">
                {Array.isArray(leaveRequests?.data?.data) 
                  ? leaveRequests.data.data.filter((req: LeaveRequest) => 
                      req.status === 'pending_department_head'
                    ).length 
                  : 0}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 rounded-md bg-purple-100 text-purple-600">
              <CheckCircle className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Approved This Year</p>
              <p className="text-2xl font-bold text-textPrimary">
                {Array.isArray(leaveRequests?.data?.data) 
                  ? leaveRequests.data.data.filter((req: LeaveRequest) => 
                      req.status === 'approved_hr'
                    ).length 
                  : 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Leave Requests */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-textPrimary">
            Leave Requests ({Array.isArray(leaveRequests?.data?.data) ? leaveRequests.data.data.length : 0})
          </h3>
        </div>
        
        {!leaveRequests?.data?.data || !Array.isArray(leaveRequests.data.data) || leaveRequests.data.data.length === 0 ? (
          <div className="p-8 text-center">
            <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-textSecondary">
              No leave requests found. Create your first leave request.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {Array.isArray(leaveRequests?.data?.data) ? leaveRequests.data.data.map((request: LeaveRequest) => (
              <div key={request.id} className="p-6 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                      <Calendar className="h-6 w-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-lg font-semibold text-textPrimary">
                        {getLeaveTypeName(request.leave_type_id)}
                      </h4>
                      <p className="text-textSecondary">
                        {request.total_days} day(s) - {new Date(request.start_date).toLocaleDateString()} to {new Date(request.end_date).toLocaleDateString()}
                      </p>
                      <div className="flex items-center gap-4 mt-1 text-sm text-textSecondary">
                        <span>Reason: {request.reason}</span>
                        <span>Requested: {new Date(request.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(request.status)}
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                        {request.status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {canEdit(request) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingRequest(request)}
                        >
                          Edit
                        </Button>
                      )}
                      {canCancel(request) && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleCancel(request.id)}
                          isLoading={cancelMutation.isPending}
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
                
                {/* Approval Comments */}
                {(request.department_head_comments || request.hr_comments) && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-md">
                    {request.department_head_comments && (
                      <p className="text-sm text-textSecondary">
                        <strong>Department Head:</strong> {request.department_head_comments}
                      </p>
                    )}
                    {request.hr_comments && (
                      <p className="text-sm text-textSecondary">
                        <strong>HR:</strong> {request.hr_comments}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )) : null}
          </div>
        )}
      </div>

      {/* Create/Edit Leave Request Form Modal */}
      {showForm && (
        <LeaveRequestForm
          employees={[]} // Empty for employee self-service
          leaveTypes={getAvailableLeaveTypes()}
          leaveBalances={Array.isArray(leaveBalances?.data?.data?.balances) ? leaveBalances.data.data.balances : []}
          onSubmit={handleCreate}
          onCancel={() => setShowForm(false)}
          isLoading={createMutation.isPending}
          isEmployeeSelfService={true} // This is employee self-service
          submitError={submitError}
        />
      )}

      {/* Edit Leave Request Form Modal */}
      {editingRequest && (
        <LeaveRequestForm
          employees={[]} // Empty for employee self-service
          leaveTypes={getAvailableLeaveTypes()}
          leaveBalances={Array.isArray(leaveBalances?.data?.data?.balances) ? leaveBalances.data.data.balances : []}
          initialData={editingRequest}
          onSubmit={handleUpdate}
          onCancel={() => setEditingRequest(null)}
          isLoading={updateMutation.isPending}
          isEmployeeSelfService={true} // This is employee self-service
          submitError={submitError}
        />
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={showDeleteConfirm}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        title="Cancel Leave Request"
        message="Are you sure you want to cancel this leave request? This action cannot be undone."
        confirmText="Cancel Request"
        cancelText="Keep Request"
        variant="danger"
        isLoading={cancelMutation.isPending}
      />
    </div>
  );
};
