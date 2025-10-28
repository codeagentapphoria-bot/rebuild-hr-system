import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Download, DollarSign, Calendar, Users, CheckCircle, Clock, Eye, RotateCcw, Send, Play } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { PayrollApprovalForm } from '../../components/forms/PayrollApprovalForm';
import { PayrollDetailsModal } from '../../components/forms/PayrollDetailsModal';
import { api } from '../../services/api';
import { useAuthStore } from '../../store/auth';
import type { PayrollPeriod, PayrollRecord, Employee } from '../../types';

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
  const [alertMessage, setAlertMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [reprocessingId, setReprocessingId] = useState<string | null>(null);
  const [sendingForReviewId, setSendingForReviewId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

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
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['payroll-periods'] });
      queryClient.invalidateQueries({ queryKey: ['payroll-records'] });
      console.log('✅ Payroll generation completed successfully!', response.data);
      
      // Show success alert
      setAlertMessage({
        type: 'success',
        text: 'Payroll generation completed successfully! Check the Payroll Periods tab to see the new period.'
      });
      
      // Auto-hide after 5 seconds
      setTimeout(() => setAlertMessage(null), 5000);
    },
    onError: (error: any) => {
      console.error('❌ Error generating payroll:', error);
      const errorMessage = error.response?.data?.message || 'Failed to generate payroll';
      console.error('❌ Error:', errorMessage);
      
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
        console.error('❌ Error:', message);
        setAlertMessage({ type: 'error', text: message });
        setTimeout(() => setAlertMessage(null), 5000);
      }
    } catch (error: any) {
      console.error('❌ Error reprocessing payroll:', error);
      const errorMessage = error.response?.data?.message || 'Failed to reprocess payroll';
      console.error('❌ Error:', errorMessage);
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
        console.error('❌ Error:', message);
        setAlertMessage({ type: 'error', text: message });
        setTimeout(() => setAlertMessage(null), 5000);
      }
    } catch (error: any) {
      console.error('❌ Error sending payroll for review:', error);
      const errorMessage = error.response?.data?.message || 'Failed to send payroll for review';
      console.error('❌ Error:', errorMessage);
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
        console.log('✅ Payroll period approved successfully!');
      } else {
        console.error('❌ Error:', response.data.message || 'Failed to approve payroll period');
      }
    } catch (error: any) {
      console.error('❌ Error approving payroll period:', error);
      const errorMessage = error.response?.data?.message || 'Failed to approve payroll period';
      console.error('❌ Error:', errorMessage);
    }
  };

  // Handle distribute period
  const handleDistributePeriod = async (periodId: string) => {
    try {
      const response = await api.payroll.distributePeriod(periodId);
      
      if (response.data.success) {
        queryClient.invalidateQueries({ queryKey: ['payroll-periods'] });
        queryClient.invalidateQueries({ queryKey: ['payroll-records'] });
        console.log('✅ Payroll distributed successfully!');
      } else {
        console.error('❌ Error:', response.data.message || 'Failed to distribute payroll');
      }
    } catch (error: any) {
      console.error('❌ Error distributing payroll:', error);
      const errorMessage = error.response?.data?.message || 'Failed to distribute payroll';
      console.error('❌ Error:', errorMessage);
    }
  };

  // Handle complete period
  const handleCompletePeriod = async (periodId: string) => {
    try {
      const response = await api.payroll.completePeriod(periodId);
      
      if (response.data.success) {
        queryClient.invalidateQueries({ queryKey: ['payroll-periods'] });
        queryClient.invalidateQueries({ queryKey: ['payroll-records'] });
        console.log('✅ Payroll period completed successfully!');
      } else {
        console.error('❌ Error:', response.data.message || 'Failed to complete payroll period');
      }
    } catch (error: any) {
      console.error('❌ Error completing payroll period:', error);
      const errorMessage = error.response?.data?.message || 'Failed to complete payroll period';
      console.error('❌ Error:', errorMessage);
    }
  };

  // Handle view department approval status
  const handleViewApprovalStatus = (periodId: string) => {
    setShowApprovalStatus(periodId);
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

  // Handle bulk download of paystubs by department
  const handleBulkDownloadPaystubs = async () => {
    if (!selectedPeriod) {
      alert('Please select a payroll period first');
      return;
    }

    setIsDownloadingPaystubs(true);

    try {
      // Get all payroll records for the selected period
      const recordsResponse = await api.payroll.getRecords({ period_id: selectedPeriod });
      const records = recordsResponse.data?.data || [];

      if (records.length === 0) {
        alert('No payroll records found for the selected period');
        setIsDownloadingPaystubs(false);
        return;
      }

      // Get period name from first record
      const periodName = records[0]?.period_name || 'Unknown';

      // Group records by department
      const recordsByDepartment: { [key: string]: PayrollRecord[] } = {};
      records.forEach((record: PayrollRecord) => {
        const deptName = record.department_name || 'Unassigned';
        if (!recordsByDepartment[deptName]) {
          recordsByDepartment[deptName] = [];
        }
        recordsByDepartment[deptName].push(record);
      });

      // Process each department
      for (const [departmentName, departmentRecords] of Object.entries(recordsByDepartment)) {
        const pdf = new jsPDF('p', 'mm', 'a4');
        let firstPage = true;

        for (const record of departmentRecords) {
          // Fetch benefits, deductions, and leave summary for this record
          const [benefitsRes, deductionsRes, leaveRes] = await Promise.all([
            api.payroll.getPayrollBenefits(record.id),
            api.payroll.getPayrollDeductions(record.id),
            api.payroll.getLeaveSummary(record.id)
          ]);

          const benefits = benefitsRes.data?.data || [];
          let deductions = deductionsRes.data?.data || [];
          // Fallback: if no per-record deductions but total_deductions > 0, fetch employee active deductions
          if ((!deductions || deductions.length === 0) && Number(record.total_deductions || 0) > 0 && record.user_id) {
            try {
              const fallback = await api.deductions.getEmployeeDeductions(record.user_id);
              deductions = fallback?.data?.data || fallback?.data || [];
            } catch (_) {
              // ignore
            }
          }
          const leaveSummary = leaveRes.data?.data || null;

          // Generate paystub HTML (standardized layout)
          const paystubHtml = generatePaystubHTML(record, benefits, deductions, periodName, leaveSummary);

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

        // Save PDF for this department
        const safeDeptName = departmentName.replace(/[^a-z0-9]/gi, '_');
        const safePeriodName = periodName.replace(/[^a-z0-9]/gi, '_');
        pdf.save(`paystubs_${safeDeptName}_${safePeriodName}.pdf`);
      }

      alert('Paystubs downloaded successfully! One PDF file per department.');
    } catch (error: any) {
      console.error('Error downloading paystubs:', error);
      alert('Failed to download paystubs. Please try again.');
    } finally {
      setIsDownloadingPaystubs(false);
    }
  };

  // Generate paystub HTML content (accepts periodName and optional leave summary)
  const generatePaystubHTML = (record: PayrollRecord, benefits: any[], deductions: any[], periodName?: string, leaveSummary?: any) => {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: Arial, sans-serif; padding: 24px 20px; max-width: 800px; margin: 0 auto; color: #111827; }
            .header { text-align: center; margin-bottom: 12px; }
            .header h1 { font-size: 18px; margin-bottom: 4px; }
            .header h2 { font-size: 14px; margin-bottom: 2px; }
            .sub { color: #6b7280; font-size: 12px; }
            .card { border: 1px solid #e5e7eb; border-radius: 6px; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
            .row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 12px; }
            .label { color: #6b7280; }
            .val { font-weight: 600; }
            .section-title { font-size: 14px; font-weight: 700; margin-bottom: 6px; }
            .section { margin-top: 12px; }
            .p4 { padding: 12px; }
            .mt4 { margin-top: 12px; }
            .col { display: flex; flex-direction: column; gap: 6px; }
            .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
            .right { text-align: right; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>TITO HR Management</h1>
            <h2>Paystub</h2>
            <div class="sub">${periodName || 'N/A'}</div>
          </div>

          <div class="card p4">
            <div class="grid">
              <div><div class="label">Employee</div><div class="val">${record.employee_name || 'N/A'}</div></div>
              <div><div class="label">Employee ID</div><div class="val">${record.employee_id_number || 'N/A'}</div></div>
              <div><div class="label">Department</div><div class="val">${record.department_name || 'N/A'}</div></div>
              <div><div class="label">Pay Date</div><div class="val">${new Date().toLocaleDateString()}</div></div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Salary Details</div>
            <div class="card p4">
              <div class="row"><span>Monthly Salary</span><span class="val">₱${Number(record.monthly_salary || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
              <div class="row"><span>Total Work Hours</span><span class="val">${Number(record.total_worked_hours || 0).toFixed(2)} hrs</span></div>
              <div class="row"><span>Overtime Hours</span><span class="val">${Number(record.total_overtime_hours || 0).toFixed(2)} hrs</span></div>
              <div class="row"><span>Gross Pay</span><span class="val">₱${Number(record.gross_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
            </div>
          </div>

          <div class="two-col section">
            <div>
              <div class="section-title">Benefits</div>
              <div class="card p4 col">
                ${benefits && benefits.length > 0 ? benefits.map((benefit: any) => {
                  const name = benefit.benefit_name || benefit.name || benefit.benefit_type_name || 'Benefit';
                  const amount = Number(benefit.benefit_amount || benefit.amount || 0);
                  return `<div class=\"row\"><span>${name}</span><span class=\"val\">+₱${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>`;
                }).join('') : `<div class=\"label\">No benefits</div>`}
                <div class="row" style="border-top:1px solid #e5e7eb; padding-top:8px;"><span>Total Benefits</span><span class="val">+₱${Number(record.total_benefits || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
              </div>
            </div>
            <div>
              <div class="section-title">Deductions</div>
              <div class="card p4 col">
                ${deductions && deductions.length > 0 ? deductions.map((deduction: any) => {
                  const name = deduction.deduction_name || deduction.name || deduction.deduction_type_name || 'Deduction';
                  const amount = Number(deduction.deduction_amount || deduction.amount || deduction.monthly_deduction || 0);
                  return `<div class=\"row\"><span>${name}</span><span class=\"val\">-₱${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>`;
                }).join('') : `<div class=\"label\">No deductions</div>`}
                <div class="row" style="border-top:1px solid #e5e7eb; padding-top:8px;"><span>Total Deductions</span><span class="val">-₱${Number(record.total_deductions || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
              </div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Summary</div>
            <div class="card p4">
              <div class="row"><span>Gross Pay</span><span class="val">₱${Number(record.gross_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
              <div class="row"><span>Benefits</span><span class="val">+₱${Number(record.total_benefits || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
              <div class="row"><span>Deductions</span><span class="val">-₱${Number(record.total_deductions || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
              <div class="row"><span>Net Pay</span><span class="val">₱${Number(record.net_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
              ${leaveSummary ? `
                <div style=\"border-top:1px solid #e5e7eb; margin-top:8px; padding-top:8px;\">
                  <div class=\"row\"><span class=\"label\">Total Leave Days (this period)</span><span class=\"val\">${leaveSummary.total_leave_days || 0}</span></div>
                  ${Array.isArray(leaveSummary.breakdown) && leaveSummary.breakdown.length > 0 ? `
                    <div class=\"col\">${leaveSummary.breakdown.map((it: any) => `<div class=\"row\"><span class=\"label\">${it.leave_type_name}</span><span class=\"val\">${it.days} day${it.days === 1 ? '' : 's'}</span></div>`).join('')}</div>
                  ` : ''}
                </div>` : ''}
            </div>
          </div>

          <div class="sub" style="text-align:center; margin-top: 14px;">Generated on: ${new Date().toLocaleString()}</div>
        </body>
      </html>
    `;
  };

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
                      {(period.status === 'processing' || period.status === 'hr_review') && (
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
                      {period.status === 'processing' && (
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
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewApprovalStatus(period.id)}
                            className="flex items-center gap-2"
                          >
                            <Users className="h-4 w-4" />
                            View Approval Status
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleApprovePeriod(period.id)}
                            className="flex items-center gap-2"
                          >
                            <CheckCircle className="h-4 w-4" />
                            Approve Period
                          </Button>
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
              Pending HR Review ({payrollPeriods?.data?.data?.filter((p: PayrollPeriod) => p.status === 'hr_review').length || 0})
            </h4>
            
            {payrollPeriods?.data?.data?.filter((p: PayrollPeriod) => p.status === 'hr_review').length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-4" />
                <p className="text-textSecondary">No payroll periods pending HR review</p>
              </div>
            ) : (
              <div className="space-y-4">
                {payrollPeriods?.data?.data?.filter((p: PayrollPeriod) => p.status === 'hr_review').map((period: PayrollPeriod) => (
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
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                      <div>
                        <div className="text-2xl font-bold text-textPrimary">
                          {departmentApprovalStatus.data.totalDepartments}
                        </div>
                        <div className="text-sm text-textSecondary">Total Departments</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-green-600">
                          {departmentApprovalStatus.data.approvedDepartments}
                        </div>
                        <div className="text-sm text-textSecondary">Approved</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-yellow-600">
                          {departmentApprovalStatus.data.pendingDepartments}
                        </div>
                        <div className="text-sm text-textSecondary">Pending</div>
                      </div>
                      <div>
                        <div className={`text-2xl font-bold ${departmentApprovalStatus.data.allApproved ? 'text-green-600' : 'text-red-600'}`}>
                          {departmentApprovalStatus.data.allApproved ? '✓' : '✗'}
                        </div>
                        <div className="text-sm text-textSecondary">Ready to Approve</div>
                      </div>
                    </div>
                  </div>

                  {/* Department Details */}
                  <div className="space-y-3">
                    <h3 className="text-lg font-semibold text-textPrimary">Department Details</h3>
                    {departmentApprovalStatus.data.departments.map((dept: any, index: number) => (
                      <div
                        key={index}
                        className={`p-4 rounded-lg border ${
                          dept.is_approved 
                            ? 'bg-green-50 border-green-200' 
                            : 'bg-yellow-50 border-yellow-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-semibold text-textPrimary">{dept.department_name}</h4>
                            <p className="text-sm text-textSecondary">
                              {dept.approved_employees} of {dept.total_employees} employees approved
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${
                                dept.is_approved
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-yellow-100 text-yellow-800'
                              }`}
                            >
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
    </div>
  );
};
