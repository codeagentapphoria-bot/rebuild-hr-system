import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Upload, FileText, AlertCircle, CheckCircle, X, Download } from 'lucide-react';
import Papa from 'papaparse';

import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { api } from '../../services/api';

interface DepartmentHeadBulkImportProps {
  departments: { id: string; name: string }[];
  onSuccess: () => void;
  onCancel: () => void;
  onError?: (message: string, errors?: any[]) => void;
}

interface ParsedDepartmentHead {
  email: string;
  full_name: string;
  position?: string;
  gender?: 'male' | 'female';
  department_name?: string;
  department_id?: string; // allow direct id as alternative
}

export const DepartmentHeadBulkImport: React.FC<DepartmentHeadBulkImportProps> = ({
  departments,
  onSuccess,
  onCancel,
  onError,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedDepartmentHead[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [isParsing, setIsParsing] = useState(false);

  const bulkImportMutation = useMutation({
    mutationFn: (heads: any[]) => api.departmentHeads.bulkImport(heads),
    onSuccess: (response: any) => {
      const payload = response?.data;
      if (!payload?.success) {
        if (onError) onError(payload?.message || 'Bulk import failed.', payload?.errors || []);
        onCancel();
        return;
      }
      // For full success, keep modal open to show summary and allow Done
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || error?.message || 'Bulk import failed.';
      if (onError) onError(message);
      onCancel();
    }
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

    // Check required columns
    const requiredColumns = ['email', 'full_name'];
    const firstRowKeys = Object.keys(data[0] || {});

    requiredColumns.forEach((col) => {
      if (!firstRowKeys.includes(col)) {
        validationErrors.push(`Missing required column: ${col}`);
      }
    });

    // Validate each row
    data.forEach((row, index) => {
      const rowNum = index + 2;

      if (!row.email || !row.email.trim()) {
        validationErrors.push(`Row ${rowNum}: Email is required`);
      } else if (!isValidEmail(row.email)) {
        validationErrors.push(`Row ${rowNum}: Invalid email format`);
      }

      if (!row.full_name || !row.full_name.trim()) {
        validationErrors.push(`Row ${rowNum}: Full name is required`);
      }

      // Validate gender if provided
      if (row.gender && !['male', 'female'].includes(String(row.gender).toLowerCase())) {
        validationErrors.push(`Row ${rowNum}: Gender must be "male" or "female"`);
      }

      // Validate department mapping (either department_id or department_name)
      if (!row.department_id && !row.department_name) {
        validationErrors.push(`Row ${rowNum}: Provide either department_id or department_name`);
      }
      if (row.department_name) {
        const department = departments.find(
          (d) => d.name.toLowerCase() === String(row.department_name).toLowerCase()
        );
        if (!department) {
          validationErrors.push(`Row ${rowNum}: Department "${row.department_name}" not found`);
        }
      }
    });

    return validationErrors;
  };

  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleDownloadTemplate = () => {
    const csvContent = 'email,full_name,position,gender,department_name\njane.doe@example.com,Jane Doe,Department Head,female,Marketing\njohn.smith@example.com,John Smith,Department Head,male,Engineering';
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'department_head_bulk_import_template.csv');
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

    const headsToImport = parsedData.map((row) => {
      const mapped: any = {
        email: String(row.email).trim(),
        full_name: String(row.full_name).trim(),
        position: row.position?.toString().trim() || '',
        gender: row.gender ? (String(row.gender).toLowerCase() as 'male' | 'female') : undefined,
      };

      if (row.department_id) {
        mapped.department_id = String(row.department_id).trim();
      } else if (row.department_name) {
        const department = departments.find(
          (d) => d.name.toLowerCase() === String(row.department_name).toLowerCase()
        );
        if (department) {
          mapped.department_id = department.id;
        }
      }

      return mapped;
    });

    bulkImportMutation.mutate(headsToImport);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-textPrimary">Bulk Import Department Heads from CSV</h3>
          <Button variant="ghost" size="sm" onClick={onCancel} className="p-1">
            <X className="h-4 w-4" />
          </Button>
        </div>

        

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
          <h4 className="font-medium text-blue-800 mb-2">CSV Format Instructions</h4>
          <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
            <li>Required columns: <code>email</code>, <code>full_name</code>, and either <code>department_name</code> or <code>department_id</code></li>
            <li>Optional columns: <code>position</code>, <code>gender</code> (male/female)</li>
            <li>Each department can only have one department head</li>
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
              <h4 className="font-medium text-textPrimary">Preview ({parsedData.length} department heads)</h4>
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
                      <th className="px-3 py-2 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Email</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Name</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Position</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Department</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {parsedData.slice(0, 10).map((row, index) => (
                      <tr key={index}>
                        <td className="px-3 py-2 text-sm text-textPrimary">{row.email}</td>
                        <td className="px-3 py-2 text-sm text-textPrimary">{row.full_name}</td>
                        <td className="px-3 py-2 text-sm text-textPrimary">{row.position || '-'}</td>
                        <td className="px-3 py-2 text-sm text-textPrimary">{row.department_name || row.department_id || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {parsedData.length > 10 && (
                <div className="px-3 py-2 bg-gray-50 text-sm text-textSecondary text-center">
                  ... and {parsedData.length - 10} more
                </div>
              )}
            </div>
          </div>
        )}

        {bulkImportMutation.data && (
          <Alert
            variant={(bulkImportMutation.data as any)?.data?.success ? 'success' : 'warning'}
            title="Import Results"
            className="mb-4"
          >
            <div className="text-sm">
              <p>{(bulkImportMutation.data as any)?.data?.message}</p>
              {(bulkImportMutation.data as any)?.data?.summary && (
                <ul className="mt-2 space-y-1">
                  <li>Total: {(bulkImportMutation.data as any).data.summary.total}</li>
                  <li>Success: {(bulkImportMutation.data as any).data.summary.success}</li>
                  <li>Failed: {(bulkImportMutation.data as any).data.summary.failed}</li>
                </ul>
              )}
              {(bulkImportMutation.data as any)?.data?.errors?.length > 0 && (
                <div className="mt-3">
                  <h5 className="font-medium text-textPrimary mb-1">Errors</h5>
                  <div className="border border-gray-200 rounded">
                    <div className="max-h-40 overflow-y-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-3 py-2 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Row</th>
                            <th className="px-3 py-2 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Email</th>
                            <th className="px-3 py-2 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Error</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {(bulkImportMutation.data as any).data.errors.slice(0, 20).map((e: any, idx: number) => (
                            <tr key={idx}>
                              <td className="px-3 py-2 text-sm text-textPrimary">{e.row}</td>
                              <td className="px-3 py-2 text-sm text-textPrimary">{e.email || '-'}</td>
                              <td className="px-3 py-2 text-sm text-textPrimary">{e.error || e.warning}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {(bulkImportMutation.data as any).data.errors.length > 20 && (
                      <div className="px-3 py-2 bg-gray-50 text-sm text-textSecondary text-center">
                        ... and {(bulkImportMutation.data as any).data.errors.length - 20} more errors
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </Alert>
        )}

        <div className="flex items-center gap-3 pt-4">
          {!bulkImportMutation.data ? (
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={parsedData.length === 0 || bulkImportMutation.isPending || departments.length === 0}
              isLoading={bulkImportMutation.isPending}
              className="flex-1"
            >
              Import {parsedData.length > 0 && `${parsedData.length} Department Heads`}
            </Button>
          ) : (
            <Button
              type="button"
              onClick={onSuccess}
              className="flex-1"
            >
              Done
            </Button>
          )}
          <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
            {bulkImportMutation.data ? 'Close' : 'Cancel'}
          </Button>
        </div>
      </div>
    </div>
  );
};


