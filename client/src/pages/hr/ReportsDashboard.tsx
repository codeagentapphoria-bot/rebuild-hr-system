import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileText, BarChart3, TrendingUp, Users, Calendar, DollarSign } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ReportGenerator } from '../../components/reports/ReportGenerator';
import { api } from '../../services/api';

export const ReportsDashboard: React.FC = () => {
  const [selectedReport, setSelectedReport] = useState<string>('');
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  });
  const [showGenerator, setShowGenerator] = useState(false);

  // Fetch dashboard statistics
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.reports.getDashboardStats(),
  });

  const reportTypes = [
    {
      id: 'attendance',
      name: 'Attendance Report',
      description: 'Employee attendance and time tracking',
      icon: Calendar,
      color: 'bg-blue-500'
    },
    {
      id: 'payroll',
      name: 'Payroll Report',
      description: 'Payroll summaries and calculations',
      icon: DollarSign,
      color: 'bg-green-500'
    },
    {
      id: 'leave',
      name: 'Leave Report',
      description: 'Leave requests and balances',
      icon: Users,
      color: 'bg-purple-500'
    },
    {
      id: 'benefits',
      name: 'Benefits Report',
      description: 'Employee benefits and deductions',
      icon: BarChart3,
      color: 'bg-orange-500'
    },
    {
      id: 'employee',
      name: 'Employee Report',
      description: 'Employee information and statistics',
      icon: FileText,
      color: 'bg-indigo-500'
    }
  ];

  const handleGenerateReport = () => {
    if (selectedReport && dateRange.startDate && dateRange.endDate) {
      setShowGenerator(true);
    }
  };

  const handleExportReport = (format: 'pdf' | 'excel' | 'csv') => {
    // Implementation for exporting reports
    console.log(`Exporting ${selectedReport} as ${format}`);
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
      <Alert variant="error" title="Error Loading Reports">
        Failed to load reports data. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">Reports & Analytics</h1>
          <p className="text-textSecondary">Generate comprehensive reports and analytics</p>
        </div>
        <Button
          onClick={() => setShowGenerator(true)}
          className="flex items-center gap-2"
        >
          <FileText className="h-4 w-4" />
          Generate Report
        </Button>
      </div>

      {/* Statistics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 rounded-md bg-blue-100 text-blue-600">
              <Users className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Total Employees</p>
              <p className="text-2xl font-bold text-textPrimary">{stats?.data?.totalEmployees || 0}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 rounded-md bg-green-100 text-green-600">
              <Calendar className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Active Today</p>
              <p className="text-2xl font-bold text-textPrimary">{stats?.data?.activeToday || 0}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 rounded-md bg-purple-100 text-purple-600">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Pending Requests</p>
              <p className="text-2xl font-bold text-textPrimary">{stats?.data?.pendingRequests || 0}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 rounded-md bg-orange-100 text-orange-600">
              <DollarSign className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Monthly Payroll</p>
              <p className="text-2xl font-bold text-textPrimary">${stats?.data?.monthlyPayroll?.toLocaleString() || 0}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Report Generation */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-textPrimary mb-4">Generate Report</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-textPrimary mb-2">
              Report Type
            </label>
            <select
              value={selectedReport}
              onChange={(e) => setSelectedReport(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              <option value="">Select Report Type</option>
              {reportTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-textPrimary mb-2">
              Start Date
            </label>
            <Input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-textPrimary mb-2">
              End Date
            </label>
            <Input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
            />
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <Button
            onClick={handleGenerateReport}
            disabled={!selectedReport || !dateRange.startDate || !dateRange.endDate}
            className="flex items-center gap-2"
          >
            <BarChart3 className="h-4 w-4" />
            Generate Report
          </Button>
          
          {selectedReport && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExportReport('pdf')}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                PDF
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExportReport('excel')}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Excel
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExportReport('csv')}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                CSV
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Report Types */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {reportTypes.map((type) => {
          const Icon = type.icon;
          return (
            <div key={type.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
              <div className="flex items-center mb-4">
                <div className={`p-3 rounded-full ${type.color}`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <h4 className="text-lg font-semibold text-textPrimary">{type.name}</h4>
                  <p className="text-textSecondary text-sm">{type.description}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedReport(type.id)}
                  className="flex-1"
                >
                  Select
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExportReport('pdf')}
                >
                  <Download className="h-4 w-4" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Report Generator Modal */}
      {showGenerator && (
        <ReportGenerator
          reportType={selectedReport}
          dateRange={dateRange}
          onClose={() => setShowGenerator(false)}
          onExport={handleExportReport}
        />
      )}
    </div>
  );
};
