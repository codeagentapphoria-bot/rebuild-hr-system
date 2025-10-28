import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload, FileText, AlertCircle, CheckCircle, X, Download } from 'lucide-react';
import Papa from 'papaparse';

import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { api } from '../../services/api';

interface EmployeeDeductionBulkImportProps {
  onSuccess: (result: any) => void;
  onCancel: () => void;
}

interface ParsedDeductionRow {
  user_email?: string;
  user_employee_id?: string;
  user_id?: string;
  deduction_name?: string;
  deduction_type_id?: string;
  original_amount: string | number;
  remaining_balance?: string | number;
  monthly_deduction: string | number;
  loan_start_date: string; // yyyy-mm-dd
  loan_end_date?: string;
}

export const EmployeeDeductionBulkImport: React.FC<EmployeeDeductionBulkImportProps> = ({ onSuccess, onCancel }) => {
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedDeductionRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const queryClient = useQueryClient();

  const bulkImportMutation = useMutation({
    mutationFn: (rows: any[]) => api.deductions.bulkImportAssignments(rows),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['employee-deductions'] });
      onSuccess(res?.data);
    },
  });

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = event.target.files?.[0];
    if (!uploadedFile) return;

    if (!uploadedFile.name.endsWith('.csv')) {
      setErrors(['Please upload a CSV file.']);
      return;
    }

    setFile(uploadedFile);
    setParsedData([]);
    setErrors([]);
    setIsParsing(true);

    Papa.parse(uploadedFile, {
      header: true,
      skipEmptyLines: true,
      complete: (results: any) => {
        setIsParsing(false);
        const validationErrors = validateCSVData(results.data);
        if (validationErrors.length > 0) {
          setErrors(validationErrors);
          setParsedData([]);
        } else {
          setParsedData(results.data);
          setErrors([]);
        }
      },
      error: (error: any) => {
        setIsParsing(false);
        setErrors([`Failed to parse CSV: ${error.message}`]);
      },
    });
  };

  const validateCSVData = (data: any[]): string[] => {
    const validationErrors: string[] = [];

    if (data.length === 0) {
      validationErrors.push('CSV file is empty.');
      return validationErrors;
    }

    // Required columns: either user_email or user_employee_id or user_id; either deduction_name or deduction_type_id; plus amounts and dates
    const firstRowKeys = Object.keys(data[0] || {});
    const hasUserIdentifier = ['user_email', 'user_employee_id', 'user_id'].some((k) => firstRowKeys.includes(k));
    const hasDeductionIdentifier = ['deduction_name', 'deduction_type_id'].some((k) => firstRowKeys.includes(k));
    if (!hasUserIdentifier) validationErrors.push('Missing one of required user identifiers: user_email OR user_employee_id OR user_id');
    if (!hasDeductionIdentifier) validationErrors.push('Missing one of required deduction identifiers: deduction_name OR deduction_type_id');

    data.forEach((row, index) => {
      const rowNum = index + 2;
      const userOk = row.user_email || row.user_employee_id || row.user_id;
      const deductionOk = row.deduction_name || row.deduction_type_id;
      if (!userOk) validationErrors.push(`Row ${rowNum}: Provide user_email or user_employee_id or user_id`);
      if (!deductionOk) validationErrors.push(`Row ${rowNum}: Provide deduction_name or deduction_type_id`);

      if (row.original_amount === undefined || row.original_amount === '') {
        validationErrors.push(`Row ${rowNum}: original_amount is required`);
      } else if (isNaN(parseFloat(String(row.original_amount)))) {
        validationErrors.push(`Row ${rowNum}: original_amount must be a number`);
      }

      if (row.monthly_deduction === undefined || row.monthly_deduction === '') {
        validationErrors.push(`Row ${rowNum}: monthly_deduction is required`);
      } else if (isNaN(parseFloat(String(row.monthly_deduction)))) {
        validationErrors.push(`Row ${rowNum}: monthly_deduction must be a number`);
      }

      if (!row.loan_start_date || !/^\d{4}-\d{2}-\d{2}$/.test(String(row.loan_start_date))) {
        validationErrors.push(`Row ${rowNum}: loan_start_date is required in YYYY-MM-DD format`);
      }
      if (row.loan_end_date && !/^\d{4}-\d{2}-\d{2}$/.test(String(row.loan_end_date))) {
        validationErrors.push(`Row ${rowNum}: loan_end_date must be in YYYY-MM-DD format`);
      }
      if (row.remaining_balance && isNaN(parseFloat(String(row.remaining_balance)))) {
        validationErrors.push(`Row ${rowNum}: remaining_balance must be a number if provided`);
      }
    });

    return validationErrors;
  };

  const handleDownloadTemplate = () => {
    const header = [
      'user_email',
      'user_employee_id',
      'user_id',
      'deduction_name',
      'deduction_type_id',
      'original_amount',
      'remaining_balance',
      'monthly_deduction',
      'loan_start_date',
      'loan_end_date',
    ];
    const example = 'john.doe@example.com,EMP-2025-0000001,,CONSOL,,10000,,500,2025-01-01,';
    const csvContent = `${header.join(',')}\n${example}`;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'employee_deduction_bulk_import_template.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSubmit = () => {
    if (parsedData.length === 0) {
      setErrors(['Please upload and parse a CSV file first.']);
      return;
    }

    const rows = parsedData.map((row) => ({
      user_email: row.user_email?.trim() || undefined,
      user_employee_id: row.user_employee_id?.trim() || undefined,
      user_id: row.user_id?.trim() || undefined,
      deduction_name: row.deduction_name?.trim() || undefined,
      deduction_type_id: row.deduction_type_id?.trim() || undefined,
      original_amount: parseFloat(String(row.original_amount)),
      remaining_balance: row.remaining_balance !== undefined && row.remaining_balance !== null && String(row.remaining_balance) !== ''
        ? parseFloat(String(row.remaining_balance))
        : undefined,
      monthly_deduction: parseFloat(String(row.monthly_deduction)),
      loan_start_date: String(row.loan_start_date),
      loan_end_date: row.loan_end_date ? String(row.loan_end_date) : undefined,
    }));

    bulkImportMutation.mutate(rows);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-textPrimary">Bulk Import Employee Deductions from CSV</h3>
          <Button variant="ghost" size="sm" onClick={onCancel} className="p-1">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
          <h4 className="font-medium text-blue-800 mb-2">CSV Format Instructions</h4>
          <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
            <li>Provide one of: <code>user_email</code> or <code>user_employee_id</code> or <code>user_id</code></li>
            <li>Provide one of: <code>deduction_name</code> or <code>deduction_type_id</code></li>
            <li>Required: <code>original_amount</code>, <code>monthly_deduction</code>, <code>loan_start_date</code> (YYYY-MM-DD)</li>
            <li>Optional: <code>remaining_balance</code> (defaults to original_amount), <code>loan_end_date</code> (YYYY-MM-DD)</li>
          </ul>
        </div>

        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-textPrimary">Upload CSV File</label>
            <Button type="button" variant="outline" size="sm" onClick={handleDownloadTemplate} className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              Download Template
            </Button>
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-black border border-gray-300 rounded-md hover:bg-gray-200 cursor-pointer">
              <Upload className="h-4 w-4" />
              Choose File
              <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
            </label>
            {file && (
              <div className="flex items-center gap-2 text-sm text-textSecondary">
                <FileText className="h-4 w-4" />
                {file.name}
              </div>
            )}
          </div>
        </div>

        {isParsing && (
          <div className="flex items-center justify-center py-8">
            <LoadingSpinner size="lg" />
          </div>
        )}

        {errors.length > 0 && (
          <Alert variant="error" title="Validation Errors" className="mb-4">
            <ul className="list-disc list-inside space-y-1 text-sm">
              {errors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          </Alert>
        )}

        {parsedData.length > 0 && (
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-textPrimary">Preview ({parsedData.length} assignments)</h4>
              <span className="text-sm text-textSecondary">
                <CheckCircle className="h-4 w-4 inline text-green-600 mr-1" />
                Ready to import
              </span>
            </div>
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="max-h-60 overflow-y-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">User</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Deduction</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Original</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Monthly</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Start</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {parsedData.slice(0, 10).map((row, index) => (
                      <tr key={index}>
                        <td className="px-3 py-2 text-sm text-textPrimary">{row.user_email || row.user_employee_id || row.user_id}</td>
                        <td className="px-3 py-2 text-sm text-textPrimary">{row.deduction_name || row.deduction_type_id}</td>
                        <td className="px-3 py-2 text-sm text-textPrimary">{row.original_amount}</td>
                        <td className="px-3 py-2 text-sm text-textPrimary">{row.monthly_deduction}</td>
                        <td className="px-3 py-2 text-sm text-textPrimary">{row.loan_start_date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {parsedData.length > 10 && (
                <div className="px-3 py-2 bg-gray-50 text-sm text-textSecondary text-center">... and {parsedData.length - 10} more assignments</div>
              )}
            </div>
          </div>
        )}

        {bulkImportMutation.data && (
          (() => {
            const result = bulkImportMutation.data.data;
            const hasFailures = (result?.errors?.length || 0) > 0;
            return (
              <Alert variant={hasFailures ? 'warning' : 'success'} title="Import Results" className="mb-4">
                <div className="text-sm">
                  <p>{result?.message}</p>
                  {result?.summary && (
                    <ul className="mt-2 space-y-1">
                      <li>Total: {result.summary.total}</li>
                      <li>Success: {result.summary.success}</li>
                      <li>Failed: {result.summary.failed}</li>
                    </ul>
                  )}
                  {hasFailures && (
                    <div className="mt-3">
                      <p className="font-medium text-textPrimary mb-1">Errors:</p>
                      <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-md p-2 bg-gray-50">
                        <ul className="list-disc list-inside space-y-1">
                          {result.errors.slice(0, 50).map((e: any, idx: number) => (
                            <li key={idx} className="text-red-700">Row {e.index}: {e.error}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              </Alert>
            );
          })()
        )}

        <div className="flex items-center gap-3 pt-4">
          <Button type="button" onClick={handleSubmit} disabled={parsedData.length === 0 || bulkImportMutation.isPending} isLoading={bulkImportMutation.isPending} className="flex-1">
            Import {parsedData.length > 0 && `${parsedData.length} Assignments`}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel} className="flex-1">Cancel</Button>
        </div>
      </div>
    </div>
  );
};


