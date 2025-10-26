import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileText, Calendar, DollarSign, Search, Filter, AlertCircle, Printer } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Dialog } from '../../components/ui/Dialog';
import { api } from '../../services/api';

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
  const [showPaystubDialog, setShowPaystubDialog] = useState(false);
  const [paystubData, setPaystubData] = useState<any>(null);
  const [isDownloading, setIsDownloading] = useState(false);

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
        const record = response.data?.data || response.data;
        if (record) {
          // Fetch detailed breakdown
          try {
            const [benefitsRes, deductionsRes] = await Promise.all([
              api.payroll.getRecordBenefits(record.id).catch(() => ({ data: { data: [] } })),
              api.payroll.getRecordDeductions(record.id).catch(() => ({ data: { data: [] } })),
            ]);

            console.log('Benefits response:', benefitsRes);
            console.log('Deductions response:', deductionsRes);

            const benefits = benefitsRes?.data?.data || benefitsRes?.data || [];
            const deductions = deductionsRes?.data?.data || deductionsRes?.data || [];

            console.log('Benefits array:', benefits);
            console.log('Deductions array:', deductions);
            console.log('Benefits length:', benefits.length);
            console.log('Deductions length:', deductions.length);

            // Attach benefits and deductions to the record
            const fullRecord = {
              ...record,
              benefits: benefits,
              deductions: deductions,
            };

            console.log('Full record:', fullRecord);
            setPaystubData(fullRecord);
            setShowPaystubDialog(true);
          } catch (error) {
            console.error('Error fetching breakdown:', error);
            setPaystubData(record);
            setShowPaystubDialog(true);
          }
        }
      }
    } catch (error) {
      console.error('Failed to download paystub:', error);
      setPaystubData({ error: 'Failed to load paystub data. Please try again later.' });
      setShowPaystubDialog(true);
    } finally {
      setIsDownloading(false);
    }
  };

  const generatePDF = () => {
    if (!paystubData || paystubData.error) return;

    // Create a new window for PDF generation
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Paystub - ${paystubData.period_name || 'N/A'}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              font-family: Arial, sans-serif; 
              padding: 30px 20px;
              max-width: 800px;
              margin: 0 auto; 
              color: #000;
            }
            .header { 
              text-align: center; 
              margin-bottom: 20px;
              padding-bottom: 20px;
              border-bottom: 3px solid #000;
            }
            .header h1 { 
              color: #000; 
              font-size: 18px;
              margin-bottom: 5px;
            }
            .header h2 { 
              color: #000; 
              font-size: 18px;
              margin-bottom: 10px;
            }
            .header p { 
              color: #000; 
              font-size: 12px;
            }
            .employee-info {
              background: #f9fafb;
              padding: 10px;
              border-radius: 5px;
              margin-bottom: 20px;
              border-left: 4px solid #000;
            }
            .employee-info h3 {
              font-size: 14px;
              color: #000;
              margin-bottom: 10px;
            }
            .employee-info .info-row {
              display: flex;
              gap: 30px;
              margin-bottom: 5px;
            }
            .employee-info .info-row span:first-child {
              font-weight: 600;
              min-width: 120px;
            }
            .section {
              margin-bottom: 20px;
            }
            .section h3 {
              background: #000;
              color: white;
              padding: 6px 10px;
              font-size: 14px;
              margin-bottom: 10px;
              border-radius: 3px;
            }
            .section-content {
              padding: 10px;
              background: #f9fafb;
            }
            .section-content .info-row {
              display: flex;
              justify-content: space-between;
              padding: 5px 0;
              border-bottom: 1px solid #ccc;
            }
            .section-content .info-row:last-child {
              border-bottom: none;
            }
            .amount {
              font-weight: 600;
              text-align: right;
            }
            .benefits .amount {
              color: #000;
            }
            .deductions .amount {
              color: #000;
            }
            .net-pay-section {
              background: #fff;
              padding: 10px;
              border: 2px solid #000;
              text-align: center;
              margin: 20px 0;
            }
            .net-pay-section h3 {
              background: #000;
              color: white;
              padding: 10px;
              margin: -15px -15px 10px -15px;
            }
            .net-pay-amount {
              font-size: 24px;
              font-weight: bold;
              color: #000;
            }
            .footer {
              margin-top: 30px;
              padding-top: 10px;
              border-top: 1px solid #e5e7eb;
              text-align: center;
              color: #000;
              font-size: 9px;
            }
            @media print {
              body { padding: 10px; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>TITO HR MANAGEMENT SYSTEM</h1>
            <h2>PAYSTUB</h2>
            <p>${paystubData.period_name || 'N/A'}</p>
          </div>

          <div class="employee-info">
            <h3>Employee Information</h3>
            <div class="info-row">
              <span>Name:</span>
              <span>${paystubData.employee_name || 'N/A'}</span>
            </div>
            <div class="info-row">
              <span>Employee ID:</span>
              <span>${paystubData.employee_id_number || 'N/A'}</span>
            </div>
            <div class="info-row">
              <span>Department:</span>
              <span>${paystubData.department_name || 'N/A'}</span>
            </div>
          </div>

          <div class="section">
            <h3>Salary Details</h3>
            <div class="section-content">
              <div class="info-row">
                <span>Monthly Salary:</span>
                <span class="amount">₱${(paystubData.monthly_salary || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div class="info-row">
                <span>Total Work Hours:</span>
                <span class="amount">${Number(paystubData.total_worked_hours || 0).toFixed(2)} hours</span>
              </div>
              <div class="info-row">
                <span>Overtime Hours:</span>
                <span class="amount">${Number(paystubData.total_overtime_hours || 0).toFixed(2)} hours</span>
              </div>
              <div class="info-row">
                <span>Gross Pay:</span>
                <span class="amount">₱${(paystubData.gross_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          <div class="section">
            <h3>Benefits Breakdown</h3>
            <div class="section-content benefits">
              <div class="info-row">
                <span>Total Benefits:</span>
                <span class="amount">+₱${(paystubData.total_benefits || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          <div class="section">
            <h3>Deductions Breakdown</h3>
            <div class="section-content deductions">
              <div class="info-row">
                <span>Total Deductions:</span>
                <span class="amount">-₱${(paystubData.total_deductions || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          <div class="net-pay-section">
            <h3>Final Calculation</h3>
            <div class="net-pay-amount">₱${(paystubData.net_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <p style="margin-top: 10px; color: #000;">Net Pay</p>
          </div>

          <div class="footer">
            <p>Generated on: ${new Date().toLocaleString()}</p>
            <p>This is a computer-generated document. No signature is required.</p>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();

    // Wait for content to load before opening print dialog
    setTimeout(() => {
      printWindow.print();
    }, 250);
  };

  const downloadPDF = () => {
    if (!paystubData || paystubData.error) return;

    // Fetch detailed benefits and deductions
    fetchBenefitsAndDeductions().then((details) => {
      downloadPDFWithDetails(details);
    });
  };

  const fetchBenefitsAndDeductions = async () => {
    if (!paystubData?.id) return { benefits: [], deductions: [] };

    try {
      const [benefitsRes, deductionsRes] = await Promise.all([
        api.payroll.getRecordBenefits(paystubData.id).catch(() => null),
        api.payroll.getRecordDeductions(paystubData.id).catch(() => null),
      ]);

      console.log('Benefits response:', benefitsRes);
      console.log('Deductions response:', deductionsRes);

      const benefits = benefitsRes?.data?.data || benefitsRes?.data || [];
      const deductions = deductionsRes?.data?.data || deductionsRes?.data || [];

      console.log('Benefits:', benefits);
      console.log('Deductions:', deductions);

      return { benefits, deductions };
    } catch (error) {
      console.error('Error fetching benefits and deductions:', error);
      // Return empty arrays if API access is denied
      return { benefits: [], deductions: [] };
    }
  };

  const downloadPDFWithDetails = (details: any) => {
    // Use benefits and deductions from paystubData if available, otherwise from API
    const benefits = paystubData?.benefits || details?.benefits || [];
    const deductions = paystubData?.deductions || details?.deductions || [];

    // Create PDF content
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Paystub - ${paystubData.period_name || 'N/A'}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              font-family: Arial, sans-serif; 
              padding: 30px 20px;
              max-width: 800px;
              margin: 0 auto; 
              color: #000;
            }
            .header { 
              text-align: center; 
              margin-bottom: 20px;
              padding-bottom: 20px;
              border-bottom: 3px solid #000;
            }
            .header h1 { 
              color: #000; 
              font-size: 18px;
              margin-bottom: 5px;
            }
            .header h2 { 
              color: #000; 
              font-size: 18px;
              margin-bottom: 10px;
            }
            .header p { 
              color: #000; 
              font-size: 12px;
            }
            .employee-info {
              background: #f9fafb;
              padding: 10px;
              border-radius: 5px;
              margin-bottom: 20px;
              border-left: 4px solid #000;
            }
            .employee-info h3 {
              font-size: 14px;
              color: #000;
              margin-bottom: 10px;
            }
            .employee-info .info-row {
              display: flex;
              gap: 30px;
              margin-bottom: 5px;
            }
            .employee-info .info-row span:first-child {
              font-weight: 600;
              min-width: 120px;
            }
            .section {
              margin-bottom: 20px;
            }
            .section h3 {
              background: #000;
              color: white;
              padding: 6px 10px;
              font-size: 14px;
              margin-bottom: 10px;
              border-radius: 3px;
            }
            .section-content {
              padding: 10px;
              background: #f9fafb;
            }
            .section-content .info-row {
              display: flex;
              justify-content: space-between;
              padding: 5px 0;
              border-bottom: 1px solid #ccc;
            }
            .section-content .info-row:last-child {
              border-bottom: none;
            }
            .amount {
              font-weight: 600;
              text-align: right;
            }
            .benefits .amount {
              color: #000;
            }
            .deductions .amount {
              color: #000;
            }
            .net-pay-section {
              background: #fff;
              padding: 10px;
              border: 2px solid #000;
              text-align: center;
              margin: 20px 0;
            }
            .net-pay-section h3 {
              background: #000;
              color: white;
              padding: 10px;
              margin: -15px -15px 10px -15px;
            }
            .net-pay-amount {
              font-size: 24px;
              font-weight: bold;
              color: #000;
            }
            .footer {
              margin-top: 30px;
              padding-top: 10px;
              border-top: 1px solid #e5e7eb;
              text-align: center;
              color: #000;
              font-size: 9px;
            }
            @media print {
              body { padding: 10px; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>TITO HR MANAGEMENT SYSTEM</h1>
            <h2>PAYSTUB</h2>
            <p>${paystubData.period_name || 'N/A'}</p>
          </div>

          <div class="employee-info">
            <h3>Employee Information</h3>
            <div class="info-row">
              <span>Name:</span>
              <span>${paystubData.employee_name || 'N/A'}</span>
            </div>
            <div class="info-row">
              <span>Employee ID:</span>
              <span>${paystubData.employee_id_number || 'N/A'}</span>
            </div>
            <div class="info-row">
              <span>Department:</span>
              <span>${paystubData.department_name || 'N/A'}</span>
            </div>
          </div>

          <div class="section">
            <h3>Salary Details</h3>
            <div class="section-content">
              <div class="info-row">
                <span>Monthly Salary:</span>
                <span class="amount">₱${Number(paystubData.monthly_salary || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div class="info-row">
                <span>Total Work Hours:</span>
                <span class="amount">${Number(paystubData.total_worked_hours || 0).toFixed(2)} hours</span>
              </div>
              <div class="info-row">
                <span>Overtime Hours:</span>
                <span class="amount">${Number(paystubData.total_overtime_hours || 0).toFixed(2)} hours</span>
              </div>
              <div class="info-row">
                <span>Gross Pay:</span>
                <span class="amount">₱${Number(paystubData.gross_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          <div class="section">
            <h3>Benefits Breakdown</h3>
            <div class="section-content benefits">` +
              (benefits.length > 0 ? benefits.map((benefit: any) => {
                const name = benefit.benefit_name || benefit.name || 'Benefit';
                const amount = Number(benefit.benefit_amount || benefit.amount || 0);
                return `
                  <div class="info-row">
                    <span>${name}:</span>
                    <span class="amount">+₱${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                `;
              }).join('') : '<div class="info-row"><span>No benefits</span></div>') +
              `              <div class="info-row" style="border-top: 2px solid #000; margin-top: 10px; padding-top: 10px; font-weight: bold;">
                <span>Total Benefits:</span>
                <span class="amount">+₱${Number(paystubData.total_benefits || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          <div class="section">
            <h3>Deductions Breakdown</h3>
            <div class="section-content deductions">` +
              (deductions.length > 0 ? deductions.map((deduction: any) => {
                const name = deduction.deduction_name || deduction.name || 'Deduction';
                const amount = Number(deduction.deduction_amount || deduction.amount || 0);
                return `
                  <div class="info-row">
                    <span>${name}:</span>
                    <span class="amount">-₱${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                `;
              }).join('') : '<div class="info-row"><span>No deductions</span></div>') +
              `              <div class="info-row" style="border-top: 2px solid #000; margin-top: 10px; padding-top: 10px; font-weight: bold;">
                <span>Total Deductions:</span>
                <span class="amount">-₱${Number(paystubData.total_deductions || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

                      <div class="net-pay-section">
              <h3>Final Calculation</h3>
              <div class="net-pay-amount">₱${Number(paystubData.net_pay || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              <p style="margin-top: 10px; color: #000;">Net Pay</p>
            </div>

          <div class="footer">
            <p>Generated on: ${new Date().toLocaleString()}</p>
            <p>This is a computer-generated document. No signature is required.</p>
          </div>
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

    // Convert HTML to canvas, then to PDF
    html2canvas(tempDiv, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
    }).then((canvas) => {
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const margin = 10; // 10mm margin on all sides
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
      pdf.save(`paystub-${paystubData.period_name || 'paystub'}.pdf`);

      // Cleanup
      document.body.removeChild(tempDiv);
    }).catch((error) => {
      console.error('Error generating PDF:', error);
      document.body.removeChild(tempDiv);
    });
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
                      {isDownloading ? 'Loading...' : 'View Paystub'}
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

      {/* Paystub Dialog */}
      <Dialog
        isOpen={showPaystubDialog}
        onClose={() => {
          setShowPaystubDialog(false);
          setPaystubData(null);
        }}
        title="Paystub Details"
      >
        {paystubData?.error ? (
          <div className="text-center py-8">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p className="text-textSecondary">{paystubData.error}</p>
          </div>
        ) : paystubData ? (
          <div className="space-y-6">
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-textPrimary mb-4">
                {paystubData.period_name}
              </h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-textSecondary">Status</p>
                  <p className="font-medium text-textPrimary capitalize">
                    {paystubData.status || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-textSecondary">Created</p>
                  <p className="font-medium text-textPrimary">
                    {new Date(paystubData.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b border-gray-200">
                <span className="text-textSecondary">Gross Pay</span>
                <span className="font-semibold text-textPrimary">
                  ₱{paystubData.gross_pay?.toLocaleString() || '0.00'}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-200">
                <span className="text-textSecondary">Total Benefits</span>
                <span className="font-semibold text-green-600">
                  +₱{paystubData.total_benefits?.toLocaleString() || '0.00'}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-200">
                <span className="text-textSecondary">Total Deductions</span>
                <span className="font-semibold text-red-600">
                  -₱{paystubData.total_deductions?.toLocaleString() || '0.00'}
                </span>
              </div>
              <div className="flex justify-between items-center py-3 border-t-2 border-gray-300">
                <span className="font-semibold text-textPrimary text-lg">Net Pay</span>
                <span className="font-bold text-primary text-xl">
                  ₱{paystubData.net_pay?.toLocaleString() || '0.00'}
                </span>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                onClick={downloadPDF}
                className="flex-1 flex items-center justify-center gap-2"
              >
                <Download className="h-4 w-4" />
                Download PDF
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowPaystubDialog(false);
                  setPaystubData(null);
                }}
                className="flex-1"
              >
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
};
