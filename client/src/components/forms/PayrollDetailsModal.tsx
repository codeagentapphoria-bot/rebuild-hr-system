import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, Users, Building, Clock, DollarSign, TrendingUp, TrendingDown, Download } from 'lucide-react';
import { Button } from '../ui/Button';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { api } from '../../services/api';
import type { PayrollPeriod, PayrollRecord, Employee, Department } from '../../types';

interface PayrollDetailsModalProps {
  period: PayrollPeriod;
  onClose: () => void;
  onReprocess?: (periodId: string) => void;
}

export const PayrollDetailsModal: React.FC<PayrollDetailsModalProps> = ({
  period,
  onClose,
  onReprocess
}) => {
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
  const { data: departments } = useQuery({
    queryKey: ['departments'],
    queryFn: () => api.departments.getAll(),
  });

  const records = payrollRecords?.data?.data || [];
  const employeesList = employees?.data?.data || [];
  const departmentsList = departments?.data?.data || [];
  // Group records by department (use department_name from payroll record)
  const recordsByDepartment = records.reduce((acc, record) => {
    const employee = employeesList.find(emp => emp.id === record.user_id);
    const deptName = record.department_name || 'No Department';
    
    if (!acc[deptName]) {
      acc[deptName] = [];
    }
    acc[deptName].push({ ...record, employee });
    
    return acc;
  }, {} as Record<string, Array<PayrollRecord & { employee?: Employee }>>);

  // Calculate totals
  const totalGrossPay = records.reduce((sum, record) => sum + (Number(record.gross_pay) || 0), 0);
  const totalNetPay = records.reduce((sum, record) => sum + (Number(record.net_pay) || 0), 0);
  const totalBenefits = records.reduce((sum, record) => sum + (Number(record.total_benefits) || 0), 0);
  const totalDeductions = records.reduce((sum, record) => sum + (Number(record.total_deductions) || 0), 0);
  const totalHours = records.reduce((sum, record) => sum + (Number(record.total_worked_hours) || 0), 0);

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

  // Handle PDF download
  const handleDownloadPDF = async () => {
    try {
      const response = await api.payroll.downloadPeriodPDF(period.id);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `payroll-${period.period_name}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading PDF:', error);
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
              className="flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              Download PDF
            </Button>
            {onReprocess && (period.status === 'processing' || period.status === 'hr_review') && (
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
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-600" />
                <span className="text-sm font-medium text-blue-800">Total Employees</span>
              </div>
              <p className="text-2xl font-bold text-blue-900">{records.length}</p>
            </div>
            
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-green-600" />
                <span className="text-sm font-medium text-green-800">Total Hours</span>
              </div>
              <p className="text-2xl font-bold text-green-900">{formatHours(totalHours)}</p>
            </div>
            
            <div className="bg-purple-50 p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-purple-600" />
                <span className="text-sm font-medium text-purple-800">Gross Pay</span>
              </div>
              <p className="text-2xl font-bold text-purple-900">{formatCurrency(totalGrossPay)}</p>
            </div>
            
            <div className="bg-orange-50 p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-orange-600" />
                <span className="text-sm font-medium text-orange-800">Benefits</span>
              </div>
              <p className="text-2xl font-bold text-orange-900">{formatCurrency(totalBenefits)}</p>
            </div>
            
            <div className="bg-red-50 p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <TrendingDown className="h-5 w-5 text-red-600" />
                <span className="text-sm font-medium text-red-800">Deductions</span>
              </div>
              <p className="text-2xl font-bold text-red-900">{formatCurrency(totalDeductions)}</p>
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
          {Object.entries(recordsByDepartment).map(([departmentName, deptRecords]) => (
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
                    {deptRecords.map((record) => (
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
                            record.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                            record.status === 'approved_by_department' ? 'bg-blue-100 text-blue-800' :
                            record.status === 'approved_by_hr' ? 'bg-green-100 text-green-800' :
                            record.status === 'distributed' ? 'bg-purple-100 text-purple-800' :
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
    </div>
  );
};
