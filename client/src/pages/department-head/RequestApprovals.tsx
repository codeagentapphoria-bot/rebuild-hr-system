import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Search, Clock, Calendar } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { LeaveApprovalForm } from '../../components/forms/LeaveApprovalForm';
import { OvertimeApprovalForm } from '../../components/forms/OvertimeApprovalForm';
import { TimeCorrectionApprovalForm } from '../../components/forms/TimeCorrectionApprovalForm';
import { api } from '../../services/api';

export const RequestApprovals: React.FC = () => {
  const [searchParams] = useSearchParams();
  const tabFromUrl = searchParams.get('tab');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'leave' | 'overtime' | 'time-corrections'>(
    (tabFromUrl === 'overtime' || tabFromUrl === 'time-corrections') ? tabFromUrl : 'leave'
  );

  // Update active tab when URL changes
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'overtime' || tab === 'time-corrections') {
      setActiveTab(tab);
    } else if (tab === null || tab === 'leave') {
      setActiveTab('leave');
    }
  }, [searchParams]);
  const [showApprovalForm, setShowApprovalForm] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const queryClient = useQueryClient();

  // Fetch pending requests
  const { data: pendingRequests, isLoading, error } = useQuery({
    queryKey: ['pending-requests', activeTab],
    queryFn: () => api.departmentHead.getPendingRequests(activeTab),
  });

  // Approve/deny mutations for leave
  const approveLeaveMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      api.departmentHead.approveLeaveRequest(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-requests'] });
      setShowApprovalForm(false);
      setSelectedRequest(null);
    },
  });

  const denyLeaveMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      api.departmentHead.denyLeaveRequest(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-requests'] });
      setShowApprovalForm(false);
      setSelectedRequest(null);
    },
  });

  // Approve/deny mutations for overtime
  const approveOvertimeMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      api.departmentHead.approveOvertimeRequest(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-requests'] });
      setShowApprovalForm(false);
      setSelectedRequest(null);
    },
  });

  const denyOvertimeMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      api.departmentHead.denyOvertimeRequest(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-requests'] });
      setShowApprovalForm(false);
      setSelectedRequest(null);
    },
  });

  // Approve/deny mutations for time corrections
  const approveTimeCorrectionMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      api.departmentHead.approveTimeCorrectionRequest(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-requests'] });
      setShowApprovalForm(false);
      setSelectedRequest(null);
    },
  });

  const denyTimeCorrectionMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      api.departmentHead.denyTimeCorrectionRequest(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-requests'] });
      setShowApprovalForm(false);
      setSelectedRequest(null);
    },
  });

  // Filter requests
  const requestsArray = Array.isArray(pendingRequests?.data?.data) 
    ? pendingRequests.data.data 
    : Array.isArray(pendingRequests?.data) 
      ? pendingRequests.data 
      : [];

  const filteredRequests = requestsArray.filter((request: any) => {
    const matchesSearch = 
      (request.employee_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (request.employee_id?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });

  const handleApproveLeave = (data: any) => {
    if (selectedRequest) {
      approveLeaveMutation.mutate({ id: selectedRequest.id, data });
    }
  };

  const handleApproveOvertime = (data: any) => {
    if (selectedRequest) {
      approveOvertimeMutation.mutate({ id: selectedRequest.id, data });
    }
  };

  const handleTimeCorrectionApproval = (data: any) => {
    if (selectedRequest) {
      approveTimeCorrectionMutation.mutate({ 
        id: selectedRequest.id, 
        data: {
          approved_time: data.approved_time,
          approval_comments: data.approval_comments,
          status: 'approved'
        }
      });
    }
  };

  const handleTimeCorrectionDenial = (data: any) => {
    if (selectedRequest) {
      denyTimeCorrectionMutation.mutate({ 
        id: selectedRequest.id, 
        data: {
          approval_comments: data.approval_comments,
          status: 'denied'
        }
      });
    }
  };


  const getStatusColor = (status: string) => {
    // Handle leave request statuses
    if (status?.includes('pending')) {
      return 'bg-yellow-100 text-yellow-800';
    }
    if (status?.includes('approved')) {
      return 'bg-green-100 text-green-800';
    }
    if (status?.includes('denied')) {
      return 'bg-red-100 text-red-800';
    }
    
    // Handle simple status values
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'denied':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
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
      <Alert variant="error" title="Error Loading Requests">
        Failed to load pending requests. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">Request Approvals</h1>
          <p className="text-textSecondary">Review and approve department requests</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-textSecondary">
            {filteredRequests.length} pending request{filteredRequests.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('leave')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'leave'
                ? 'border-primary text-primary'
                : 'border-transparent text-textSecondary hover:text-textPrimary hover:border-gray-300'
            }`}
          >
            <Calendar className="h-4 w-4 inline mr-2" />
            Leave Requests
          </button>
          <button
            onClick={() => setActiveTab('overtime')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'overtime'
                ? 'border-primary text-primary'
                : 'border-transparent text-textSecondary hover:text-textPrimary hover:border-gray-300'
            }`}
          >
            <Clock className="h-4 w-4 inline mr-2" />
            Overtime Requests
          </button>
          <button
            onClick={() => setActiveTab('time-corrections')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'time-corrections'
                ? 'border-primary text-primary'
                : 'border-transparent text-textSecondary hover:text-textPrimary hover:border-gray-300'
            }`}
          >
            <Clock className="h-4 w-4 inline mr-2" />
            Time Corrections
          </button>
        </nav>
      </div>

      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search requests..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-textSecondary" />}
          />
        </div>
      </div>

      {/* Requests List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        {filteredRequests.length === 0 ? (
          <div className="p-8 text-center">
            <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-textSecondary">
              No pending {activeTab.replace('-', ' ')} requests found.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredRequests.map((request: any) => (
              <div key={request.id} className="p-6 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center text-white font-semibold">
                      {request.employee_name.split(' ').map((n: string) => n[0]).join('')}
                    </div>
                    <div className="flex-1">
                      <h4 className="text-lg font-semibold text-textPrimary">
                        {request.employee_name}
                      </h4>
                      <p className="text-textSecondary">{request.employee_id}</p>
                      
                      {activeTab === 'leave' && (
                        <div className="flex items-center gap-4 mt-2 text-sm text-textSecondary">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {request.leave_type_name} - {new Date(request.start_date).toLocaleDateString()} to {new Date(request.end_date).toLocaleDateString()}
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {request.total_days} day{request.total_days !== 1 ? 's' : ''}
                          </div>
                        </div>
                      )}
                      
                      {activeTab === 'overtime' && (
                        <div className="flex items-center gap-4 mt-2 text-sm text-textSecondary">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {request.date}
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {request.hours} hour{request.hours !== 1 ? 's' : ''}
                          </div>
                        </div>
                      )}
                      
                      {activeTab === 'time-corrections' && (
                        <div className="flex items-center gap-4 mt-2 text-sm text-textSecondary">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {request.date}
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {request.correction_type}
                          </div>
                        </div>
                      )}
                      
                      {request.reason && (
                        <p className="text-sm text-textSecondary mt-2">
                          <strong>Reason:</strong> {request.reason}
                        </p>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-medium text-textPrimary">Status</p>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                        {request.status.toUpperCase()}
                      </span>
                    </div>
                    
                    <div className="text-right">
                      <p className="text-sm font-medium text-textPrimary">Submitted</p>
                      <p className="text-sm text-textSecondary">
                        {new Date(request.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedRequest(request);
                          setShowApprovalForm(true);
                        }}
                      >
                        Review
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Approval Form Modal */}
      {showApprovalForm && selectedRequest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-textPrimary">
                Review {activeTab.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())} Request
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowApprovalForm(false);
                  setSelectedRequest(null);
                }}
              >
                ×
              </Button>
            </div>
            
            {activeTab === 'leave' && (
              <LeaveApprovalForm
                request={selectedRequest}
                onSubmit={handleApproveLeave}
                onDeny={(data: any) => denyLeaveMutation.mutate({ id: selectedRequest.id, data })}
                onCancel={() => {
                  setShowApprovalForm(false);
                  setSelectedRequest(null);
                }}
                isLoading={approveLeaveMutation.isPending || denyLeaveMutation.isPending}
              />
            )}
            
            {activeTab === 'overtime' && (
              <OvertimeApprovalForm
                request={selectedRequest}
                onSubmit={handleApproveOvertime}
                onDeny={(data: any) => denyOvertimeMutation.mutate({ id: selectedRequest.id, data })}
                onCancel={() => {
                  setShowApprovalForm(false);
                  setSelectedRequest(null);
                }}
                isLoading={approveOvertimeMutation.isPending || denyOvertimeMutation.isPending}
              />
            )}
            
            {activeTab === 'time-corrections' && (
              <TimeCorrectionApprovalForm
                request={selectedRequest}
                onApprove={handleTimeCorrectionApproval}
                onDeny={handleTimeCorrectionDenial}
                onCancel={() => {
                  setShowApprovalForm(false);
                  setSelectedRequest(null);
                }}
                isLoading={approveTimeCorrectionMutation.isPending || denyTimeCorrectionMutation.isPending}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
