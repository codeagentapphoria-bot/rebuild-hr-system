import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Download, CheckCircle, AlertCircle, DollarSign, Calendar, Plus, Minus } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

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
  const [expandedPeriod, setExpandedPeriod] = useState<string | null>(null);
  const [downloadingPeriod, setDownloadingPeriod] = useState<string | null>(null);
  const [hrReviewNotes, setHrReviewNotes] = useState('');
  const [showHrReviewModal, setShowHrReviewModal] = useState(false);
  const [alertMessage, setAlertMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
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

  // Approve payroll mutation
  const approvePayrollMutation = useMutation({
    mutationFn: (data: any) => api.departmentHead.approvePayroll(data),
    onSuccess: (response) => {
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
      console.error('❌ Failed to approve payroll:', error);
      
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
      console.log('✅ HR review requested successfully!');
      
      // Show success alert
      setAlertMessage({
        type: 'success',
        text: 'HR review requested successfully! HR will review your comments and take appropriate action.'
      });
      
      // Auto-hide after 5 seconds
      setTimeout(() => setAlertMessage(null), 5000);
    },
    onError: (error: any) => {
      console.error('❌ Failed to request HR review:', error);
      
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
      record.employee_id.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  }) || [];

  // Get the selected period status
  const selectedPeriodStatus = Array.isArray(payrollPeriods)
    ? payrollPeriods.find((p: any) => p.id === selectedPeriod)?.status
    : null;

  // Check if this department's payroll records have been approved
  const departmentPayrollRecords = departmentPayroll?.data || [];
  const isDepartmentApproved = departmentPayrollRecords.length > 0 && 
    departmentPayrollRecords.every((record: any) => record.status === 'approved_by_department');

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

  // Handle download paystubs for a period
  const handleDownloadPaystubs = async (periodId: string) => {
    if (downloadingPeriod) return; // Prevent multiple simultaneous downloads
    
    setDownloadingPeriod(periodId);

    try {
      // Get payroll data for this period
      const payrollData = await api.departmentHead.getDepartmentPayroll({ period_id: periodId });
      const records = payrollData.data?.data || [];

      if (records.length === 0) {
        alert('No payroll records found for this period');
        setDownloadingPeriod(null);
        return;
      }

      // Get period info
      const period = Array.isArray(payrollPeriods) 
        ? payrollPeriods.find((p: any) => p.id === periodId)
        : null;
      
      const periodName = period?.period_name || 'Unknown';

      // Create PDF
      const pdf = new jsPDF('p', 'mm', 'a4');
      let firstPage = true;

      for (const record of records) {
        // Fetch benefits and deductions for this record
        const [benefitsRes, deductionsRes] = await Promise.all([
          api.payroll.getPayrollBenefits(record.id),
          api.payroll.getPayrollDeductions(record.id)
        ]);

        const benefits = benefitsRes.data?.data || [];
        const deductions = deductionsRes.data?.data || [];

        // Generate paystub HTML
        const paystubHtml = generatePaystubHTML(record, benefits, deductions, period);

        // Convert HTML to image
        const tempDiv = document.createElement('div');
        tempDiv.style.position = 'absolute';
        tempDiv.style.left = '-9999px';
        tempDiv.style.width = '800px';
        tempDiv.style.padding = '20px';
        tempDiv.style.backgroundColor = '#fff';
        tempDiv.innerHTML = paystubHtml;
        document.body.appendChild(tempDiv);

        const canvas = await html2canvas(tempDiv, {
          scale: 2,
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff',
        });

        document.body.removeChild(tempDiv);

        // Add to PDF
        if (!firstPage) {
          pdf.addPage();
        }

        const imgData = canvas.toDataURL('image/png');
        const margin = 10;
        const imgWidth = 210 - (margin * 2);
        const pdfHeight = (canvas.height * imgWidth) / canvas.width;
        pdf.addImage(imgData, 'PNG', margin, margin, imgWidth, pdfHeight);

        firstPage = false;
      }

      // Save PDF
      const safePeriodName = periodName.replace(/[^a-z0-9]/gi, '_');
      pdf.save(`paystubs_${safePeriodName}.pdf`);
      
    } catch (error: any) {
      console.error('Error downloading paystubs:', error);
      alert('Failed to download paystubs. Please try again.');
    } finally {
      setDownloadingPeriod(null);
    }
  };

  // Generate paystub HTML content
  const generatePaystubHTML = (record: any, benefits: any[], deductions: any[], period: any) => {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              font-family: Arial, sans-serif; 
              padding: 10px; 
              color: #000;
              max-width: 800px;
              margin: 0 auto;
            }
            .header { 
              text-align: center; 
              margin-bottom: 15px;
              padding-bottom: 10px;
              border-bottom: 3px solid #000;
            }
            .header h1 { 
              color: #000; 
              font-size: 20px;
              margin-bottom: 5px;
            }
            .header h2 { 
              color: #000; 
              font-size: 18px;
              margin-bottom: 8px;
            }
            .header p { 
              color: #000; 
              font-size: 11px;
            }
            .employee-info {
              background: #f9fafb;
              padding: 10px;
              border-radius: 3px;
              margin-bottom: 15px;
              border-left: 4px solid #000;
            }
            .employee-info h3 {
              font-size: 13px;
              color: #000;
              margin-bottom: 8px;
            }
            .employee-info .info-row {
              display: flex;
              gap: 20px;
              margin-bottom: 3px;
            }
            .employee-info .info-row span:first-child {
              font-weight: 600;
              min-width: 100px;
            }
            .section {
              margin-bottom: 15px;
            }
            .section h3 {
              background: #000;
              color: white;
              padding: 6px 10px;
              font-size: 12px;
              margin-bottom: 8px;
              border-radius: 2px;
            }
            .section-content {
              padding: 8px;
              background: #f9fafb;
            }
            .section-content .info-row {
              display: flex;
              justify-content: space-between;
              padding: 4px 0;
              border-bottom: 1px solid #ccc;
            }
            .section-content .info-row:last-child {
              border-bottom: none;
            }
            .amount {
              font-weight: 600;
              text-align: right;
            }
            .net-pay-section {
              background: #fff;
              padding: 10px;
              border: 2px solid #000;
              text-align: center;
              margin: 15px 0;
            }
            .net-pay-section h3 {
              background: #000;
              color: white;
              padding: 8px;
              margin: -10px -10px 8px -10px;
            }
            .net-pay-amount {
              font-size: 24px;
              font-weight: bold;
              color: #000;
            }
            .footer {
              margin-top: 20px;
              padding-top: 8px;
              border-top: 1px solid #ccc;
              text-align: center;
              color: #000;
              font-size: 9px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>TITO HR MANAGEMENT SYSTEM</h1>
            <h2>PAYSTUB</h2>
            <p>${period?.period_name || 'N/A'}</p>
          </div>

          <div class="employee-info">
            <h3>Employee Information</h3>
            <div class="info-row">
              <span>Name:</span>
              <span>${record.employee_name || 'N/A'}</span>
            </div>
            <div class="info-row">
              <span>Employee ID:</span>
              <span>${record.employee_id || 'N/A'}</span>
            </div>
            <div class="info-row">
              <span>Department:</span>
              <span>${record.department_name || 'N/A'}</span>
            </div>
          </div>

          <div class="section">
            <h3>Salary Details</h3>
            <div class="section-content">
              <div class="info-row">
                <span>Monthly Salary:</span>
                <span class="amount">₱${Number(record.monthly_salary || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div class="info-row">
                <span>Total Work Hours:</span>
                <span class="amount">${Number(record.total_worked_hours || 0).toFixed(2)} hours</span>
              </div>
              <div class="info-row">
                <span>Overtime Hours:</span>
                <span class="amount">${Number(record.total_overtime_hours || 0).toFixed(2)} hours</span>
              </div>
              <div class="info-row">
                <span>Gross Pay:</span>
                <span class="amount">₱${Number(record.gross_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          <div class="section">
            <h3>Benefits Breakdown</h3>
            <div class="section-content">
              ${benefits.length > 0 ? benefits.map((benefit: any) => {
                const name = benefit.benefit_name || benefit.name || 'Benefit';
                const amount = Number(benefit.benefit_amount || benefit.amount || 0);
                return `
                  <div class="info-row">
                    <span>${name}:</span>
                    <span class="amount">+₱${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                `;
              }).join('') : '<div class="info-row"><span>No benefits</span></div>'}
              <div class="info-row" style="border-top: 2px solid #000; margin-top: 10px; padding-top: 10px; font-weight: bold;">
                <span>Total Benefits:</span>
                <span class="amount">+₱${Number(record.total_benefits || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          <div class="section">
            <h3>Deductions Breakdown</h3>
            <div class="section-content">
              ${deductions.length > 0 ? deductions.map((deduction: any) => {
                const name = deduction.deduction_name || deduction.name || 'Deduction';
                const amount = Number(deduction.deduction_amount || deduction.amount || 0);
                return `
                  <div class="info-row">
                    <span>${name}:</span>
                    <span class="amount">-₱${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                `;
              }).join('') : '<div class="info-row"><span>No deductions</span></div>'}
              <div class="info-row" style="border-top: 2px solid #000; margin-top: 10px; padding-top: 10px; font-weight: bold;">
                <span>Total Deductions:</span>
                <span class="amount">-₱${Number(record.total_deductions || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          <div class="net-pay-section">
            <h3>Final Calculation</h3>
            <div class="net-pay-amount">₱${Number(record.net_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <p style="margin-top: 10px; color: #000;">Net Pay</p>
          </div>

          <div class="footer">
            <p>Generated on: ${new Date().toLocaleString()}</p>
            <p>This is a computer-generated document. No signature is required.</p>
          </div>
        </body>
      </html>
    `;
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
                    ₱{departmentPayroll.summary?.totalGrossPay?.toLocaleString() || 0}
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
                    ₱{departmentPayroll.summary?.totalBenefits?.toLocaleString() || 0}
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
                    ₱{departmentPayroll.summary?.totalDeductions?.toLocaleString() || 0}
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
                    ₱{departmentPayroll.summary?.totalNetPay?.toLocaleString() || 0}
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
                  disabled={isPeriodCompleted}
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
                        <p className="text-textSecondary">{record.employee_id}</p>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3 text-sm">
                          <div>
                            <span className="text-textSecondary">Total Hours:</span>
                            <span className="ml-2 font-medium">{record.total_worked_hours || 0} hrs</span>
                          </div>
                          <div>
                            <span className="text-textSecondary">Gross Pay:</span>
                            <span className="ml-2 font-medium">₱{record.gross_pay.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-textSecondary">Benefits:</span>
                            <span className="ml-2 font-medium text-green-600">+₱{record.total_benefits.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-textSecondary">Deductions:</span>
                            <span className="ml-2 font-medium text-red-600">-₱{record.total_deductions.toLocaleString()}</span>
                          </div>
                        </div>
                        <div className="mt-2 pt-2 border-t border-gray-100">
                          <div className="flex justify-between items-center">
                            <span className="text-textSecondary">Net Pay:</span>
                            <span className="text-lg font-bold text-primary">₱{record.net_pay.toLocaleString()}</span>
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
                      // Fetch payroll data for this period to get accurate totals
                      const periodPayroll = departmentPayroll?.summary || {};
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
                          {record.employee_id}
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
                    <span className="font-medium">₱{(selectedPayroll.monthly_salary || 0).toLocaleString()}</span>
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
                    <span className="font-medium text-lg">₱{selectedPayroll.gross_pay.toLocaleString()}</span>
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
                      <span className="font-semibold text-green-600">+₱{Number(benefit.benefit_amount).toLocaleString()}</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center pt-2 border-t border-green-200">
                    <span className="font-semibold text-textPrimary">Total Benefits:</span>
                    <span className="font-bold text-green-600 text-lg">+₱{selectedPayroll.total_benefits.toLocaleString()}</span>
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
                      <span className="font-semibold text-red-600">-₱{Number(deduction.deduction_amount).toLocaleString()}</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center pt-2 border-t border-red-200">
                    <span className="font-semibold text-textPrimary">Total Deductions:</span>
                    <span className="font-bold text-red-600 text-lg">-₱{selectedPayroll.total_deductions.toLocaleString()}</span>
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
                <span className="text-3xl font-bold text-primary">₱{selectedPayroll.net_pay.toLocaleString()}</span>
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
