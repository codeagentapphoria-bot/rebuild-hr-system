import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, Download, FileText, BarChart3, PieChart } from 'lucide-react';

import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { api } from '../../services/api';

interface ReportGeneratorProps {
  reportType: string;
  dateRange: {
    startDate: string;
    endDate: string;
  };
  onClose: () => void;
  onExport: (format: 'pdf' | 'excel' | 'csv') => void;
}

export const ReportGenerator: React.FC<ReportGeneratorProps> = ({
  reportType,
  dateRange,
  onClose,
  onExport,
}) => {
  const [selectedFormat, setSelectedFormat] = useState<'pdf' | 'excel' | 'csv'>('pdf');
  const [isGenerating, setIsGenerating] = useState(false);

  // Fetch report data
  const { data: reportData, isLoading, error } = useQuery({
    queryKey: ['report', reportType, dateRange],
    queryFn: () => api.reports.generateReport({
      type: reportType,
      startDate: dateRange.startDate,
      endDate: dateRange.endDate
    }),
    enabled: !!reportType && !!dateRange.startDate && !!dateRange.endDate,
  });

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      // Simulate report generation
      await new Promise(resolve => setTimeout(resolve, 2000));
      onExport(selectedFormat);
    } finally {
      setIsGenerating(false);
    }
  };

  const getReportTitle = () => {
    switch (reportType) {
      case 'attendance':
        return 'Attendance Report';
      case 'payroll':
        return 'Payroll Report';
      case 'leave':
        return 'Leave Report';
      case 'benefits':
        return 'Benefits Report';
      case 'employee':
        return 'Employee Report';
      default:
        return 'Report';
    }
  };

  const getReportIcon = () => {
    switch (reportType) {
      case 'attendance':
        return BarChart3;
      case 'payroll':
        return FileText;
      case 'leave':
        return PieChart;
      case 'benefits':
        return BarChart3;
      case 'employee':
        return FileText;
      default:
        return FileText;
    }
  };

  const ReportIcon = getReportIcon();

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
          <div className="text-center">
            <LoadingSpinner size="lg" />
            <p className="mt-4 text-textSecondary">Generating report...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
          <Alert variant="error" title="Error Generating Report">
            Failed to generate report. Please try again.
          </Alert>
          <div className="flex justify-end mt-4">
            <Button onClick={onClose}>Close</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-md bg-primary">
              <ReportIcon className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-textPrimary">
                {getReportTitle()}
              </h3>
              <p className="text-textSecondary text-sm">
                {new Date(dateRange.startDate).toLocaleDateString()} - {new Date(dateRange.endDate).toLocaleDateString()}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="p-1"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Report Preview */}
        <div className="bg-gray-50 rounded-lg p-6 mb-6">
          <h4 className="font-medium text-textPrimary mb-4">Report Preview</h4>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white p-4 rounded-md">
                <p className="text-sm text-textSecondary">Total Records</p>
                <p className="text-2xl font-bold text-textPrimary">
                  {reportData?.data?.totalRecords || 0}
                </p>
              </div>
              <div className="bg-white p-4 rounded-md">
                <p className="text-sm text-textSecondary">Date Range</p>
                <p className="text-sm font-medium text-textPrimary">
                  {new Date(dateRange.startDate).toLocaleDateString()} - {new Date(dateRange.endDate).toLocaleDateString()}
                </p>
              </div>
              <div className="bg-white p-4 rounded-md">
                <p className="text-sm text-textSecondary">Generated</p>
                <p className="text-sm font-medium text-textPrimary">
                  {new Date().toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Export Options */}
        <div className="space-y-4">
          <h4 className="font-medium text-textPrimary">Export Format</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={() => setSelectedFormat('pdf')}
              className={`p-4 border-2 rounded-lg text-left transition-colors ${
                selectedFormat === 'pdf'
                  ? 'border-primary bg-primary/5'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <FileText className="h-6 w-6 text-red-500" />
                <div>
                  <p className="font-medium text-textPrimary">PDF Document</p>
                  <p className="text-sm text-textSecondary">Portable document format</p>
                </div>
              </div>
            </button>
            
            <button
              onClick={() => setSelectedFormat('excel')}
              className={`p-4 border-2 rounded-lg text-left transition-colors ${
                selectedFormat === 'excel'
                  ? 'border-primary bg-primary/5'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <BarChart3 className="h-6 w-6 text-green-500" />
                <div>
                  <p className="font-medium text-textPrimary">Excel Spreadsheet</p>
                  <p className="text-sm text-textSecondary">Editable spreadsheet format</p>
                </div>
              </div>
            </button>
            
            <button
              onClick={() => setSelectedFormat('csv')}
              className={`p-4 border-2 rounded-lg text-left transition-colors ${
                selectedFormat === 'csv'
                  ? 'border-primary bg-primary/5'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <PieChart className="h-6 w-6 text-blue-500" />
                <div>
                  <p className="font-medium text-textPrimary">CSV File</p>
                  <p className="text-sm text-textSecondary">Comma-separated values</p>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 pt-6">
          <Button
            onClick={handleGenerate}
            isLoading={isGenerating}
            className="flex items-center gap-2 flex-1"
          >
            <Download className="h-4 w-4" />
            Generate & Download
          </Button>
          <Button
            variant="outline"
            onClick={onClose}
            className="flex-1"
          >
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
};
