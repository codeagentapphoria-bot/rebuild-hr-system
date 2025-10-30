import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, Users, Building, Clock, DollarSign, TrendingUp, TrendingDown, Download } from 'lucide-react';
import { Button } from '../ui/Button';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { api } from '../../services/api';
import type { PayrollPeriod, PayrollRecord, Employee } from '../../types';
import { FeedbackModal } from '../ui/FeedbackModal';

interface PayrollDetailsModalProps {
  period: PayrollPeriod;
  onClose: () => void;
  onReprocess?: (periodId: string) => void;
  filterToHrReviewDepartments?: boolean;
}

export const PayrollDetailsModal: React.FC<PayrollDetailsModalProps> = ({
  period,
  onClose,
  onReprocess,
  filterToHrReviewDepartments = false
}) => {
  const [isDownloadingPDF, setIsDownloadingPDF] = useState(false);
  const [downloadModal, setDownloadModal] = useState<{ open: boolean; status: 'loading' | 'success' | 'error'; title?: string; message?: string }>({ open: false, status: 'loading' });

  // Fetch payroll records for this specific period
  const { data: payrollRecords, isLoading: recordsLoading } = useQuery({
    queryKey: ['payroll-records', period.id],
    queryFn: () => api.payroll.getRecords({ period_id: period.id }),
  });

  // Fetch employees
  const { data: employees } = useQuery({
    queryKey: ['employees'],
    queryFn: () => api.employees.getAll(),
  });

  // Fetch departments
  // Departments list no longer needed here; derive departments from records/notes

  // If department heads requested HR review for specific departments, limit to those
  const rawRecords = payrollRecords?.data?.data || [];
  let records = rawRecords;
  if (filterToHrReviewDepartments) {
    const hrReviewDepartments = new Set<string>();
    if (period?.notes) {
      const lines = String(period.notes).split(/\r?\n/);
      for (const line of lines) {
        const match = line.match(/\[(.*?)\]/);
        if (match && match[1]) hrReviewDepartments.add(match[1].trim());
      }
    }
    if (hrReviewDepartments.size > 0) {
      records = rawRecords.filter((r: PayrollRecord) => hrReviewDepartments.has(r.department_name || ''));
    }
  }
  const employeesList = employees?.data?.data || [];
  // Group records by department (use department_name from payroll record)
  const recordsByDepartment = records.reduce((acc: Record<string, Array<PayrollRecord & { employee?: Employee }>>, record: PayrollRecord) => {
    const employee = employeesList.find((emp: Employee) => emp.id === record.user_id);
    const deptName = record.department_name || 'No Department';
    
    if (!acc[deptName]) {
      acc[deptName] = [];
    }
    acc[deptName].push({ ...record, employee });
    
    return acc;
  }, {} as Record<string, Array<PayrollRecord & { employee?: Employee }>>);

  // Calculate totals
  const totalGrossPay = records.reduce((sum: number, record: PayrollRecord) => sum + (Number(record.gross_pay) || 0), 0);
  const totalNetPay = records.reduce((sum: number, record: PayrollRecord) => sum + (Number(record.net_pay) || 0), 0);
  const totalBenefits = records.reduce((sum: number, record: PayrollRecord) => sum + (Number(record.total_benefits) || 0), 0);
  const totalDeductions = records.reduce((sum: number, record: PayrollRecord) => sum + (Number(record.total_deductions) || 0), 0);
  const totalHours = records.reduce((sum: number, record: PayrollRecord) => sum + (Number(record.total_worked_hours) || 0), 0);

  const formatCurrency = (amount: number | null | undefined) => {
    if (amount === null || amount === undefined || isNaN(amount)) {
      return '₱0.00';
    }
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(Number(amount));
  };

  const formatHours = (hours: number | null | undefined) => {
    if (hours === null || hours === undefined || isNaN(hours)) {
      return '0.0 hrs';
    }
    return `${Number(hours).toFixed(1)} hrs`;
  };

  // (template provided by shared utility)

  // Handle PDF download - use server-combined PDF for the entire period to match Employee format
  const handleDownloadPDF = async () => {
    if (!records || records.length === 0) {
      setDownloadModal({ open: true, status: 'error', title: 'No records found', message: 'There are no payroll records available for this period.' });
      return;
    }

    setIsDownloadingPDF(true);
    setDownloadModal({ open: true, status: 'loading', title: 'Generating paystubs', message: 'Please wait while we prepare the PDF.' });

    try {
      const response = await api.payroll.downloadPeriodPDF(period.id);
      const blob = response.data;
      if (!(blob instanceof Blob)) throw new Error('Invalid file response');
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const safePeriodName = period.period_name.replace(/[^a-z0-9]/gi, '_');
      link.setAttribute('download', `paystubs_${safePeriodName}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setDownloadModal({ open: true, status: 'success', title: 'Download started', message: 'Your paystubs are downloading now.' });
    } catch (error) {
      setDownloadModal({ open: true, status: 'error', title: 'Failed to download', message: 'We could not download the paystubs. Please try again.' });
    } finally {
      setIsDownloadingPDF(false);
    }
  };

  if (recordsLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8">
          <LoadingSpinner />
          <p className="mt-4 text-center text-textSecondary">Loading payroll details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-textPrimary">
              Payroll Details - {period.period_name}
            </h2>
            <p className="text-sm text-textSecondary">
              {new Date(period.start_date).toLocaleDateString()} - {new Date(period.end_date).toLocaleDateString()}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadPDF}
              disabled={isDownloadingPDF}
              className="flex items-center gap-2"
            >
              {isDownloadingPDF ? (
                <>
                  <LoadingSpinner size="sm" />
                  Generating...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  Download PDF
                </>
              )}
            </Button>
            {onReprocess && (period.status === 'processing' || period.status === 'hr_review' || period.status === 'department_review') && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onReprocess(period.id)}
                className="flex items-center gap-2"
              >
                <TrendingUp className="h-4 w-4" />
                Reprocess
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="flex items-center gap-2"
            >
              <X className="h-4 w-4" />
              Close
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-textSecondary" />
                <span className="text-sm font-medium text-textSecondary">Total Employees</span>
              </div>
              <p className="text-2xl font-bold text-textPrimary">{records.length}</p>
            </div>
            
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-textSecondary" />
                <span className="text-sm font-medium text-textSecondary">Total Hours</span>
              </div>
              <p className="text-2xl font-bold text-textPrimary">{formatHours(totalHours)}</p>
            </div>
            
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-textSecondary" />
                <span className="text-sm font-medium text-textSecondary">Gross Pay</span>
              </div>
              <p className="text-2xl font-bold text-textPrimary">{formatCurrency(totalGrossPay)}</p>
            </div>
            
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-textSecondary" />
                <span className="text-sm font-medium text-textSecondary">Benefits</span>
              </div>
              <p className="text-2xl font-bold text-textPrimary">{formatCurrency(totalBenefits)}</p>
            </div>
            
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <TrendingDown className="h-5 w-5 text-textSecondary" />
                <span className="text-sm font-medium text-textSecondary">Deductions</span>
              </div>
              <p className="text-2xl font-bold text-textPrimary">{formatCurrency(totalDeductions)}</p>
            </div>
          </div>
          
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-lg font-semibold text-textPrimary">Net Pay Total</span>
              <span className="text-2xl font-bold text-primary">{formatCurrency(totalNetPay)}</span>
            </div>
          </div>
        </div>

        {/* Department-wise Records */}
        <div className="px-6 py-4 overflow-y-auto max-h-96">
          {(Object.entries(recordsByDepartment) as Array<[string, Array<PayrollRecord & { employee?: Employee }>]>).map(([departmentName, deptRecords]) => (
            <div key={departmentName} className="mb-6">
              <div className="flex items-center gap-2 mb-4">
                <Building className="h-5 w-5 text-textSecondary" />
                <h3 className="text-lg font-semibold text-textPrimary">{departmentName}</h3>
                <span className="text-sm text-textSecondary">({deptRecords.length} employees)</span>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 px-3 text-sm font-medium text-textSecondary">Employee</th>
                      <th className="text-left py-2 px-3 text-sm font-medium text-textSecondary">ID</th>
                      <th className="text-right py-2 px-3 text-sm font-medium text-textSecondary">Hours</th>
                      <th className="text-right py-2 px-3 text-sm font-medium text-textSecondary">Gross Pay</th>
                      <th className="text-right py-2 px-3 text-sm font-medium text-textSecondary">Benefits</th>
                      <th className="text-right py-2 px-3 text-sm font-medium text-textSecondary">Deductions</th>
                      <th className="text-right py-2 px-3 text-sm font-medium text-textSecondary">Net Pay</th>
                      <th className="text-center py-2 px-3 text-sm font-medium text-textSecondary">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deptRecords.map((record: PayrollRecord & { employee?: Employee }) => (
                      <tr key={record.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-3">
                          <div>
                            <p className="font-medium text-textPrimary">{record.employee_name}</p>
                            <p className="text-sm text-textSecondary">{record.employee?.position || 'Employee'}</p>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-sm text-textSecondary">
                          {record.employee_id_number}
                        </td>
                        <td className="py-3 px-3 text-right text-sm text-textPrimary">
                          {formatHours(record.total_worked_hours)}
                        </td>
                        <td className="py-3 px-3 text-right text-sm text-textPrimary">
                          {formatCurrency(record.gross_pay)}
                        </td>
                        <td className="py-3 px-3 text-right text-sm text-green-600">
                          {formatCurrency(record.total_benefits)}
                        </td>
                        <td className="py-3 px-3 text-right text-sm text-red-600">
                          {formatCurrency(record.total_deductions)}
                        </td>
                        <td className="py-3 px-3 text-right text-sm font-semibold text-textPrimary">
                          {formatCurrency(record.net_pay)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            record.status === 'pending' ? 'bg-gray-100 text-gray-800' :
                            record.status === 'approved_by_department' ? 'bg-gray-100 text-gray-800' :
                            record.status === 'approved_by_hr' ? 'bg-gray-100 text-gray-800' :
                            record.status === 'distributed' ? 'bg-gray-100 text-gray-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {record.status?.replace('_', ' ').toUpperCase() || 'PENDING'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </div>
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
