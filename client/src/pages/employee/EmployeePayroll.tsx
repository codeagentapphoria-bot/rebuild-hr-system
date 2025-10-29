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
import { generatePaystubHTML } from '../../utils/paystub-template';
import { FeedbackModal } from '../../components/ui/FeedbackModal';

interface PayrollRecord {
  id: string;
  period_name: string;
  gross_pay: number;
  net_pay: number;
  total_benefits: number;
  total_deductions: number;
  status: 'pending' | 'approved_by_department' | 'approved_by_hr' | 'distributed';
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
  const [downloadModal, setDownloadModal] = useState<{ open: boolean; status: 'loading' | 'success' | 'error'; title?: string; message?: string }>({ open: false, status: 'loading' });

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

  // Debug logging removed for production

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
      setDownloadModal({ open: true, status: 'loading', title: 'Generating paystub', message: 'Please wait while we prepare the PDF.' });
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
        setDownloadModal({ open: true, status: 'success', title: 'Download started', message: 'Your paystub is downloading now.' });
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
            await downloadPDFForRecord(baseRecord, { benefits: [], deductions: [], leaveSummary: null });
            setDownloadModal({ open: true, status: 'success', title: 'Download started', message: 'Your paystub is downloading now.' });
          }
        }
      }
    } catch (error) {
      setDownloadModal({ open: true, status: 'error', title: 'Failed to download', message: 'We could not download the paystub. Please try again.' });
    } finally {
      setIsDownloading(false);
    }
  };

  const downloadPDFForRecord = async (record: any, details?: { benefits?: any[]; deductions?: any[]; leaveSummary?: any }) => {
    const benefits = details?.benefits || record?.benefits || [];
    const deductions = details?.deductions || record?.deductions || [];
    const leaveSummary = details?.leaveSummary || null;

    const htmlContent = generatePaystubHTML(record, benefits, deductions, { leaveSummary });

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
      case 'approved_by_department':
        return 'bg-blue-100 text-blue-800';
      case 'approved_by_hr':
        return 'bg-green-100 text-green-800';
      case 'distributed':
        return 'bg-purple-100 text-purple-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => status.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());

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
              <option value="approved_by_department">Approved by Department</option>
              <option value="approved_by_hr">Approved by HR</option>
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
                          {getStatusLabel(record.status)}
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
