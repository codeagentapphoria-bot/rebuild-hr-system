import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Download, DollarSign, Calendar, Users, CheckCircle, Clock, Eye, RotateCcw, Send, Play } from 'lucide-react';
// Client-side PDF generation removed in favor of server-generated PDFs

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { PayrollApprovalForm } from '../../components/forms/PayrollApprovalForm';
import { PayrollDetailsModal } from '../../components/forms/PayrollDetailsModal';
import { api } from '../../services/api';
import { useAuthStore } from '../../store/auth';
import type { PayrollPeriod, PayrollRecord, Employee } from '../../types';
import { FeedbackModal } from '../../components/ui/FeedbackModal';

export const PayrollManagement: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'periods' | 'records' | 'corrections'>('periods');
  const [showApprovalForm, setShowApprovalForm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<PayrollRecord | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('');
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedPeriodForDetails, setSelectedPeriodForDetails] = useState<PayrollPeriod | null>(null);
  const [showApprovalStatus, setShowApprovalStatus] = useState<string | null>(null);
  const [isDownloadingPaystubs, setIsDownloadingPaystubs] = useState(false);
  const [downloadModal, setDownloadModal] = useState<{ open: boolean; status: 'loading' | 'success' | 'error'; title?: string; message?: string }>({ open: false, status: 'loading' });
  const [alertMessage, setAlertMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [reprocessingId, setReprocessingId] = useState<string | null>(null);
  const [sendingForReviewId, setSendingForReviewId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  // Honor deep-linking from notifications: ?tab=corrections&period_id=...
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      const p = params.get('period_id');
      if (tab === 'corrections') {
        setActiveTab('corrections');
        if (p) setSelectedPeriod(p);
      }
    } catch (_) {
      // ignore parsing errors
    }
  }, []);

  // Fetch payroll periods
  const { data: payrollPeriods, isLoading: periodsLoading, error: periodsError } = useQuery({
    queryKey: ['payroll-periods'],
    queryFn: () => api.payroll.getPeriods(),
  });

  // Fetch payroll records
  const { data: payrollRecords, isLoading: recordsLoading, error: recordsError } = useQuery({
    queryKey: ['payroll-records', selectedPeriod],
    queryFn: () => api.payroll.getRecords({ period_id: selectedPeriod }),
    enabled: !!selectedPeriod,
  });

  // Fetch employees
  const { data: employees } = useQuery({
    queryKey: ['employees'],
    queryFn: () => api.employees.getAll(),
  });

  // (removed unused departments query)

  // Fetch department approval status for selected period
  const { data: departmentApprovalStatus, isLoading: approvalStatusLoading } = useQuery({
    queryKey: ['department-approval-status', showApprovalStatus],
    queryFn: () => api.payroll.getDepartmentApprovalStatus(showApprovalStatus!),
    enabled: !!showApprovalStatus,
    // Reduce server load to avoid rate limits
    staleTime: 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchInterval: false,
    refetchOnMount: false,
  });


  // Approve payroll mutation
  const approvePayrollMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      api.payroll.approvePayroll(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll-records'] });
      setShowApprovalForm(false);
      setSelectedRecord(null);
    },
  });

  // Generate payroll mutation
  const generatePayrollMutation = useMutation({
    mutationFn: () => {
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth() + 1; // getMonth() returns 0-11
      
      // Calculate start and end dates for the current month
      const startDate = new Date(year, month - 1, 1); // First day of month
      const endDate = new Date(year, month, 0); // Last day of month
      
      const periodName = `${year}-${month.toString().padStart(2, '0')}`;
      
      return api.payroll.generatePayroll({
        period_name: periodName,
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        created_by: user?.id || 'system' // Use current user ID or fallback to 'system'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll-periods'] });
      queryClient.invalidateQueries({ queryKey: ['payroll-records'] });
      
      
      // Show success alert
      setAlertMessage({
        type: 'success',
        text: 'Payroll generation completed successfully! Check the Payroll Periods tab to see the new period.'
      });
      
      // Auto-hide after 5 seconds
      setTimeout(() => setAlertMessage(null), 5000);
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || 'Failed to generate payroll';
      
      // Show error alert
      setAlertMessage({
        type: 'error',
        text: errorMessage
      });
      
      // Auto-hide after 5 seconds
      setTimeout(() => setAlertMessage(null), 5000);
    },
  });

  // Filter periods
  const filteredPeriods = payrollPeriods?.data?.data?.filter((period: PayrollPeriod) =>
    period.period_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    period.id?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  // Filter records
  const filteredRecords = payrollRecords?.data?.data?.filter((record: PayrollRecord) => {
    const employee = employees?.data?.data?.find((emp: Employee) => emp.id === record.user_id);
    if (!employee) return false;
    
    const matchesSearch = 
      (employee.first_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (employee.last_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (record.employee_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (record.employee_id_number?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  }) || [];

  // Check if payroll already exists for current month
  const checkIfCurrentMonthPayrollExists = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const periodName = `${year}-${month.toString().padStart(2, '0')}`;
    
    return payrollPeriods?.data?.data?.some((period: PayrollPeriod) => 
      period.period_name === periodName
    ) || false;
  };

  const hasCurrentMonthPayroll = checkIfCurrentMonthPayrollExists();

  const handleApprovePayroll = (data: any) => {
    if (selectedRecord) {
      approvePayrollMutation.mutate({ id: selectedRecord.id, data });
    }
  };

  // Handle payroll details view
  const handleViewDetails = (period: PayrollPeriod) => {
    setSelectedPeriodForDetails(period);
    setShowDetailsModal(true);
  };

  // Handle reprocess payroll
  const handleReprocess = async (periodId: string) => {
    try {
      // Indicate which period is being reprocessed
      setReprocessingId(periodId);

      // Call the reprocess API endpoint
      const response = await api.payroll.reprocessPeriod(periodId);
      
      if (response.data.success) {
        // Refresh data
        queryClient.invalidateQueries({ queryKey: ['payroll-periods'] });
        queryClient.invalidateQueries({ queryKey: ['payroll-records'] });
        setShowDetailsModal(false);
        
        // User feedback
        setAlertMessage({
          type: 'success',
          text: 'Payroll reprocessed successfully. Records are being updated.'
        });
        setTimeout(() => setAlertMessage(null), 5000);
      } else {
        const message = response.data.message || 'Failed to reprocess payroll';
        
        setAlertMessage({ type: 'error', text: message });
        setTimeout(() => setAlertMessage(null), 5000);
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to reprocess payroll';
      setAlertMessage({ type: 'error', text: errorMessage });
      setTimeout(() => setAlertMessage(null), 5000);
    } finally {
      setReprocessingId(null);
    }
  };

  // Handle send for review
  const handleSendForReview = async (periodId: string) => {
    try {
      setSendingForReviewId(periodId);
      // Call the send for review API endpoint
      const response = await api.payroll.sendForReview(periodId);
      
      if (response.data.success) {
        // Refresh data
        queryClient.invalidateQueries({ queryKey: ['payroll-periods'] });
        queryClient.invalidateQueries({ queryKey: ['payroll-records'] });
        
        // User feedback
        setAlertMessage({
          type: 'success',
          text: 'Payroll sent for department review successfully.'
        });
        setTimeout(() => setAlertMessage(null), 5000);
      } else {
        const message = response.data.message || 'Failed to send payroll for review';
        
        setAlertMessage({ type: 'error', text: message });
        setTimeout(() => setAlertMessage(null), 5000);
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to send payroll for review';
      setAlertMessage({ type: 'error', text: errorMessage });
      setTimeout(() => setAlertMessage(null), 5000);
    } finally {
      setSendingForReviewId(null);
    }
  };

  // Handle approve period
  const handleApprovePeriod = async (periodId: string) => {
    try {
      const response = await api.payroll.approvePeriod(periodId);
      
      if (response.data.success) {
        queryClient.invalidateQueries({ queryKey: ['payroll-periods'] });
        queryClient.invalidateQueries({ queryKey: ['payroll-records'] });
        
      } else {
        
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to approve payroll period';
      setAlertMessage({ type: 'error', text: message });
      setTimeout(() => setAlertMessage(null), 5000);
    }
  };

  // Handle distribute period
  const handleDistributePeriod = async (periodId: string) => {
    try {
      const response = await api.payroll.distributePeriod(periodId);
      
      if (response.data.success) {
        queryClient.invalidateQueries({ queryKey: ['payroll-periods'] });
        queryClient.invalidateQueries({ queryKey: ['payroll-records'] });
        
      } else {
        
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to distribute payroll';
      setAlertMessage({ type: 'error', text: message });
      setTimeout(() => setAlertMessage(null), 5000);
    }
  };

  // Handle complete period
  const handleCompletePeriod = async (periodId: string) => {
    try {
      const response = await api.payroll.completePeriod(periodId);
      
      if (response.data.success) {
        queryClient.invalidateQueries({ queryKey: ['payroll-periods'] });
        queryClient.invalidateQueries({ queryKey: ['payroll-records'] });
        
      } else {
        
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to complete payroll period';
      setAlertMessage({ type: 'error', text: message });
      setTimeout(() => setAlertMessage(null), 5000);
    }
  };

  // (Removed) View department approval status modal trigger

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'approved_by_department':
        return 'bg-blue-100 text-blue-800';
      case 'approved_by_hr':
        return 'bg-green-100 text-green-800';
      case 'distributed':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'distributed':
        return <CheckCircle className="h-4 w-4" />;
      case 'approved_by_hr':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  // Handle HR export: use server-combined PDF to ensure identical format as Employee
  const handleBulkDownloadPaystubs = async () => {
    if (!selectedPeriod) {
      setDownloadModal({ open: true, status: 'error', title: 'No period selected', message: 'Please select a payroll period first.' });
      return;
    }

    setIsDownloadingPaystubs(true);
    setDownloadModal({ open: true, status: 'loading', title: 'Generating paystubs', message: 'Please wait while we prepare the PDF.' });

    try {
      const response = await api.payroll.downloadPeriodPDF(selectedPeriod);
      const blob = response.data;
      if (!(blob instanceof Blob)) throw new Error('Invalid file response');
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `paystubs_${selectedPeriod}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setDownloadModal({ open: true, status: 'success', title: 'Download started', message: 'Your paystubs are downloading now.' });
    } catch (error) {
      
      setDownloadModal({ open: true, status: 'error', title: 'Failed to download', message: 'We could not download the paystubs. Please try again.' });
    } finally {
      setIsDownloadingPaystubs(false);
    }
  };

  // Client-side HTML->PDF implementation removed; server-generated PDFs ensure consistency

  const isLoading = periodsLoading || recordsLoading;
  const error = periodsError || recordsError;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="error" title="Error Loading Payroll Data">
        Failed to load payroll data. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Alert Message */}
      {alertMessage && (
        <Alert 
          variant={alertMessage.type} 
          title={alertMessage.type === 'success' ? 'Success' : 'Error'}
          onClose={() => setAlertMessage(null)}
        >
          {alertMessage.text}
        </Alert>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">Payroll Management</h1>
          <p className="text-textSecondary">View payroll periods, records, and manage corrections</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-sm text-textSecondary">Generate payroll for current month</p>
            {hasCurrentMonthPayroll && (
              <p className="text-xs text-amber-600 mt-1">Payroll already exists for this month</p>
            )}
          </div>
          <Button
            variant="primary"
            onClick={() => generatePayrollMutation.mutate()}
            disabled={generatePayrollMutation.isPending || hasCurrentMonthPayroll}
            className="flex items-center gap-2"
          >
            {generatePayrollMutation.isPending ? (
              <LoadingSpinner size="sm" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            {generatePayrollMutation.isPending ? 'Processing...' : 'Process Payroll'}
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('periods')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'periods'
                ? 'border-primary text-primary'
                : 'border-transparent text-textSecondary hover:text-textPrimary hover:border-gray-300'
            }`}
          >
            <Calendar className="h-4 w-4 inline mr-2" />
            Payroll Periods
          </button>
          <button
            onClick={() => setActiveTab('records')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'records'
                ? 'border-primary text-primary'
                : 'border-transparent text-textSecondary hover:text-textPrimary hover:border-gray-300'
            }`}
          >
            <Users className="h-4 w-4 inline mr-2" />
            Payroll Records
          </button>
          <button
            onClick={() => setActiveTab('corrections')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'corrections'
                ? 'border-primary text-primary'
                : 'border-transparent text-textSecondary hover:text-textPrimary hover:border-gray-300'
            }`}
          >
            <DollarSign className="h-4 w-4 inline mr-2" />
            HR Corrections
          </button>
        </nav>
      </div>

      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <Input
            placeholder={`Search ${activeTab === 'periods' ? 'payroll periods' : activeTab === 'records' ? 'payroll records' : 'payroll corrections'}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-textSecondary" />}
          />
        </div>
        {activeTab === 'records' && (
          <div className="w-64">
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              <option value="">Select Period</option>
              {payrollPeriods?.data?.data?.map((period: PayrollPeriod) => (
                <option key={period.id} value={period.id}>
                  {period.period_name}
                </option>
              ))}
            </select>
          </div>
        )}
        <Button 
          variant="outline" 
          className="flex items-center gap-2"
          onClick={handleBulkDownloadPaystubs}
          disabled={!selectedPeriod || isDownloadingPaystubs}
        >
          {isDownloadingPaystubs ? (
            <>
              <LoadingSpinner size="sm" />
              Downloading...
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              Export Paystubs
            </>
          )}
        </Button>
      </div>

      {/* Payroll Periods Tab */}
      {activeTab === 'periods' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-textPrimary">
              Payroll Periods ({filteredPeriods.length})
            </h3>
          </div>
          
          {filteredPeriods.length === 0 ? (
            <div className="p-8 text-center">
              <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-textSecondary">
                No payroll periods found. Create your first payroll period.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredPeriods.map((period: PayrollPeriod) => (
                <div key={period.id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h4 className="text-lg font-semibold text-textPrimary">
                        {period.period_name}
                      </h4>
                      <div className="flex items-center gap-4 mt-2 text-sm text-textSecondary">
                        <span>Start: {new Date(period.start_date).toLocaleDateString()}</span>
                        <span>End: {new Date(period.end_date).toLocaleDateString()}</span>
                        <span>Status: {period.status}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewDetails(period)}
                        className="flex items-center gap-2"
                      >
                        <Eye className="h-4 w-4" />
                        View Details
                      </Button>
                      {(period.status === 'processing' || period.status === 'hr_review' || period.status === 'department_review') && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleReprocess(period.id)}
                          className="flex items-center gap-2"
                          disabled={reprocessingId === period.id}
                        >
                          {reprocessingId === period.id ? (
                            <>
                              <LoadingSpinner size="sm" />
                              Reprocessing...
                            </>
                          ) : (
                            <>
                              <RotateCcw className="h-4 w-4" />
                              Reprocess
                            </>
                          )}
                        </Button>
                      )}
                      {(period.status === 'draft' || period.status === 'processing') && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleSendForReview(period.id)}
                          className="flex items-center gap-2"
                          disabled={sendingForReviewId === period.id}
                        >
                          {sendingForReviewId === period.id ? (
                            <>
                              <LoadingSpinner size="sm" />
                              Sending...
                            </>
                          ) : (
                            <>
                              <Send className="h-4 w-4" />
                              Send for Review
                            </>
                          )}
                        </Button>
                      )}
                      {period.status === 'hr_review' && (
                        <>
                          {departmentApprovalStatus?.data?.allApproved && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleApprovePeriod(period.id)}
                              className="flex items-center gap-2"
                            >
                              <CheckCircle className="h-4 w-4" />
                              Approve Period
                            </Button>
                          )}
                        </>
                      )}
                      {period.status === 'approved' && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleDistributePeriod(period.id)}
                          className="flex items-center gap-2"
                        >
                          <Send className="h-4 w-4" />
                          Distribute
                        </Button>
                      )}
                      {period.status === 'distributed' && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleCompletePeriod(period.id)}
                          className="flex items-center gap-2"
                        >
                          <CheckCircle className="h-4 w-4" />
                          Complete
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Payroll Records Tab */}
      {activeTab === 'records' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-textPrimary">
              Payroll Records ({filteredRecords.length})
            </h3>
          </div>
          
          {!selectedPeriod ? (
            <div className="p-8 text-center">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-textSecondary">
                Select a payroll period to view records.
              </p>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="p-8 text-center">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-textSecondary">
                No payroll records found for the selected period.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredRecords.map((record: PayrollRecord) => {
                // Get the selected period status to determine if review is allowed
                const selectedPeriodData = payrollPeriods?.data?.data?.find((p: PayrollPeriod) => p.id === selectedPeriod);
                const periodStatus = selectedPeriodData?.status;
                const isPeriodCompleted = periodStatus === 'completed' || periodStatus === 'distributed';
                
                return (
                  <div key={record.id} className="p-6 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="text-lg font-semibold text-textPrimary">
                          {record.employee_name}
                        </h4>
                        <p className="text-textSecondary">
                          {record.employee_id_number} - {record.department_name}
                        </p>
                        <div className="flex items-center gap-4 mt-2 text-sm text-textSecondary">
                          <span>Gross Pay: ${record.gross_pay.toLocaleString()}</span>
                          <span>Benefits: ${record.total_benefits.toLocaleString()}</span>
                          <span>Deductions: ${record.total_deductions.toLocaleString()}</span>
                          <span>Net Pay: ${record.net_pay.toLocaleString()}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(record.status)}
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(record.status)}`}>
                            {record.status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                          </span>
                        </div>
                        
                        {!isPeriodCompleted && (
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedRecord(record);
                                setShowApprovalForm(true);
                              }}
                            >
                              Review
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* HR Corrections Tab */}
      {activeTab === 'corrections' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-textPrimary mb-4">
              HR Corrections & Review Requests
            </h3>
            <p className="text-textSecondary mb-6">
              Review and correct payroll issues after department head review. Fix issues and reprocess payroll.
            </p>
          </div>

          {/* Pending HR Review Periods */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h4 className="font-semibold text-textPrimary mb-4 flex items-center gap-2">
              <Clock className="h-5 w-5 text-yellow-600" />
              Pending HR Review ({payrollPeriods?.data?.data?.filter((p: PayrollPeriod) => p.status === 'hr_review' || (p.status === 'department_review' && !!p.notes)).length || 0})
            </h4>
            
            {payrollPeriods?.data?.data?.filter((p: PayrollPeriod) => p.status === 'hr_review' || (p.status === 'department_review' && !!p.notes)).length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-4" />
                <p className="text-textSecondary">No payroll periods pending HR review</p>
              </div>
            ) : (
              <div className="space-y-4">
                {payrollPeriods?.data?.data?.filter((p: PayrollPeriod) => p.status === 'hr_review' || (p.status === 'department_review' && !!p.notes)).map((period: PayrollPeriod) => (
                  <div key={period.id} className="border border-yellow-200 bg-yellow-50 rounded-lg p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h5 className="text-lg font-semibold text-textPrimary mb-2">
                          {period.period_name}
                        </h5>
                        <p className="text-sm text-textSecondary">
                          {new Date(period.start_date).toLocaleDateString()} - {new Date(period.end_date).toLocaleDateString()}
                        </p>
                      </div>
                      <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
                        HR Review Requested
                      </span>
                    </div>
                    
                    {/* Review Notes from Department Heads */}
                    {period.notes && (
                      <div className="mt-4 p-4 bg-white border border-yellow-300 rounded-lg">
                        <h6 className="font-medium text-textPrimary mb-2 flex items-center gap-2">
                          <Users className="h-4 w-4 text-yellow-600" />
                          Department Review Notes
                        </h6>
                        <div className="text-sm text-textSecondary whitespace-pre-wrap">
                          {period.notes}
                        </div>
                      </div>
                    )}
                    
                    {/* Actions */}
                    <div className="mt-4 flex items-center gap-3">
                      <Button
                        variant="primary"
                        onClick={() => {
                          setSelectedPeriod(period.id);
                          setShowDetailsModal(true);
                          setSelectedPeriodForDetails(period);
                        }}
                        className="flex items-center gap-2"
                      >
                        <Eye className="h-4 w-4" />
                        View Details
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setSelectedPeriod(period.id);
                          setActiveTab('records');
                        }}
                        className="flex items-center gap-2"
                      >
                        <Users className="h-4 w-4" />
                        Review Records
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}


      {/* Payroll Approval Form Modal */}
      {showApprovalForm && selectedRecord && (
        <PayrollApprovalForm
          record={selectedRecord}
          onSubmit={handleApprovePayroll}
          onCancel={() => {
            setShowApprovalForm(false);
            setSelectedRecord(null);
          }}
          isLoading={approvePayrollMutation.isPending}
        />
      )}

      {/* Payroll Details Modal */}
      {showDetailsModal && selectedPeriodForDetails && (
        <PayrollDetailsModal
          period={selectedPeriodForDetails}
          onClose={() => {
            setShowDetailsModal(false);
            setSelectedPeriodForDetails(null);
          }}
          onReprocess={handleReprocess}
          filterToHrReviewDepartments={activeTab === 'corrections'}
        />
      )}

      {/* Department Approval Status Modal */}
      {showApprovalStatus && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-textPrimary">Department Approval Status</h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowApprovalStatus(null)}
                >
                  Close
                </Button>
              </div>
            </div>
            
            <div className="p-6">
              {approvalStatusLoading ? (
                <div className="flex items-center justify-center py-8">
                  <LoadingSpinner size="lg" />
                </div>
              ) : departmentApprovalStatus?.data ? (
                <div className="space-y-4">
                  {/* Summary */}
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
                      <div>
                        <div className="text-2xl font-bold text-textPrimary">
                          {departmentApprovalStatus.data.totalDepartments ?? 0}
                        </div>
                        <div className="text-sm text-textSecondary">Total Departments</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-green-600">
                          {departmentApprovalStatus.data.approvedDepartments ?? 0}
                        </div>
                        <div className="text-sm text-textSecondary">Approved</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-yellow-600">
                          {departmentApprovalStatus.data.pendingDepartments ?? 0}
                        </div>
                        <div className="text-sm text-textSecondary">Pending</div>
                      </div>
                      <div>
                        <div className={`text-2xl font-bold ${departmentApprovalStatus.data.allApproved ? 'text-green-600' : 'text-red-600'}`}>
                          {departmentApprovalStatus.data.allApproved ? '✓' : '✗'}
                        </div>
                        <div className="text-sm text-textSecondary">Ready to Approve</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-amber-600">
                          {departmentApprovalStatus.data.hrReviewRequestedDepartments ?? 0}
                        </div>
                        <div className="text-sm text-textSecondary">HR Review Requested</div>
                      </div>
                    </div>
                  </div>

                  {/* Department Details */}
                  <div className="space-y-3">
                    <h3 className="text-lg font-semibold text-textPrimary">Department Details</h3>
                    {(departmentApprovalStatus.data?.departments ?? []).length === 0 && (
                      <div className="text-sm text-textSecondary">No department approvals yet.</div>
                    )}
                    {(departmentApprovalStatus.data?.departments ?? []).map((dept: any, index: number) => (
                      <div
                        key={index}
                        className={`p-4 rounded-lg border ${
                          dept.is_approved
                            ? 'bg-green-50 border-green-200'
                            : (dept.hr_review_requested_employees ?? 0) > 0
                              ? 'bg-amber-50 border-amber-200'
                              : 'bg-yellow-50 border-yellow-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-semibold text-textPrimary">{dept.department_name}</h4>
                            <p className="text-sm text-textSecondary">
                              {dept.approved_employees} of {dept.total_employees} employees approved
                            </p>
                            {(dept.hr_review_requested_employees ?? 0) > 0 && (
                              <p className="text-xs text-amber-700 mt-1">
                                {dept.hr_review_requested_employees} requested HR review
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {(dept.hr_review_requested_employees ?? 0) > 0 && (
                              <span className="px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                                HR Review Requested
                              </span>
                            )}
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              dept.is_approved ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {dept.is_approved ? 'Approved' : 'Pending'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Action Message */}
                  {!departmentApprovalStatus.data.allApproved && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <div className="flex items-center gap-2">
                        <Clock className="h-5 w-5 text-red-600" />
                        <span className="text-red-800 font-medium">
                          Cannot approve payroll yet. All departments must approve first.
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-textSecondary">Failed to load approval status</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      <FeedbackModal
        isOpen={downloadModal.open}
        status={downloadModal.status}
        title={downloadModal.title}
        message={downloadModal.message}
        onClose={() => setDownloadModal((m) => ({ ...m, open: false }))}
      />
    </div>
  );
};

//
