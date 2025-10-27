import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Download, Calendar, Users, Clock, CheckCircle, XCircle, Edit, Trash2 } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { LeaveApprovalForm } from '../../components/forms/LeaveApprovalForm';
import { LeaveTypeForm } from '../../components/forms/LeaveTypeForm';
import { LeaveBalanceForm } from '../../components/forms/LeaveBalanceForm';
import { InitializeBalancesModal } from '../../components/forms/InitializeBalancesModal';
import { EmployeeLeaveBalancesModal } from '../../components/forms/EmployeeLeaveBalancesModal';
import { api } from '../../services/api';
import type { LeaveRequest, Employee, LeaveType, EmployeeLeaveBalance } from '../../types';

export const LeaveManagement: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [dateFilter, setDateFilter] = useState('');
  const [showApprovalForm, setShowApprovalForm] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);
  const [activeTab, setActiveTab] = useState<'requests' | 'types' | 'balances'>('requests');
  const [showTypeForm, setShowTypeForm] = useState(false);
  const [editingType, setEditingType] = useState<LeaveType | null>(null);
  const [showBalanceForm, setShowBalanceForm] = useState(false);
  const [editingBalance, setEditingBalance] = useState<EmployeeLeaveBalance | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleteType, setDeleteType] = useState<'soft' | 'hard' | null>(null);
  const [showInitializeModal, setShowInitializeModal] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Helper function to safely extract array data from API response
  const getArrayData = (data: any): any[] => {
    if (Array.isArray(data?.data?.data)) return data.data.data;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data)) return data;
    return [];
  };

  // Fetch leave requests
  const { data: leaveRequests, isLoading, error } = useQuery({
    queryKey: ['leave-requests', statusFilter, dateFilter],
    queryFn: () => api.leave.getRequests({ 
      status: statusFilter,
      date: dateFilter 
    }),
  });

  // Fetch employees for assignment
  const { data: employees } = useQuery({
    queryKey: ['employees'],
    queryFn: () => api.employees.getAll(),
  });

  // Fetch leave types
  const { data: leaveTypes } = useQuery({
    queryKey: ['leave-types'],
    queryFn: () => api.leaveTypes.getAll(),
  });

  // Fetch leave balances
  const { data: leaveBalances, isLoading: balancesLoading } = useQuery({
    queryKey: ['leave-balances'],
    queryFn: () => api.leaveBalances.getAll(),
  });

  // Leave type mutations
  const createTypeMutation = useMutation({
    mutationFn: (data: any) => api.leaveTypes.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave-types'] });
      setShowTypeForm(false);
    },
  });

  const updateTypeMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => api.leaveTypes.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave-types'] });
      setShowTypeForm(false);
      setEditingType(null);
    },
  });

  // Leave balance mutations
  const createBalanceMutation = useMutation({
    mutationFn: (data: any) => api.leaveBalances.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave-balances'] });
      setShowBalanceForm(false);
      setEditingBalance(null);
    },
  });

  const updateBalanceMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => api.leaveBalances.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave-balances'] });
      setShowBalanceForm(false);
      setEditingBalance(null);
    },
  });

  // Delete balance mutations
  const softDeleteBalanceMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data?: any }) => api.leaveBalances.softDelete(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave-balances'] });
      setDeleteConfirm(null);
      setDeleteType(null);
    },
  });

  const hardDeleteBalanceMutation = useMutation({
    mutationFn: (id: string) => api.leaveBalances.hardDelete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave-balances'] });
      setDeleteConfirm(null);
      setDeleteType(null);
    },
  });

  const reactivateBalanceMutation = useMutation({
    mutationFn: (id: string) => api.leaveBalances.reactivate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave-balances'] });
    },
  });

  const deleteTypeMutation = useMutation({
    mutationFn: (id: string) => api.leaveTypes.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave-types'] });
    },
  });


  // Approve leave request by HR (only after department head approval)
  const approveMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      api.leave.approveByHR(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave-requests'] });
      setShowApprovalForm(false);
      setSelectedRequest(null);
      setSuccessMessage('Leave request approved successfully');
      setErrorMessage(null); // Clear any previous errors
    },
    onError: (error: any) => {
      console.error('Approval error details:', {
        error,
        response: error.response,
        data: error.response?.data,
        status: error.response?.status,
        message: error.response?.data?.message
      });
      
      const errorMessage = error.response?.data?.message || error.message || 'Failed to approve leave request';
      
      // Check if it's an "already approved" error - treat as success
      if (errorMessage.includes('already been approved') || errorMessage.includes('already approved by HR')) {
        queryClient.invalidateQueries({ queryKey: ['leave-requests'] });
        setShowApprovalForm(false);
        setSelectedRequest(null);
        setSuccessMessage('Leave request was already approved');
        setErrorMessage(null);
        console.log('Request already approved, treating as success');
      } else {
        setErrorMessage(`Approval failed: ${errorMessage}`);
        console.error('Approval error:', error);
      }
    },
  });

  // Deny leave request by HR
  const denyMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      api.leave.denyByHR(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave-requests'] });
      setShowApprovalForm(false);
      setSelectedRequest(null);
      setSuccessMessage('Leave request denied successfully');
      setErrorMessage(null); // Clear any previous errors
    },
    onError: (error: any) => {
      console.error('Denial error details:', {
        error,
        response: error.response,
        data: error.response?.data,
        status: error.response?.status,
        message: error.response?.data?.message
      });
      
      const errorMessage = error.response?.data?.message || error.message || 'Failed to deny leave request';
      
      // Check if it's an "already processed" error - treat as success
      if (errorMessage.includes('already been') || errorMessage.includes('already processed')) {
        queryClient.invalidateQueries({ queryKey: ['leave-requests'] });
        setShowApprovalForm(false);
        setSelectedRequest(null);
        setSuccessMessage('Leave request was already processed');
        setErrorMessage(null);
        console.log('Request already processed, treating as success');
      } else {
        setErrorMessage(`Denial failed: ${errorMessage}`);
        console.error('Denial error:', error);
      }
    },
  });

  // Filter requests based on search term
  const filteredRequests = getArrayData(leaveRequests).filter((request: LeaveRequest) => {
    const employee = getArrayData(employees).find((emp: Employee) => emp.id === request.user_id);
    if (!employee) return false;
    
    const matchesSearch = 
      (employee.full_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (employee.email?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (request.reason?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });


  const handleApprove = (data: any) => {
    if (selectedRequest && !approveMutation.isPending && !denyMutation.isPending) {
      approveMutation.mutate({ id: selectedRequest.id, data });
    } else if (approveMutation.isPending || denyMutation.isPending) {
      console.log('Approval already in progress, ignoring duplicate request');
    }
  };

  const handleCreateType = (data: any) => {
    createTypeMutation.mutate(data);
  };

  const handleUpdateType = (data: any) => {
    if (editingType) {
      updateTypeMutation.mutate({ id: editingType.id, data });
    }
  };

  const handleDeleteType = (id: string) => {
    if (confirm('Are you sure you want to delete this leave type?')) {
      deleteTypeMutation.mutate(id);
    }
  };

  const handleCreateBalance = (data: any) => {
    createBalanceMutation.mutate(data);
  };

  const handleUpdateBalance = (data: any) => {
    if (editingBalance) {
      updateBalanceMutation.mutate({ id: editingBalance.id, data });
    }
  };

  const handleDeleteBalance = (id: string, type: 'soft' | 'hard', reason?: string) => {
    if (type === 'soft') {
      softDeleteBalanceMutation.mutate({ id, data: { deletion_reason: reason } });
    } else {
      hardDeleteBalanceMutation.mutate(id);
    }
  };

  const handleInitializeBalances = async (data: { year: number }) => {
    // Get all employees
    const employeesData = getArrayData(employees);
    
    setIsInitializing(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    
    try {
      let successCount = 0;
      let errorCount = 0;
      
      // Initialize balances for all employees sequentially
      for (const employee of employeesData) {
        try {
          await api.leaveBalances.initialize({
            user_id: employee.id,
            year: data.year
          });
          successCount++;
        } catch (error) {
          console.error(`Error initializing balances for ${employee.full_name}:`, error);
          errorCount++;
        }
      }
      
      // Show success message
      if (successCount > 0) {
        setSuccessMessage(`Successfully initialized leave balances for ${successCount} employee${successCount !== 1 ? 's' : ''} for year ${data.year}.`);
      }
      
      // Show error message if there were any errors
      if (errorCount > 0) {
        setErrorMessage(`Failed to initialize balances for ${errorCount} employee${errorCount !== 1 ? 's' : ''}. Please check the console for details.`);
      }
      
      // Invalidate queries after all operations complete
      queryClient.invalidateQueries({ queryKey: ['employee-leave-balances'] });
      queryClient.invalidateQueries({ queryKey: ['leave-balances'] });
      setShowInitializeModal(false);
      
      // Auto-hide messages after 5 seconds
      setTimeout(() => {
        setSuccessMessage(null);
        setErrorMessage(null);
      }, 5000);
      
    } catch (error) {
      console.error('Error initializing balances:', error);
      setErrorMessage('Failed to initialize leave balances. Please try again.');
      setTimeout(() => setErrorMessage(null), 5000);
    } finally {
      setIsInitializing(false);
    }
  };

  const handleDeny = (data: any) => {
    if (selectedRequest && !approveMutation.isPending && !denyMutation.isPending) {
      denyMutation.mutate({ id: selectedRequest.id, data });
    } else if (approveMutation.isPending || denyMutation.isPending) {
      console.log('Denial already in progress, ignoring duplicate request');
    }
  };

  const getEmployeeName = (userId: string) => {
    const employee = getArrayData(employees).find((emp: Employee) => emp.id === userId);
    return employee ? employee.full_name : 'Unknown Employee';
  };

  const getLeaveTypeName = (leaveTypeId: string) => {
    const leaveType = getArrayData(leaveTypes).find((type: LeaveType) => type.id === leaveTypeId);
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
        Failed to load leave requests. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">Leave Management</h1>
          <p className="text-textSecondary">
            {activeTab === 'requests' 
              ? 'Review and approve employee leave requests'
              : activeTab === 'types'
              ? 'Manage leave types and configurations'
              : 'Manage employee leave balances and assignments'
            }
          </p>
        </div>
        {activeTab === 'types' && (
          <Button
            onClick={() => setShowTypeForm(true)}
            className="flex items-center gap-2"
          >
            <Calendar className="h-4 w-4" />
            Create Leave Type
          </Button>
        )}
      </div>

      {/* Success Message */}
      {successMessage && (
        <Alert variant="success" title="Leave Balances Initialized" onClose={() => setSuccessMessage(null)}>
          {successMessage}
        </Alert>
      )}

      {/* Error Message */}
      {errorMessage && (
        <Alert variant="error" title="Initialization Failed" onClose={() => setErrorMessage(null)}>
          {errorMessage}
        </Alert>
      )}

      {/* Tabs */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
        <button
          onClick={() => setActiveTab('requests')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'requests'
              ? 'bg-white text-textPrimary shadow-sm'
              : 'text-textSecondary hover:text-textPrimary'
          }`}
        >
          Leave Requests
        </button>
        <button
          onClick={() => setActiveTab('types')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'types'
              ? 'bg-white text-textPrimary shadow-sm'
              : 'text-textSecondary hover:text-textPrimary'
          }`}
        >
          Leave Types
        </button>
        <button
          onClick={() => setActiveTab('balances')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'balances'
              ? 'bg-white text-textPrimary shadow-sm'
              : 'text-textSecondary hover:text-textPrimary'
          }`}
        >
          Leave Balances
        </button>
      </div>

      {/* Content based on active tab */}
      {activeTab === 'requests' && (
        <>
          {/* Filters */}
          <div className="flex items-center gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search leave requests..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-textSecondary" />}
          />
        </div>
        <div className="w-48">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="">All Status</option>
            <option value="pending_department_head">Pending Department Head</option>
            <option value="approved_department_head">Approved by Department Head</option>
            <option value="approved_hr">Approved by HR</option>
            <option value="denied_department_head">Denied by Department Head</option>
            <option value="denied_hr">Denied by HR</option>
          </select>
        </div>
        <div className="w-48">
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            leftIcon={<Calendar className="h-4 w-4 text-textSecondary" />}
          />
        </div>
        <Button variant="outline" className="flex items-center gap-2">
          <Download className="h-4 w-4" />
          Export
        </Button>
      </div>

      {/* Leave Requests */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-textPrimary">
            Leave Requests ({filteredRequests.length})
          </h3>
        </div>
        
        {filteredRequests.length === 0 ? (
          <div className="p-8 text-center">
            <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-textSecondary">
              No leave requests found matching your filters.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredRequests.map((request: LeaveRequest) => (
              <div key={request.id} className="p-6 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                      <Users className="h-6 w-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-lg font-semibold text-textPrimary">
                        {getEmployeeName(request.user_id)}
                      </h4>
                      <p className="text-textSecondary">
                        {getLeaveTypeName(request.leave_type_id)} - {request.total_days} day(s)
                      </p>
                      <div className="flex items-center gap-4 mt-1 text-sm text-textSecondary">
                        <span>
                          {new Date(request.start_date).toLocaleDateString()} - {new Date(request.end_date).toLocaleDateString()}
                        </span>
                        <span>Reason: {request.reason}</span>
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
                    
                    {/* Only show Review button if request is approved by department head or already handled by HR */}
                    {request.status === 'approved_department_head' || request.status === 'approved_hr' || request.status === 'denied_hr' ? (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedRequest(request);
                            setShowApprovalForm(true);
                          }}
                          disabled={request.status === 'approved_hr'}
                        >
                          {request.status === 'approved_hr' ? 'Approved' : 'Review'}
                        </Button>
                      </div>
                    ) : null}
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
            ))}
          </div>
        )}
      </div>


          {/* Leave Approval Form Modal */}
          {showApprovalForm && selectedRequest && (
            <LeaveApprovalForm
              request={selectedRequest}
              employee={getArrayData(employees).find((emp: Employee) => emp.id === selectedRequest.user_id)}
              onSubmit={handleApprove}
              onDeny={handleDeny}
              onCancel={() => {
                setShowApprovalForm(false);
                setSelectedRequest(null);
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              isLoading={approveMutation.isPending || denyMutation.isPending}
            />
          )}
        </>
      )}

      {/* Leave Types Tab */}
      {activeTab === 'types' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-textPrimary">
              Leave Types ({getArrayData(leaveTypes).length})
            </h3>
          </div>
          <div className="p-6">
            {getArrayData(leaveTypes).length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-textSecondary">No leave types found</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {getArrayData(leaveTypes).map((type: LeaveType) => (
                  <div key={type.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium text-textPrimary">{type.name}</h4>
                        {type.is_gender_specific && (
                          <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                            {type.applicable_gender === 'male' ? 'Male Only' : 'Female Only'}
                          </span>
                        )}
                        {type.is_unlimited && (
                          <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">
                            Unlimited
                          </span>
                        )}
                      </div>
                      {type.description && (
                        <p className="text-sm text-textSecondary mt-1">{type.description}</p>
                      )}
                      {!type.is_unlimited && (
                        <p className="text-sm text-textSecondary mt-1">
                          Default: {type.default_days} days
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingType(type);
                          setShowTypeForm(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleDeleteType(type.id)}
                        isLoading={deleteTypeMutation.isPending}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Leave Balances Tab */}
      {activeTab === 'balances' && (
        <div className="space-y-6">
          {/* Balance Management Header */}
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-textPrimary">Employee Leave Balances</h3>
              <p className="text-textSecondary">Manage employee leave balances and assignments</p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                className="flex items-center gap-2"
                onClick={() => setShowInitializeModal(true)}
              >
                <Users className="h-4 w-4" />
                Initialize Balances
              </Button>
              <Button
                className="flex items-center gap-2"
                onClick={() => setShowBalanceForm(true)}
              >
                <Calendar className="h-4 w-4" />
                Assign Balance
              </Button>
            </div>
          </div>

          {/* Balance Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <div className="p-2 rounded-md bg-blue-100 text-blue-600">
                  <Users className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-textSecondary">Total Employees</p>
                  <p className="text-2xl font-bold text-textPrimary">
                    {getArrayData(employees).length}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <div className="p-2 rounded-md bg-green-100 text-green-600">
                  <Calendar className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-textSecondary">Leave Types</p>
                  <p className="text-2xl font-bold text-textPrimary">
                    {getArrayData(leaveTypes).length}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <div className="p-2 rounded-md bg-purple-100 text-purple-600">
                  <Clock className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-textSecondary">Active Balances</p>
                  <p className="text-2xl font-bold text-textPrimary">
                    {getArrayData(leaveBalances).length}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <div className="p-2 rounded-md bg-orange-100 text-orange-600">
                  <CheckCircle className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-textSecondary">Assigned This Year</p>
                  <p className="text-2xl font-bold text-textPrimary">
                    {getArrayData(leaveBalances).filter((balance: any) => 
                      balance.year === new Date().getFullYear()
                    ).length}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Employee Balances List */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-textPrimary">
                Employee Leave Balances ({(() => {
                  // Group balances by employee
                  const balancesData = getArrayData(leaveBalances);
                  const groupedBalances = balancesData.reduce((acc: Record<string, { employee: any; balances: any[] }>, balance: any) => {
                    const employeeId = balance.user_id;
                    if (!acc[employeeId]) {
                      acc[employeeId] = { 
                        employee: { 
                          id: employeeId, 
                          full_name: balance.employee_name || 'Unknown Employee',
                          employee_id: balance.employee_id,
                          department_name: balance.department_name
                        }, 
                        balances: [] 
                      };
                    }
                    acc[employeeId].balances.push(balance);
                    return acc;
                  }, {});
                  return Object.keys(groupedBalances).length;
                })()} employees)
              </h3>
            </div>
            
            {balancesLoading ? (
              <div className="p-8 text-center">
                <LoadingSpinner />
                <p className="text-textSecondary mt-2">Loading leave balances...</p>
              </div>
            ) : getArrayData(leaveBalances).length === 0 ? (
              <div className="p-8 text-center">
                <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-textSecondary">
                  No leave balances found. Initialize balances for employees.
                </p>
              </div>
            ) : (() => {
              // Group balances by employee
              const balancesData = getArrayData(leaveBalances);
              const groupedBalances = balancesData.reduce((acc: Record<string, { employee: any; balances: any[] }>, balance: any) => {
                const employeeId = balance.user_id;
                if (!acc[employeeId]) {
                  acc[employeeId] = { 
                    employee: { 
                      id: employeeId, 
                      full_name: balance.employee_name || 'Unknown Employee',
                      employee_id: balance.employee_id,
                      department_name: balance.department_name
                    }, 
                    balances: [] 
                  };
                }
                acc[employeeId].balances.push(balance);
                return acc;
              }, {});
              
              const groupedBalancesList = Object.values(groupedBalances);
              
              return (
                <div className="divide-y divide-gray-200">
                  {groupedBalancesList.map(({ employee, balances }: { employee: any; balances: any[] }) => {
                    const activeBalances = balances.filter((b: any) => b.is_active);
                    const totalDays = activeBalances.reduce((sum: number, b: any) => {
                      const days = b.is_unlimited ? 999 : Number(b.remaining_days || 0);
                      return sum + days;
                    }, 0);
                    
                    return (
                      <div 
                        key={employee.id} 
                        className="p-6 hover:bg-gray-50 cursor-pointer transition-colors"
                        onClick={() => setSelectedEmployee(employee)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <h4 className="text-lg font-semibold text-textPrimary">
                              {employee.full_name}
                            </h4>
                            <p className="text-textSecondary">
                              {employee.employee_id} • {employee.department_name}
                            </p>
                            <div className="flex items-center gap-4 mt-2 text-sm text-textSecondary">
                              <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                                {activeBalances.length} Active Balances
                              </span>
                              <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded-full text-xs">
                                {balances.length - activeBalances.length} Inactive
                              </span>
                              <span className="font-medium text-green-600">
                                Total: {totalDays >= 999 ? 'Unlimited' : `${totalDays} days`}
                              </span>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedEmployee(employee);
                              }}
                            >
                              View Details
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Leave Type Form Modal */}
      {showTypeForm && (
        <LeaveTypeForm
          initialData={editingType || undefined}
          onSubmit={editingType ? handleUpdateType : handleCreateType}
          onCancel={() => {
            setShowTypeForm(false);
            setEditingType(null);
          }}
          isLoading={editingType ? updateTypeMutation.isPending : createTypeMutation.isPending}
        />
      )}

      {/* Leave Balance Form Modal */}
      {showBalanceForm && (
        <LeaveBalanceForm
          employees={getArrayData(employees)}
          leaveTypes={getArrayData(leaveTypes)}
          initialData={editingBalance || undefined}
          onSubmit={editingBalance ? handleUpdateBalance : handleCreateBalance}
          onCancel={() => {
            setShowBalanceForm(false);
            setEditingBalance(null);
          }}
          isLoading={editingBalance ? updateBalanceMutation.isPending : createBalanceMutation.isPending}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-textPrimary mb-4">
              Delete Leave Balance
            </h3>
            
            {!deleteType ? (
              <>
                <p className="text-textSecondary mb-6">
                  How would you like to delete this leave balance?
                </p>
                <div className="space-y-3 mb-6">
                  <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer" onClick={() => setDeleteType('soft')}>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 border-2 border-orange-500 rounded-full"></div>
                      <div>
                        <h4 className="font-medium text-textPrimary">Deactivate Balance</h4>
                        <p className="text-sm text-textSecondary">Balance will be deactivated but all data will be preserved. Can be reactivated later.</p>
                      </div>
                    </div>
                  </div>
                  <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer" onClick={() => setDeleteType('hard')}>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 border-2 border-red-500 rounded-full"></div>
                      <div>
                        <h4 className="font-medium text-textPrimary">Permanently Delete</h4>
                        <p className="text-sm text-textSecondary">Balance and all related data will be permanently removed. This cannot be undone.</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setDeleteConfirm(null);
                      setDeleteType(null);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="text-textSecondary mb-6">
                  {deleteType === 'soft' 
                    ? 'Are you sure you want to deactivate this leave balance? The balance will be deactivated but all data will be preserved.'
                    : 'Are you sure you want to permanently delete this leave balance? This action cannot be undone and all related data will be lost.'
                  }
                </p>
                <div className="flex items-center gap-3">
                  <Button
                    variant={deleteType === 'soft' ? 'outline' : 'danger'}
                    onClick={() => {
                      if (deleteConfirm) {
                        handleDeleteBalance(deleteConfirm, deleteType);
                        setDeleteConfirm(null);
                        setDeleteType(null);
                      }
                    }}
                    isLoading={deleteType === 'soft' ? softDeleteBalanceMutation.isPending : hardDeleteBalanceMutation.isPending}
                  >
                    {deleteType === 'soft' ? 'Deactivate' : 'Permanently Delete'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setDeleteType(null);
                    }}
                  >
                    Back
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Initialize Balances Modal */}
      {showInitializeModal && (
        <InitializeBalancesModal
          employees={getArrayData(employees)}
          onConfirm={handleInitializeBalances}
          onCancel={() => setShowInitializeModal(false)}
          isLoading={isInitializing}
        />
      )}

      {/* Employee Leave Balances Modal */}
      {selectedEmployee && (
        <EmployeeLeaveBalancesModal
          employee={selectedEmployee}
          leaveTypes={getArrayData(leaveTypes)}
          onClose={() => setSelectedEmployee(null)}
        />
      )}
    </div>
  );
};
