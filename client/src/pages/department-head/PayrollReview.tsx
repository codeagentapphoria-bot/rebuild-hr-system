import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Download, CheckCircle, AlertCircle, DollarSign, Calendar } from 'lucide-react';
// Legacy client-side PDF generation removed; server exports are used

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { api } from '../../services/api';
import { FeedbackModal } from '../../components/ui/FeedbackModal';

export const PayrollReview: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [showPaystubModal, setShowPaystubModal] = useState(false);
  const [selectedPayroll, setSelectedPayroll] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'pending' | 'approved'>('pending');
  const [expandedPeriod, setExpandedPeriod] = useState<string | null>(null);
  const [downloadingPeriod, setDownloadingPeriod] = useState<string | null>(null);
  const [hrReviewNotes, setHrReviewNotes] = useState('');
  const [showHrReviewModal, setShowHrReviewModal] = useState(false);
  const [alertMessage, setAlertMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [downloadModal, setDownloadModal] = useState<{ open: boolean; status: 'loading' | 'success' | 'error'; title?: string; message?: string }>({ open: false, status: 'loading' });
  const queryClient = useQueryClient();

  // Fetch payroll periods
  const { data: payrollPeriods, isLoading: periodsLoading, error: periodsError } = useQuery({
    queryKey: ['payroll-periods'],
    queryFn: () => api.payroll.getPeriods(), // Use general payroll periods endpoint
    select: (response) => {
      // The API returns { success: true, data: [array], message: "...", timestamp: "..." }
      // So response.data.data is the actual array
      return response.data?.data || response.data || [];
    },
  });

  // Filter payroll periods based on status
  const pendingPeriods = Array.isArray(payrollPeriods) 
    ? payrollPeriods.filter((period: any) => 
        period.status === 'department_review' || 
        period.status === 'processing'
      )
    : [];
  
  const approvedPeriods = Array.isArray(payrollPeriods) 
    ? payrollPeriods.filter((period: any) => 
        period.status === 'approved' || 
        period.status === 'distributed' || 
        period.status === 'completed' ||
        period.status === 'hr_review'
      )
    : [];

  // Get periods for current tab
  const currentTabPeriods = activeTab === 'pending' ? pendingPeriods : approvedPeriods;

  // Auto-select current month payroll period
  useEffect(() => {
    const periodsToCheck = activeTab === 'pending' ? pendingPeriods : approvedPeriods;
    
    // Only auto-select if we have periods in the current tab
    if (Array.isArray(periodsToCheck) && periodsToCheck.length > 0) {
      // Check if current selection is still valid for the current tab
      const isCurrentPeriodInTab = periodsToCheck.some((p: any) => p.id === selectedPeriod);
      
      // Only auto-select if no period is selected or current selection is not in the active tab
      if (!selectedPeriod || !isCurrentPeriodInTab) {
        const currentDate = new Date();
        const currentYear = currentDate.getFullYear();
        const currentMonth = currentDate.getMonth() + 1; // getMonth() returns 0-11, so add 1
        
        // Look for current month's payroll period
        const currentMonthPeriod = periodsToCheck.find((period: any) => {
          const periodDate = new Date(period.start_date);
          return periodDate.getFullYear() === currentYear && 
                 periodDate.getMonth() + 1 === currentMonth;
        });
        
        if (currentMonthPeriod) {
          setSelectedPeriod(currentMonthPeriod.id);
        } else {
          // If current month not found, select the most recent period
          const sortedPeriods = [...periodsToCheck].sort((a: any, b: any) => 
            new Date(b.start_date).getTime() - new Date(a.start_date).getTime()
          );
          setSelectedPeriod(sortedPeriods[0].id);
        }
      }
    } else if (periodsToCheck.length === 0) {
      // If current tab has no periods, clear selection
      setSelectedPeriod('');
    }
  }, [payrollPeriods, selectedPeriod, activeTab, pendingPeriods, approvedPeriods]);

  // Fetch department payroll
  const { data: departmentPayroll, isLoading: payrollLoading, error } = useQuery({
    queryKey: ['department-payroll', selectedPeriod],
    queryFn: () => api.departmentHead.getDepartmentPayroll({ period_id: selectedPeriod }),
    enabled: !!selectedPeriod,
    select: (response) => response.data,
  });

  // Fetch detailed benefits for selected payroll record
  const { data: payrollBenefits, isLoading: benefitsLoading } = useQuery({
    queryKey: ['payroll-benefits', selectedPayroll?.id],
    queryFn: () => api.payroll.getRecordBenefits(selectedPayroll.id),
    enabled: !!selectedPayroll?.id,
    select: (response) => response.data?.data || [],
  });

  // Fetch detailed deductions for selected payroll record
  const { data: payrollDeductions, isLoading: deductionsLoading } = useQuery({
    queryKey: ['payroll-deductions', selectedPayroll?.id],
    queryFn: () => api.payroll.getRecordDeductions(selectedPayroll.id),
    enabled: !!selectedPayroll?.id,
    select: (response) => response.data?.data || [],
  });

  // Fetch leave summary for selected payroll record (to mirror PDF)
  const { data: payrollLeaveSummary, isLoading: leaveLoading } = useQuery({
    queryKey: ['payroll-leave-summary', selectedPayroll?.id],
    queryFn: () => api.payroll.getLeaveSummary(selectedPayroll.id),
    enabled: !!selectedPayroll?.id,
    select: (response) => response.data?.data || null,
  });

  // Approve payroll mutation
  const approvePayrollMutation = useMutation({
    mutationFn: (data: any) => api.departmentHead.approvePayroll(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-payroll'] });
      queryClient.invalidateQueries({ queryKey: ['payroll-periods'] });
      
      // Show success alert
      setAlertMessage({
        type: 'success',
        text: '✅ Payroll approved successfully! It will be sent to HR for final review.'
      });
      
      // Auto-hide after 5 seconds
      setTimeout(() => setAlertMessage(null), 5000);
    },
    onError: (error: any) => {
      // Show error alert
      setAlertMessage({
        type: 'error',
        text: `❌ ${error.response?.data?.message || 'Failed to approve payroll. Please try again.'}`
      });
      
      // Auto-hide after 5 seconds
      setTimeout(() => setAlertMessage(null), 5000);
    },
  });

  // Request HR review mutation
  const requestHRReviewMutation = useMutation({
    mutationFn: (data: any) => api.departmentHead.requestHRReview(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-payroll'] });
      queryClient.invalidateQueries({ queryKey: ['payroll-periods'] });
      
      // Show success alert
      setAlertMessage({
        type: 'success',
        text: 'HR review requested successfully! HR will review your comments and take appropriate action.'
      });
      
      // Auto-hide after 5 seconds
      setTimeout(() => setAlertMessage(null), 5000);
    },
    onError: (error: any) => {
      // Show error alert
      setAlertMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to request HR review. Please try again.'
      });
      
      // Auto-hide after 5 seconds
      setTimeout(() => setAlertMessage(null), 5000);
    },
  });

  // Filter payroll records
  const filteredPayroll = departmentPayroll?.data?.filter((record: any) => {
    const matchesSearch = 
      record.employee_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (record.employee_id_number || record.employee_id || '').toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  }) || [];

  // Get the selected period status
  const selectedPeriodStatus = Array.isArray(payrollPeriods)
    ? payrollPeriods.find((p: any) => p.id === selectedPeriod)?.status
    : null;

  // Department state flags
  const departmentPayrollRecords = departmentPayroll?.data || [];
  const isDepartmentApproved = departmentPayrollRecords.length > 0 && 
    departmentPayrollRecords.every((record: any) => record.status === 'approved_by_department');
  const hasHrReviewRequested = departmentPayrollRecords.some((record: any) => record.status === 'hr_review_requested');

  // Check if buttons should be disabled
  const isPeriodCompleted = isDepartmentApproved || 
                           selectedPeriodStatus === 'completed' ||
                           selectedPeriodStatus === 'distributed';

  const handleApprovePayroll = (data: any) => {
    if (isPeriodCompleted) {
      setAlertMessage({
        type: 'error',
        text: 'This payroll has already been completed and cannot be modified.'
      });
      setTimeout(() => setAlertMessage(null), 5000);
      return;
    }
    
    // Clear any existing alerts
    setAlertMessage(null);
    
    // Show immediate feedback
    setAlertMessage({
      type: 'success',
      text: 'Processing payroll approval...'
    });
    
    approvePayrollMutation.mutate(data);
  };

  const handleRequestHRReview = (data: any) => {
    if (isPeriodCompleted) {
      alert('This payroll has already been completed and cannot be modified.');
      return;
    }
    requestHRReviewMutation.mutate(data);
  };

  // Handle download paystubs for a period (server-combined PDF to match Employee format)
  const handleDownloadPaystubs = async (periodId: string) => {
    if (downloadingPeriod) return;
    setDownloadingPeriod(periodId);
    setDownloadModal({ open: true, status: 'loading', title: 'Generating paystubs', message: 'Please wait while we prepare the PDF.' });

    try {
      const response = await api.payroll.downloadPeriodPDF(periodId);
      const blob = response.data;
      if (!(blob instanceof Blob)) throw new Error('Invalid file response');
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `paystubs_${periodId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setDownloadModal({ open: true, status: 'success', title: 'Download started', message: 'Your paystubs are downloading now.' });
    } catch (error) {
      setDownloadModal({ open: true, status: 'error', title: 'Failed to download', message: 'We could not download the paystubs. Please try again.' });
    } finally {
      setDownloadingPeriod(null);
    }
  };

  // (template is provided by shared utility)

  const handleDownloadRecordPaystub = async (recordId: string) => {
    try {
      setDownloadModal({ open: true, status: 'loading', title: 'Generating paystub', message: 'Please wait while we prepare the PDF.' });
      const response = await api.payroll.downloadRecordPDF(recordId);
      const blob = response.data;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `paystub-${recordId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setDownloadModal({ open: true, status: 'success', title: 'Download started', message: 'Your paystub is downloading now.' });
    } catch (err) {
      setDownloadModal({ open: true, status: 'error', title: 'Failed to download', message: 'We could not download the paystub. Please try again.' });
    }
  };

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

  if (periodsLoading || payrollLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error || periodsError) {
    return (
      <Alert variant="error" title="Error Loading Payroll">
        Failed to load payroll data. Please try again.
        {periodsError && <div className="mt-2 text-sm">Periods Error: {periodsError.message}</div>}
        {error && <div className="mt-2 text-sm">Payroll Error: {error.message}</div>}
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
          <h1 className="text-2xl font-bold text-textPrimary">Payroll Review</h1>
          <p className="text-textSecondary">Review and approve department payroll</p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6" aria-label="Tabs">
            <button
              onClick={() => setActiveTab('pending')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'pending'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-textSecondary hover:text-textPrimary hover:border-gray-300'
              }`}
            >
              Pending Review ({pendingPeriods.length})
            </button>
            <button
              onClick={() => setActiveTab('approved')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'approved'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-textSecondary hover:text-textPrimary hover:border-gray-300'
              }`}
            >
              Approved Payroll ({approvedPeriods.length})
            </button>
          </nav>
        </div>
      </div>

      {/* Pending Review Tab */}
      {activeTab === 'pending' && (
        <>
          {/* Period Selection */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-textPrimary">Select Payroll Period</h3>
              <div className="text-sm text-textSecondary bg-blue-50 px-3 py-1 rounded-full">
                📅 Current month automatically selected
              </div>
            </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-textPrimary mb-2">
              Payroll Period
            </label>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              <option value="">Select Period</option>
              {Array.isArray(currentTabPeriods) && currentTabPeriods.map((period: any) => {
                const currentDate = new Date();
                const periodDate = new Date(period.start_date);
                const isCurrentMonth = periodDate.getFullYear() === currentDate.getFullYear() && 
                                     periodDate.getMonth() === currentDate.getMonth();
                
                return (
                  <option key={period.id} value={period.id}>
                    {period.period_name} ({new Date(period.start_date).toLocaleDateString()} - {new Date(period.end_date).toLocaleDateString()})
                    {isCurrentMonth ? ' (Current Month)' : ''}
                  </option>
                );
              })}
            </select>
          </div>
        </div>
      </div>

      {/* Payroll Summary */}
      {selectedPeriod && departmentPayroll && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <div className="p-2 rounded-md bg-blue-100 text-blue-600">
                  <DollarSign className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-textSecondary">Total Gross Pay</p>
                  <p className="text-2xl font-bold text-textPrimary">
                    ₱{Number(departmentPayroll.summary?.totalGrossPay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <div className="p-2 rounded-md bg-green-100 text-green-600">
                  <CheckCircle className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-textSecondary">Total Benefits</p>
                  <p className="text-2xl font-bold text-textPrimary">
                    ₱{Number(departmentPayroll.summary?.totalBenefits || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <div className="p-2 rounded-md bg-red-100 text-red-600">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-textSecondary">Total Deductions</p>
                  <p className="text-2xl font-bold text-textPrimary">
                    ₱{Number(departmentPayroll.summary?.totalDeductions || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <div className="p-2 rounded-md bg-purple-100 text-purple-600">
                  <DollarSign className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-textSecondary">Total Net Pay</p>
                  <p className="text-2xl font-bold text-textPrimary">
                    ₱{Number(departmentPayroll.summary?.totalNetPay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Department-level Actions */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-textPrimary">Department Payroll Review</h3>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-textSecondary">
                    Review and approve payroll for {departmentPayroll.summary?.totalEmployees || 0} employees in your department
                  </p>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    isDepartmentApproved ? 'bg-green-100 text-green-800' :
                    departmentPayrollRecords.length > 0 ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {isDepartmentApproved ? 'Department Approved' :
                     departmentPayrollRecords.length > 0 ? 'Pending Department Approval' :
                     'No Records'}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  onClick={() => handleApprovePayroll({ period_id: selectedPeriod, notes: 'Approved by department head' })}
                  isLoading={approvePayrollMutation.isPending}
                  disabled={isPeriodCompleted || hasHrReviewRequested}
                  title={hasHrReviewRequested ? 'HR review has been requested; approval is disabled' : undefined}
                  className="flex items-center gap-2"
                >
                  <CheckCircle className="h-4 w-4" />
                  {isDepartmentApproved ? 'Department Already Approved' : 'Approve Department Payroll'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowHrReviewModal(true)}
                  disabled={isPeriodCompleted}
                  className="flex items-center gap-2"
                >
                  <AlertCircle className="h-4 w-4" />
                  {isDepartmentApproved ? 'Sent to HR' : 'Request HR Review'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Search */}
      {selectedPeriod && (
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <Input
              placeholder="Search employees..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              leftIcon={<Search className="h-4 w-4 text-textSecondary" />}
            />
          </div>
        </div>
      )}

      {/* Payroll Records */}
      {selectedPeriod && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-textPrimary">
              Payroll Records ({filteredPayroll.length})
            </h3>
          </div>
          
          {filteredPayroll.length === 0 ? (
            <div className="p-8 text-center">
              <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-textSecondary">
                No payroll records found for the selected period.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredPayroll.map((record: any) => (
                <div key={record.id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center text-white font-semibold">
                        {record.employee_name.split(' ').map((n: string) => n[0]).join('')}
                      </div>
                      <div className="flex-1">
                        <h4 className="text-lg font-semibold text-textPrimary">
                          {record.employee_name}
                        </h4>
                        <p className="text-textSecondary">{record.employee_id_number || record.employee_id}</p>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3 text-sm">
                          <div>
                            <span className="text-textSecondary">Total Hours:</span>
                            <span className="ml-2 font-medium">{record.total_worked_hours || 0} hrs</span>
                          </div>
                          <div>
                            <span className="text-textSecondary">Gross Pay:</span>
                            <span className="ml-2 font-medium">₱{Number(record.gross_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                          </div>
                          <div>
                            <span className="text-textSecondary">Benefits:</span>
                            <span className="ml-2 font-medium text-green-600">+₱{Number(record.total_benefits || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                          </div>
                          <div>
                            <span className="text-textSecondary">Deductions:</span>
                            <span className="ml-2 font-medium text-red-600">-₱{Number(record.total_deductions || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                          </div>
                        </div>
                        <div className="mt-2 pt-2 border-t border-gray-100">
                          <div className="flex justify-between items-center">
                            <span className="text-textSecondary">Net Pay:</span>
                            <span className="text-lg font-bold text-primary">₱{Number(record.net_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm font-medium text-textPrimary">Status</p>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(record.status)}`}>
                          {record.status.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            setSelectedPayroll(record);
                            setShowPaystubModal(true);
                          }}
                        >
                          View Paystub
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleDownloadRecordPaystub(record.id)}>
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
        </>
      )}

      {/* Approved Payroll Tab */}
      {activeTab === 'approved' && (
        <div className="space-y-6">
          {approvedPeriods && approvedPeriods.length > 0 ? (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Period
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Date Range
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Employees
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Gross Pay
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Benefits
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Deductions
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Net Pay
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {approvedPeriods.map((period: any) => {
                      const totalEmployees = departmentPayroll?.data?.length || 0;
                      const totalGrossPay = departmentPayroll?.summary?.totalGrossPay || 0;
                      const totalBenefits = departmentPayroll?.summary?.totalBenefits || 0;
                      const totalDeductions = departmentPayroll?.summary?.totalDeductions || 0;
                      const totalNetPay = departmentPayroll?.summary?.totalNetPay || 0;

                      return (
                        <tr key={period.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-semibold text-textPrimary">{period.period_name}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-textSecondary">
                              {new Date(period.start_date).toLocaleDateString()} - {new Date(period.end_date).toLocaleDateString()}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(period.status)}`}>
                              {period.status.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-textPrimary">
                            {selectedPeriod === period.id ? totalEmployees : '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-textPrimary">
                            {selectedPeriod === period.id ? `₱${totalGrossPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-green-600">
                            {selectedPeriod === period.id ? `+₱${totalBenefits.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-red-600">
                            {selectedPeriod === period.id ? `-₱${totalDeductions.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-bold text-primary">
                            {selectedPeriod === period.id ? `₱${totalNetPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                            <div className="flex items-center justify-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedPeriod(period.id);
                                  setExpandedPeriod(expandedPeriod === period.id ? null : period.id);
                                }}
                                className="flex items-center gap-1"
                              >
                                <Calendar className="h-4 w-4" />
                                View Details
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDownloadPaystubs(period.id)}
                                disabled={downloadingPeriod === period.id}
                                className="flex items-center gap-1"
                              >
                                {downloadingPeriod === period.id ? (
                                  <>
                                    <LoadingSpinner size="sm" />
                                    Downloading...
                                  </>
                                ) : (
                                  <>
                                    <Download className="h-4 w-4" />
                                    Download
                                  </>
                                )}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
              <CheckCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-textSecondary">
                No approved payroll periods found.
              </p>
            </div>
          )}

          {/* Employee Details Table */}
          {expandedPeriod && selectedPeriod && departmentPayroll && departmentPayroll.data && departmentPayroll.data.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-textPrimary">
                      Employee Details
                    </h3>
                    <p className="text-sm text-textSecondary">
                      ({departmentPayroll.data.length} employee{departmentPayroll.data.length !== 1 ? 's' : ''})
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Employee
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                        ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Hours
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Gross Pay
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Benefits
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Deductions
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Net Pay
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredPayroll.map((record: any) => (
                      <tr key={record.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-semibold text-textPrimary">{record.employee_name}</div>
                            <div className="text-sm text-textSecondary">{record.position || 'N/A'}</div>
                          </div>
                        </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-textPrimary">
                          {record.employee_id_number || record.employee_id}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-textPrimary">
                          {Number(record.total_worked_hours || 0).toFixed(1)} hrs
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-textPrimary">
                          ₱{Number(record.gross_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-green-600">
                          ₱{Number(record.total_benefits || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-red-600">
                          ₱{Number(record.total_deductions || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-bold text-primary">
                          ₱{Number(record.net_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(record.status)}`}>
                            {record.status.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Paystub Modal - updated to mirror server PDF & Employee preview */}
      {showPaystubModal && selectedPayroll && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="p-6 border-b border-gray-200">
              <div className="text-center">
                <h1 className="text-lg font-bold text-textPrimary">TITO HR Management</h1>
                <div className="text-base font-semibold text-textPrimary mt-1">Paystub</div>
                <div className="text-sm text-textSecondary mt-1">{selectedPayroll.period_name}</div>
              </div>
            </div>

            {/* Employee Information */}
            <div className="p-6 border-b border-gray-200">
              <div className="border border-gray-200 rounded-lg p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center py-1"><span className="text-textSecondary">Employee</span><span className="ml-auto font-medium">{selectedPayroll.employee_name || 'N/A'}</span></div>
                  <div className="flex items-center py-1"><span className="text-textSecondary">Employee ID</span><span className="ml-auto font-medium">{selectedPayroll.employee_id_number || selectedPayroll.employee_id || 'N/A'}</span></div>
                  <div className="flex items-center py-1"><span className="text-textSecondary">Department</span><span className="ml-auto font-medium">{selectedPayroll.department_name || 'N/A'}</span></div>
                  <div className="flex items-center py-1"><span className="text-textSecondary">Pay Date</span><span className="ml-auto font-medium">{new Date().toLocaleDateString()}</span></div>
                </div>
              </div>
            </div>

            {/* Salary Details */}
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-textPrimary mb-4">Salary Details</h3>
              <div className="border border-gray-200 rounded-lg p-4 text-sm">
                {[
                  ['Monthly Salary', `₱${Number(selectedPayroll.monthly_salary || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
                  ['Total Work Hours', `${Number(selectedPayroll.total_worked_hours || 0).toFixed(2)} hrs`],
                  ['Overtime Hours', `${Number(selectedPayroll.total_overtime_hours || 0).toFixed(2)} hrs`],
                  ['Gross Pay', `₱${Number(selectedPayroll.gross_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
                ].map(([label, value], idx) => (
                  <div key={idx} className={`flex items-center py-1 ${idx === 3 ? 'mt-2 pt-2 border-t' : ''}`}>
                    <span className="pr-3 flex-1 min-w-0 text-textPrimary">{label as string}</span>
                    <span className="w-28 md:w-32 text-right font-medium tabular-nums">{value as string}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Benefits and Deductions */}
            <div className="p-6 border-b border-gray-200 grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Benefits */}
              <div className="border border-gray-200 rounded-lg">
                <div className="bg-gray-50 px-4 py-2 font-semibold">Benefits</div>
                {benefitsLoading ? (
                  <div className="flex justify-center py-4"><LoadingSpinner size="sm" /></div>
                ) : payrollBenefits && payrollBenefits.length > 0 ? (
                  <div className="p-3 text-sm">
                    {payrollBenefits.map((b: any, idx: number) => (
                      <div key={idx} className="flex items-center py-1">
                        <span className="pr-3 flex-1 min-w-0">{b.benefit_name}</span>
                        <span className="w-28 md:w-32 text-right font-medium tabular-nums">+₱{Number(b.benefit_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    ))}
                    <div className="border-t mt-1 pt-2 flex items-center py-1 font-semibold">
                      <span className="pr-3 flex-1 min-w-0">Total Benefits</span>
                      <span className="w-28 md:w-32 text-right tabular-nums">+₱{Number(selectedPayroll.total_benefits || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 text-sm text-textSecondary">No benefits</div>
                )}
              </div>

              {/* Deductions */}
              <div className="border border-gray-200 rounded-lg">
                <div className="bg-gray-50 px-4 py-2 font-semibold">Deductions</div>
                {deductionsLoading ? (
                  <div className="flex justify-center py-4"><LoadingSpinner size="sm" /></div>
                ) : payrollDeductions && payrollDeductions.length > 0 ? (
                  <div className="p-3 text-sm">
                    {payrollDeductions.map((d: any, idx: number) => (
                      <div key={idx} className="flex items-center py-1">
                        <span className="pr-3 flex-1 min-w-0">{d.deduction_name}</span>
                        <span className="w-28 md:w-32 text-right font-medium tabular-nums">-₱{Number(d.deduction_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    ))}
                    <div className="border-t mt-1 pt-2 flex items-center py-1 font-semibold">
                      <span className="pr-3 flex-1 min-w-0">Total Deductions</span>
                      <span className="w-28 md:w-32 text-right tabular-nums">-₱{Number(selectedPayroll.total_deductions || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 text-sm text-textSecondary">No deductions</div>
                )}
              </div>
            </div>

            {/* Summary & Leave */}
            <div className="p-6 bg-gray-50 border-t border-gray-200">
              <div className="border border-gray-200 rounded-lg p-4 text-sm">
                {[
                  ['Gross Pay', `₱${Number(selectedPayroll.gross_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
                  ['Benefits', `+₱${Number(selectedPayroll.total_benefits || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
                  ['Deductions', `-₱${Number(selectedPayroll.total_deductions || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
                ].map(([label, value], idx) => (
                  <div key={idx} className="flex items-center py-1">
                    <span className="pr-3 flex-1 min-w-0">{label as string}</span>
                    <span className="w-28 md:w-32 text-right font-semibold tabular-nums">{value as string}</span>
                  </div>
                ))}
                <div className="flex items-center py-2 mt-2 border-t"><span className="pr-3 flex-1 min-w-0 font-semibold">Net Pay</span><span className="w-28 md:w-32 text-right text-lg font-bold tabular-nums text-primary">₱{Number(selectedPayroll.net_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>

                {leaveLoading ? null : payrollLeaveSummary && (
                  <div className="mt-3 border-t pt-3">
                    <div className="flex items-center py-1"><span className="text-textSecondary">Total Leave Days (this period)</span><span className="ml-auto font-semibold">{payrollLeaveSummary.total_leave_days || 0}</span></div>
                    {Array.isArray(payrollLeaveSummary.breakdown) && payrollLeaveSummary.breakdown.length > 0 && (
                      <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2">
                        {payrollLeaveSummary.breakdown.map((it: any, idx: number) => (
                          <div key={idx} className="flex items-center justify-between text-xs bg-gray-50 px-2 py-1 rounded">
                            <span className="text-textSecondary">{it.leave_type_name}</span>
                            <span className="font-medium">{it.days} day{it.days === 1 ? '' : 's'}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="mt-4 text-xs text-center text-textSecondary">Generated on: {new Date().toLocaleString()}</div>
            </div>

            {/* Modal Actions */}
            <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowPaystubModal(false);
                  setSelectedPayroll(null);
                }}
              >
                Close
              </Button>
              <Button
                onClick={() => handleDownloadRecordPaystub(selectedPayroll.id)}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Download PDF
              </Button>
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

      {/* HR Review Request Modal */}
      {showHrReviewModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-textPrimary">Request HR Review</h2>
              <p className="text-sm text-textSecondary mt-1">
                Add comments to help HR understand what needs to be reviewed
              </p>
            </div>

            {/* Content */}
            <div className="px-6 py-4">
              <div className="mb-4">
                <label className="block text-sm font-medium text-textPrimary mb-2">
                  Review Comments <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={hrReviewNotes}
                  onChange={(e) => setHrReviewNotes(e.target.value)}
                  placeholder="Please specify what needs to be reviewed (e.g., incorrect hours, missing benefits, etc.)"
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>
              
              <Alert variant="info" title="Important">
                Your comments will be visible to HR and will help them prioritize the review.
              </Alert>
            </div>

            {/* Actions */}
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowHrReviewModal(false);
                  setHrReviewNotes('');
                }}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  if (!hrReviewNotes.trim()) {
                    alert('Please provide review comments before submitting');
                    return;
                  }
                  handleRequestHRReview({ period_id: selectedPeriod, notes: hrReviewNotes });
                  setShowHrReviewModal(false);
                  setHrReviewNotes('');
                }}
                disabled={requestHRReviewMutation.isPending}
                className="flex items-center gap-2"
              >
                {requestHRReviewMutation.isPending ? (
                  <>
                    <LoadingSpinner size="sm" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-4 w-4" />
                    Submit Request
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
