import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Download, CheckCircle, AlertCircle, DollarSign, Calendar, Plus, Minus } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { api } from '../../services/api';

export const PayrollReview: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [showPaystubModal, setShowPaystubModal] = useState(false);
  const [selectedPayroll, setSelectedPayroll] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'pending' | 'approved'>('pending');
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
    onError: (error: any) => {
      console.error('❌ Failed to fetch payroll periods:', error);
    },
  });

  // Filter payroll periods based on status
  const pendingPeriods = Array.isArray(payrollPeriods) 
    ? payrollPeriods.filter((period: any) => 
        period.status === 'department_review' || 
        period.status === 'processing' || 
        period.status === 'hr_review'
      )
    : [];
  
  const approvedPeriods = Array.isArray(payrollPeriods) 
    ? payrollPeriods.filter((period: any) => 
        period.status === 'approved' || 
        period.status === 'distributed' || 
        period.status === 'completed'
      )
    : [];

  // Get periods for current tab
  const currentTabPeriods = activeTab === 'pending' ? pendingPeriods : approvedPeriods;

  // Auto-select current month payroll period
  useEffect(() => {
    const periodsToCheck = activeTab === 'pending' ? pendingPeriods : approvedPeriods;
    if (Array.isArray(periodsToCheck) && periodsToCheck.length > 0 && !selectedPeriod) {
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

  // Approve payroll mutation
  const approvePayrollMutation = useMutation({
    mutationFn: (data: any) => api.departmentHead.approvePayroll(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-payroll'] });
      queryClient.invalidateQueries({ queryKey: ['payroll-periods'] });
      console.log('✅ Department payroll approved successfully!');
    },
    onError: (error: any) => {
      console.error('❌ Failed to approve payroll:', error);
    },
  });

  // Request HR review mutation
  const requestHRReviewMutation = useMutation({
    mutationFn: (data: any) => api.departmentHead.requestHRReview(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-payroll'] });
      queryClient.invalidateQueries({ queryKey: ['payroll-periods'] });
      console.log('✅ HR review requested successfully!');
    },
    onError: (error: any) => {
      console.error('❌ Failed to request HR review:', error);
    },
  });

  // Filter payroll records
  const filteredPayroll = departmentPayroll?.data?.filter((record: any) => {
    const matchesSearch = 
      record.employee_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.employee_id.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  }) || [];

  const handleApprovePayroll = (data: any) => {
    approvePayrollMutation.mutate(data);
  };

  const handleRequestHRReview = (data: any) => {
    requestHRReviewMutation.mutate(data);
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">Payroll Review</h1>
          <p className="text-textSecondary">Review and approve department payroll</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            Download PDF
          </Button>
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
                    ${departmentPayroll.summary?.totalGrossPay?.toLocaleString() || 0}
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
                    ${departmentPayroll.summary?.totalBenefits?.toLocaleString() || 0}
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
                    ${departmentPayroll.summary?.totalDeductions?.toLocaleString() || 0}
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
                    ${departmentPayroll.summary?.totalNetPay?.toLocaleString() || 0}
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
                <p className="text-textSecondary">
                  Review and approve payroll for {departmentPayroll.summary?.totalEmployees || 0} employees in your department
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  onClick={() => handleApprovePayroll({ period_id: selectedPeriod, notes: 'Approved by department head' })}
                  isLoading={approvePayrollMutation.isPending}
                  className="flex items-center gap-2"
                >
                  <CheckCircle className="h-4 w-4" />
                  Approve Department Payroll
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleRequestHRReview({ period_id: selectedPeriod, notes: 'Requesting HR review' })}
                  isLoading={requestHRReviewMutation.isPending}
                  className="flex items-center gap-2"
                >
                  <AlertCircle className="h-4 w-4" />
                  Request HR Review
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
                        <p className="text-textSecondary">{record.employee_id}</p>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3 text-sm">
                          <div>
                            <span className="text-textSecondary">Total Hours:</span>
                            <span className="ml-2 font-medium">{record.total_worked_hours || 0} hrs</span>
                          </div>
                          <div>
                            <span className="text-textSecondary">Gross Pay:</span>
                            <span className="ml-2 font-medium">${record.gross_pay.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-textSecondary">Benefits:</span>
                            <span className="ml-2 font-medium text-green-600">+${record.total_benefits.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-textSecondary">Deductions:</span>
                            <span className="ml-2 font-medium text-red-600">-${record.total_deductions.toLocaleString()}</span>
                          </div>
                        </div>
                        <div className="mt-2 pt-2 border-t border-gray-100">
                          <div className="flex justify-between items-center">
                            <span className="text-textSecondary">Net Pay:</span>
                            <span className="text-lg font-bold text-primary">${record.net_pay.toLocaleString()}</span>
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
                        <Button variant="outline" size="sm">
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
          {approvedPayrollPeriods && approvedPayrollPeriods.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {approvedPayrollPeriods.map((period: any) => (
                <div key={period.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-textPrimary">{period.period_name}</h3>
                      <p className="text-sm text-textSecondary">
                        {new Date(period.start_date).toLocaleDateString()} - {new Date(period.end_date).toLocaleDateString()}
                      </p>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(period.status)}`}>
                      {period.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-textSecondary">Employees:</span>
                      <span className="font-medium">{period.total_employees}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-textSecondary">Gross Pay:</span>
                      <span className="font-medium">${Number(period.total_gross_pay).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-textSecondary">Benefits:</span>
                      <span className="font-medium text-green-600">+${Number(period.total_benefits).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-textSecondary">Deductions:</span>
                      <span className="font-medium text-red-600">-${Number(period.total_deductions).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-gray-200">
                      <span className="text-textPrimary font-semibold">Net Pay:</span>
                      <span className="font-bold text-primary">${Number(period.total_net_pay).toLocaleString()}</span>
                    </div>
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex justify-between text-xs text-textSecondary">
                      <span>Generated: {new Date(period.generated_at).toLocaleDateString()}</span>
                      {period.completed_at && (
                        <span>Completed: {new Date(period.completed_at).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
              <CheckCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-textSecondary">
                No approved payroll periods found.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Paystub Modal */}
      {showPaystubModal && selectedPayroll && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* Paystub Header */}
            <div className="bg-primary p-6 rounded-t-lg">
              <div className="text-center">
                <h2 className="text-2xl font-bold text-black">TITO HR MANAGEMENT SYSTEM</h2>
                <p className="text-lg text-black font-semibold">PAYSTUB</p>
                <p className="text-sm text-gray-700">
                  {selectedPayroll.period_name} ({new Date(selectedPayroll.start_date).toLocaleDateString()} - {new Date(selectedPayroll.end_date).toLocaleDateString()})
                </p>
              </div>
            </div>

            {/* Employee Information */}
            <div className="p-6 border-b border-gray-200">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-textPrimary mb-4">Employee Information</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-textSecondary">Employee ID:</span>
                      <span className="font-medium">{selectedPayroll.employee_id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-textSecondary">Name:</span>
                      <span className="font-medium">{selectedPayroll.employee_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-textSecondary">Department:</span>
                      <span className="font-medium">{selectedPayroll.department_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-textSecondary">Position:</span>
                      <span className="font-medium">{selectedPayroll.position || 'N/A'}</span>
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-textPrimary mb-4">Pay Period</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-textSecondary">Period:</span>
                      <span className="font-medium">{selectedPayroll.period_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-textSecondary">Start Date:</span>
                      <span className="font-medium">{new Date(selectedPayroll.start_date).toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-textSecondary">End Date:</span>
                      <span className="font-medium">{new Date(selectedPayroll.end_date).toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-textSecondary">Status:</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedPayroll.status)}`}>
                        {selectedPayroll.status.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Salary Details */}
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-textPrimary mb-4">Salary Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-textSecondary">Monthly Salary:</span>
                    <span className="font-medium">${(selectedPayroll.monthly_salary || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-textSecondary">Total Work Hours:</span>
                    <span className="font-medium">{selectedPayroll.total_worked_hours || 0} hrs</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-textSecondary">Overtime Hours:</span>
                    <span className="font-medium">{selectedPayroll.total_overtime_hours || 0} hrs</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-textSecondary">Gross Pay:</span>
                    <span className="font-medium text-lg">${selectedPayroll.gross_pay.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Benefits Breakdown */}
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-textPrimary mb-4 flex items-center gap-2">
                <Plus className="h-5 w-5 text-green-600" />
                Benefits Breakdown
              </h3>
              {benefitsLoading ? (
                <div className="flex justify-center py-4">
                  <LoadingSpinner size="sm" />
                </div>
              ) : payrollBenefits && payrollBenefits.length > 0 ? (
                <div className="space-y-3">
                  {payrollBenefits.map((benefit: any, index: number) => (
                    <div key={index} className="flex justify-between items-center py-2 px-3 bg-green-50 rounded-lg">
                      <div>
                        <span className="font-medium text-textPrimary">{benefit.benefit_name}</span>
                        <span className="text-sm text-textSecondary ml-2">({benefit.benefit_category})</span>
                      </div>
                      <span className="font-semibold text-green-600">+${Number(benefit.benefit_amount).toLocaleString()}</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center pt-2 border-t border-green-200">
                    <span className="font-semibold text-textPrimary">Total Benefits:</span>
                    <span className="font-bold text-green-600 text-lg">+${selectedPayroll.total_benefits.toLocaleString()}</span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 text-textSecondary">
                  <p>No benefits recorded for this period</p>
                </div>
              )}
            </div>

            {/* Deductions Breakdown */}
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-textPrimary mb-4 flex items-center gap-2">
                <Minus className="h-5 w-5 text-red-600" />
                Deductions Breakdown
              </h3>
              {deductionsLoading ? (
                <div className="flex justify-center py-4">
                  <LoadingSpinner size="sm" />
                </div>
              ) : payrollDeductions && payrollDeductions.length > 0 ? (
                <div className="space-y-3">
                  {payrollDeductions.map((deduction: any, index: number) => (
                    <div key={index} className="flex justify-between items-center py-2 px-3 bg-red-50 rounded-lg">
                      <div>
                        <span className="font-medium text-textPrimary">{deduction.deduction_name}</span>
                        <span className="text-sm text-textSecondary ml-2">({deduction.deduction_category})</span>
                      </div>
                      <span className="font-semibold text-red-600">-${Number(deduction.deduction_amount).toLocaleString()}</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center pt-2 border-t border-red-200">
                    <span className="font-semibold text-textPrimary">Total Deductions:</span>
                    <span className="font-bold text-red-600 text-lg">-${selectedPayroll.total_deductions.toLocaleString()}</span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 text-textSecondary">
                  <p>No deductions recorded for this period</p>
                </div>
              )}
            </div>

            {/* Final Calculation */}
            <div className="p-6 bg-gray-50">
              <div className="flex justify-between items-center">
                <span className="text-xl font-semibold text-textPrimary">Net Pay:</span>
                <span className="text-3xl font-bold text-primary">${selectedPayroll.net_pay.toLocaleString()}</span>
              </div>
              <div className="mt-4 text-sm text-textSecondary">
                <p>Payment will be processed according to company policy.</p>
              </div>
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
                onClick={() => {
                  // TODO: Implement PDF download
                  console.log('Download paystub PDF');
                }}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Download PDF
              </Button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
