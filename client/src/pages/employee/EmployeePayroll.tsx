import React, { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileText, Calendar, DollarSign, Search, Filter } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { api } from '../../services/api';
import { useAuthStore } from '../../store/auth';
import { useLocation } from 'react-router-dom';

interface PayrollRecord {
  id: string;
  period_name: string;
  gross_pay: number;
  net_pay: number;
  total_benefits: number;
  total_deductions: number;
  status: 'pending' | 'approved' | 'distributed';
  created_at: string;
  distributed_at?: string;
}

export const EmployeePayroll: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isDownloading, setIsDownloading] = useState(false);
  const { user } = useAuthStore();
  const location = useLocation();
  const autoDownloadTriggeredRef = useRef(false);

  // Fetch payroll records
  const { data: payrollRecords, isLoading, error } = useQuery({
    queryKey: ['employee-payroll'],
    queryFn: () => api.employee.getPayrollRecords(),
  });

  // Fetch payroll summary
  const { data: payrollSummary } = useQuery({
    queryKey: ['employee-payroll-summary'],
    queryFn: () => api.employee.getPayrollSummary(),
  });

  // Debug logging
  console.log('Payroll records response:', payrollRecords);
  console.log('Payroll records data:', payrollRecords?.data);
  console.log('Payroll summary response:', payrollSummary);

  // Auto-download flow when navigated with ?period_id=...&download=1
  useEffect(() => {
    try {
      const params = new URLSearchParams(location.search);
      const shouldDownload = params.get('download') === '1';
      const periodId = params.get('period_id');
      if (!shouldDownload || !periodId) return;
      if (autoDownloadTriggeredRef.current) return;

      const list = Array.isArray(payrollRecords?.data?.data) ? payrollRecords.data.data : [];
      if (!list || list.length === 0) return; // wait until records load

      const target = list.find((r: any) => r.payroll_period_id === periodId);
      if (target && target.id) {
        autoDownloadTriggeredRef.current = true;
        handleDownloadPaystub(target.id);
      }
    } catch (_) {
      // ignore
    }
  }, [location.search, payrollRecords]);

  const handleDownloadPaystub = async (recordId: string) => {
    try {
      setIsDownloading(true);
      const response = await api.employee.downloadPaystub(recordId);
      
      // Check if the response is a blob (PDF) or JSON
      if (response.data instanceof Blob) {
        // Create blob URL and trigger download
        const url = window.URL.createObjectURL(response.data);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `paystub-${recordId}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      } else {
        // Backend returns JSON, generate PDF client-side
        const baseRecord = response.data?.data || response.data;
        if (baseRecord) {
          try {
            const [benefitsRes, deductionsRes, leaveRes] = await Promise.all([
              api.payroll.getRecordBenefits(baseRecord.id).catch(() => ({ data: { data: [] } })),
              api.payroll.getRecordDeductions(baseRecord.id).catch(() => ({ data: { data: [] } })),
              api.payroll.getLeaveSummary ? api.payroll.getLeaveSummary(baseRecord.id).catch(() => ({ data: { data: null } })) : Promise.resolve({ data: { data: null } })
            ]);

            const benefits = benefitsRes?.data?.data || benefitsRes?.data || [];
            let deductions = deductionsRes?.data?.data || deductionsRes?.data || [];
            const leaveSummary = leaveRes?.data?.data || leaveRes?.data || null;

            // Fallback: if no per-record deductions but total_deductions > 0, fetch employee active deductions
            if ((!deductions || deductions.length === 0) && Number(baseRecord.total_deductions || 0) > 0) {
              try {
                const userId = baseRecord.user_id || user?.id;
                if (userId) {
                  // Prefer per-user endpoint that returns deduction_type_name and monthly_deduction
                  const fallback = await api.deductions.getEmployeeDeductions(userId);
                  deductions = fallback?.data?.data || fallback?.data || [];
                }
              } catch (_) {
                // ignore
              }
            }

            await downloadPDFForRecord(baseRecord, { benefits, deductions, leaveSummary });
          } catch (error) {
            console.error('Error fetching breakdown:', error);
            await downloadPDFForRecord(baseRecord, { benefits: [], deductions: [], leaveSummary: null });
          }
        }
      }
    } catch (error) {
      console.error('Failed to download paystub:', error);
    } finally {
      setIsDownloading(false);
    }
  };

  const downloadPDFForRecord = async (record: any, details?: { benefits?: any[]; deductions?: any[]; leaveSummary?: any }) => {
    const benefits = details?.benefits || record?.benefits || [];
    const deductions = details?.deductions || record?.deductions || [];
    const leaveSummary = details?.leaveSummary || null;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Paystub - ${record.period_name || 'N/A'}</title>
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
            <div class="sub">${record.period_name || 'N/A'}</div>
          </div>

          <div class="card p4">
            <div class="grid">
              <div>
                <div class="label">Employee</div>
                <div class="val">${record.employee_name || 'N/A'}</div>
              </div>
              <div>
                <div class="label">Employee ID</div>
                <div class="val">${record.employee_id_number || 'N/A'}</div>
              </div>
              <div>
                <div class="label">Department</div>
                <div class="val">${record.department_name || 'N/A'}</div>
              </div>
              <div>
                <div class="label">Pay Date</div>
                <div class="val">${new Date().toLocaleDateString()}</div>
              </div>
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
                  return `<div class="row"><span>${name}</span><span class="val">+₱${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>`;
                }).join('') : `<div class="label">No benefits</div>`}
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
                  <div class=\"col\">
                    ${leaveSummary.breakdown.map((it: any) => `<div class=\"row\"><span class=\"label\">${it.leave_type_name}</span><span class=\"val\">${it.days} day${it.days === 1 ? '' : 's'}</span></div>`).join('')}
                  </div>
                ` : ''}
              </div>` : ''}
            </div>
          </div>

          <div class="sub" style="text-align:center; margin-top: 14px;">Generated on: ${new Date().toLocaleString()}</div>
        </body>
      </html>
    `;

    // Create a temporary div to render the HTML
    const tempDiv = document.createElement('div');
    tempDiv.style.position = 'absolute';
    tempDiv.style.left = '-9999px';
    tempDiv.style.width = '800px';
    tempDiv.style.padding = '20px';
    tempDiv.style.backgroundColor = '#fff';
    tempDiv.innerHTML = htmlContent;
    document.body.appendChild(tempDiv);

    const margin = 10; // 10mm margin on all sides
    try {
      const canvas = await html2canvas(tempDiv, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210 - (margin * 2); // A4 width minus margins
      const pageHeight = 295; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = margin;

      // Add first page
      pdf.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight);
      heightLeft -= (pageHeight - margin);

      // Add additional pages if needed
      while (heightLeft > 0) {
        position = margin - (pageHeight - margin - imgHeight + heightLeft);
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight);
        heightLeft -= (pageHeight - margin);
      }

      // Save PDF
      pdf.save(`paystub-${record.period_name || 'paystub'}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      // Cleanup
      document.body.removeChild(tempDiv);
    }
  };

  // Filter records with proper data access
  const filteredRecords = Array.isArray(payrollRecords?.data?.data) 
    ? payrollRecords.data.data.filter((record: PayrollRecord) => {
        const matchesSearch = record.period_name?.toLowerCase().includes(searchTerm.toLowerCase()) || false;
        const matchesStatus = statusFilter === 'all' || record.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
    : [];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'distributed':
        return 'bg-blue-100 text-blue-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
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
      <Alert variant="error" title="Error Loading Payroll Records">
        Failed to load your payroll records. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-textPrimary">My Payroll</h1>
        <p className="text-textSecondary">View and download your payroll records and paystubs</p>
      </div>

      {/* Payroll Summary */}
      {payrollSummary?.data && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-textSecondary">Current Period</p>
                <p className="text-2xl font-bold text-textPrimary">
                  {payrollSummary.data.data?.current_period || 'N/A'}
                </p>
              </div>
              <div className="p-3 bg-blue-100 rounded-full">
                <Calendar className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-textSecondary">Gross Pay</p>
                <p className="text-2xl font-bold text-textPrimary">
                  ₱{payrollSummary.data.data?.current_gross_pay?.toLocaleString() || '0'}
                </p>
              </div>
              <div className="p-3 bg-green-100 rounded-full">
                <DollarSign className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-textSecondary">Net Pay</p>
                <p className="text-2xl font-bold text-textPrimary">
                  ₱{payrollSummary.data.data?.current_net_pay?.toLocaleString() || '0'}
                </p>
              </div>
              <div className="p-3 bg-purple-100 rounded-full">
                <DollarSign className="h-6 w-6 text-purple-600" />
              </div>
            </div>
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
                placeholder="Search payroll periods..."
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
              <option value="distributed">Distributed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Payroll Records */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-textPrimary">Payroll History</h3>
          <p className="text-textSecondary">Your complete payroll records</p>
        </div>
        
        {!filteredRecords || filteredRecords.length === 0 ? (
          <div className="p-8 text-center">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-textSecondary">No payroll records found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredRecords?.map((record: PayrollRecord) => (
              <div key={record.id} className="p-6 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-4 mb-3">
                      <div>
                        <h4 className="font-medium text-textPrimary">{record.period_name}</h4>
                        <p className="text-sm text-textSecondary">
                          Created: {new Date(record.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(record.status)}`}>
                          {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                        </span>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-textSecondary">Gross Pay</p>
                        <p className="font-medium text-textPrimary">₱{record.gross_pay?.toLocaleString() || '0'}</p>
                      </div>
                      <div>
                        <p className="text-textSecondary">Benefits</p>
                        <p className="font-medium text-green-600">+₱{record.total_benefits?.toLocaleString() || '0'}</p>
                      </div>
                      <div>
                        <p className="text-textSecondary">Deductions</p>
                        <p className="font-medium text-red-600">-₱{record.total_deductions?.toLocaleString() || '0'}</p>
                      </div>
                      <div>
                        <p className="text-textSecondary">Net Pay</p>
                        <p className="font-medium text-textPrimary font-bold">₱{record.net_pay?.toLocaleString() || '0'}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 ml-4">
                    <Button
                      variant="outline"
                      onClick={() => handleDownloadPaystub(record.id)}
                      disabled={isDownloading}
                      className="flex items-center gap-2"
                    >
                      {isDownloading ? (
                        <LoadingSpinner size="sm" />
                      ) : (
                        <Download className="h-4 w-4" />
                      )}
                      {isDownloading ? 'Generating…' : 'Download PDF'}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payroll Information */}
      <div className="bg-blue-50 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-blue-900 mb-4">Payroll Information</h3>
        <ul className="space-y-2 text-sm text-blue-800">
          <li>• Payroll is processed monthly and distributed by the 15th of each month</li>
          <li>• You can download your paystub once the payroll is approved</li>
          <li>• All payroll records are kept for 7 years for your reference</li>
          <li>• Contact HR if you have questions about your payroll</li>
          <li>• Benefits and deductions are calculated based on your current assignments</li>
        </ul>
      </div>

      {/* Paystub dialog removed; direct download handled via record action */}
    </div>
  );
};
