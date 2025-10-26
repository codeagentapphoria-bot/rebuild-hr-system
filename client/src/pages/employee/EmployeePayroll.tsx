import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileText, Calendar, DollarSign, Search, Filter } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { api } from '../../services/api';

interface PayrollRecord {
  id: string;
  period: string;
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

  const handleDownloadPaystub = async (recordId: string) => {
    try {
      await api.employee.downloadPaystub(recordId);
      // Handle file download
      console.log('Downloading paystub:', recordId);
    } catch (error) {
      console.error('Failed to download paystub:', error);
    }
  };

  // Debug logging
  console.log('Payroll records response:', payrollRecords);
  console.log('Payroll records data:', payrollRecords?.data);
  console.log('Is data an array?', Array.isArray(payrollRecords?.data));

  // Filter records with proper data access
  const filteredRecords = Array.isArray(payrollRecords?.data) 
    ? payrollRecords.data.filter((record: PayrollRecord) => {
        const matchesSearch = record.period.toLowerCase().includes(searchTerm.toLowerCase());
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
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-textSecondary">Loading payroll records...</p>
        </div>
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
                  {payrollSummary.data.current_period || 'N/A'}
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
                  ₱{payrollSummary.data.current_gross_pay?.toLocaleString() || '0'}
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
                  ₱{payrollSummary.data.current_net_pay?.toLocaleString() || '0'}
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
                        <h4 className="font-medium text-textPrimary">{record.period}</h4>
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
                        <p className="font-medium text-textPrimary">₱{record.gross_pay.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-textSecondary">Benefits</p>
                        <p className="font-medium text-green-600">+₱{record.total_benefits.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-textSecondary">Deductions</p>
                        <p className="font-medium text-red-600">-₱{record.total_deductions.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-textSecondary">Net Pay</p>
                        <p className="font-medium text-textPrimary font-bold">₱{record.net_pay.toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 ml-4">
                    <Button
                      variant="outline"
                      onClick={() => handleDownloadPaystub(record.id)}
                      className="flex items-center gap-2"
                    >
                      <Download className="h-4 w-4" />
                      Download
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
    </div>
  );
};
