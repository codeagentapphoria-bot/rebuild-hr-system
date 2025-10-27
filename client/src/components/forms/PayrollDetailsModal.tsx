import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, Users, Building, Clock, DollarSign, TrendingUp, TrendingDown, Download } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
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
  const [isDownloadingPDF, setIsDownloadingPDF] = useState(false);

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

  // Generate paystub HTML content
  const generatePaystubHTML = (record: any, benefits: any[], deductions: any[]) => {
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
            <p>${record.period_name || 'N/A'}</p>
          </div>

          <div class="employee-info">
            <h3>Employee Information</h3>
            <div class="info-row">
              <span>Name:</span>
              <span>${record.employee_name || 'N/A'}</span>
            </div>
            <div class="info-row">
              <span>Employee ID:</span>
              <span>${record.employee_id_number || 'N/A'}</span>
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

  // Handle PDF download - generate paystubs by department
  const handleDownloadPDF = async () => {
    if (!records || records.length === 0) {
      alert('No payroll records to download');
      return;
    }

    setIsDownloadingPDF(true);

    try {
      // Process each department
      for (const [departmentName, deptRecords] of Object.entries(recordsByDepartment) as [string, Array<PayrollRecord & { employee?: Employee }>][]) {
        const pdf = new jsPDF('p', 'mm', 'a4');
        let firstPage = true;

        for (const record of deptRecords) {
          // Fetch benefits and deductions for this record
          const [benefitsRes, deductionsRes] = await Promise.all([
            api.payroll.getPayrollBenefits(record.id),
            api.payroll.getPayrollDeductions(record.id)
          ]);

          const benefits = benefitsRes.data?.data || [];
          const deductions = deductionsRes.data?.data || [];

          // Generate paystub HTML
          const paystubHtml = generatePaystubHTML(record, benefits, deductions);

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
        const safePeriodName = period.period_name.replace(/[^a-z0-9]/gi, '_');
        pdf.save(`paystubs_${safeDeptName}_${safePeriodName}.pdf`);
      }

      alert('Paystubs downloaded successfully! One PDF file per department.');
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Please try again.');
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
    </div>
  );
};
