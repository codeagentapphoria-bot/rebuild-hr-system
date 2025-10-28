import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Upload, FileText, X, Download, CheckCircle } from 'lucide-react';
import Papa from 'papaparse';

import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { api } from '../../services/api';

interface DepartmentOrganizationBulkImportProps {
  onSuccess: () => void;
  onCancel: () => void;
  onError?: (message: string, errors?: any[]) => void;
}

export const DepartmentOrganizationBulkImport: React.FC<DepartmentOrganizationBulkImportProps> = ({
  onSuccess,
  onCancel,
  onError,
}) => {
  const [deptFile, setDeptFile] = useState<File | null>(null);
  const [headFile, setHeadFile] = useState<File | null>(null);
  const [empFile, setEmpFile] = useState<File | null>(null);

  const [departments, setDepartments] = useState<any[]>([]);
  const [heads, setHeads] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);

  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [isParsing, setIsParsing] = useState(false);

  const importMutation = useMutation({
    mutationFn: (payload: { departments: any[]; departmentHeads: any[]; employees: any[] }) =>
      api.departments.bulkImportOrganization(payload),
    onSuccess: (response: any) => {
      const payload = response?.data;
      if (!payload?.success) {
        if (onError) onError(payload?.message || 'Bulk import failed.', payload?.errors || []);
        onCancel();
        return;
      }
      // Success summary remains in modal; user can click Done
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || error?.message || 'Bulk import failed.';
      if (onError) onError(message);
      onCancel();
    }
  });

  const parseCsv = (file: File, setData: (rows: any[]) => void, required: string[], name: string) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results: any) => {
        const rows = Array.isArray(results.data) ? results.data : [];
        const errs: string[] = [];
        if (rows.length === 0) {
          errs.push(`${name}: CSV file is empty.`);
        } else {
          const keys = Object.keys(rows[0] || {});
          required.forEach((col) => {
            if (!keys.includes(col)) errs.push(`${name}: Missing required column: ${col}`);
          });
        }
        setData(rows);
        setParseErrors((prev) => [...prev, ...errs]);
      },
      error: (err: any) => {
        setParseErrors((prev) => [...prev, `${name}: Failed to parse CSV: ${err.message}`]);
      }
    });
  };

  const handleParseAll = () => {
    setParseErrors([]);
    if (!deptFile && !headFile && !empFile) {
      setParseErrors(['Please select at least one CSV file.']);
      return;
    }
    setIsParsing(true);
    setTimeout(() => {
      if (deptFile) parseCsv(deptFile, setDepartments, ['name'], 'Departments');
      if (headFile) parseCsv(headFile, setHeads, ['email', 'full_name', 'department_name'], 'Department Heads');
      if (empFile) parseCsv(empFile, setEmployees, ['email', 'full_name', 'department_name'], 'Employees');
      setIsParsing(false);
    }, 0);
  };

  const handleDownloadTemplates = () => {
    const t1 = 'name,description\nEngineering,Build products\nMarketing,Promote products';
    const t2 = 'email,full_name,position,gender,department_name\njane.doe@example.com,Jane Doe,Department Head,female,Engineering';
    const t3 = 'email,full_name,position,gender,monthly_salary,department_name\njohn.smith@example.com,John Smith,Software Engineer,male,50000,Engineering';
    const bundle = new Blob([`--- departments.csv ---\n${t1}\n\n--- department_heads.csv ---\n${t2}\n\n--- employees.csv ---\n${t3}`], { type: 'text/plain;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(bundle);
    link.setAttribute('href', url);
    link.setAttribute('download', 'organization_bulk_import_templates.txt');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSubmit = () => {
    if ((departments.length === 0 && heads.length === 0 && employees.length === 0) || parseErrors.length > 0) return;
    importMutation.mutate({ departments, departmentHeads: heads, employees });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-5xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-textPrimary">Bulk Import Organization</h3>
          <Button variant="ghost" size="sm" onClick={onCancel} className="p-1">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
          <h4 className="font-medium text-blue-800 mb-2">Instructions</h4>
          <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
            <li>Upload up to three CSVs: Departments, Department Heads, Employees</li>
            <li>Map employees/heads by <code>department_name</code> to departments (created if missing)</li>
            <li>One department head per department</li>
          </ul>
        </div>

        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium text-textPrimary">Upload CSV Files</label>
          <Button type="button" variant="outline" size="sm" onClick={handleDownloadTemplates} className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            Download Sample Templates
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div className="space-y-2">
            <div className="text-sm font-medium">Departments</div>
            <label className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-black border border-gray-300 rounded-md hover:bg-gray-200 cursor-pointer">
              <Upload className="h-4 w-4" />
              Choose File
              <input type="file" accept=".csv" onChange={(e) => setDeptFile(e.target.files?.[0] || null)} className="hidden" />
            </label>
            {deptFile && <div className="flex items-center gap-2 text-sm text-textSecondary"><FileText className="h-4 w-4" />{deptFile.name}</div>}
          </div>
          <div className="space-y-2">
            <div className="text-sm font-medium">Department Heads</div>
            <label className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-black border border-gray-300 rounded-md hover:bg-gray-200 cursor-pointer">
              <Upload className="h-4 w-4" />
              Choose File
              <input type="file" accept=".csv" onChange={(e) => setHeadFile(e.target.files?.[0] || null)} className="hidden" />
            </label>
            {headFile && <div className="flex items-center gap-2 text-sm text-textSecondary"><FileText className="h-4 w-4" />{headFile.name}</div>}
          </div>
          <div className="space-y-2">
            <div className="text-sm font-medium">Employees</div>
            <label className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-black border border-gray-300 rounded-md hover:bg-gray-200 cursor-pointer">
              <Upload className="h-4 w-4" />
              Choose File
              <input type="file" accept=".csv" onChange={(e) => setEmpFile(e.target.files?.[0] || null)} className="hidden" />
            </label>
            {empFile && <div className="flex items-center gap-2 text-sm text-textSecondary"><FileText className="h-4 w-4" />{empFile.name}</div>}
          </div>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <Button variant="outline" size="sm" onClick={handleParseAll}>Parse Files</Button>
          {isParsing && <LoadingSpinner size="sm" />}
        </div>

        {parseErrors.length > 0 && (
          <Alert variant="error" title="Validation Errors" className="mb-4">
            <ul className="list-disc list-inside space-y-1 text-sm">
              {parseErrors.map((e, i) => (<li key={i}>{e}</li>))}
            </ul>
          </Alert>
        )}

        {(departments.length + heads.length + employees.length) > 0 && (
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-textPrimary">Preview</h4>
              <span className="text-sm text-textSecondary">
                <CheckCircle className="h-4 w-4 inline text-green-600 mr-1" />
                {departments.length} departments, {heads.length} heads, {employees.length} employees
              </span>
            </div>
          </div>
        )}

        {importMutation.data && (importMutation.data as any).data && (
          <Alert variant={(importMutation.data as any).data.success ? 'success' : 'warning'} title="Import Results" className="mb-4">
            <div className="text-sm">
              <p>{(importMutation.data as any).data.message}</p>
            </div>
          </Alert>
        )}

        <div className="flex items-center gap-3 pt-2">
          {!importMutation.data ? (
            <Button type="button" onClick={handleSubmit} disabled={parseErrors.length > 0 || (departments.length + heads.length + employees.length) === 0 || importMutation.isPending} isLoading={importMutation.isPending} className="flex-1">
              Import
            </Button>
          ) : (
            <Button type="button" onClick={onSuccess} className="flex-1">Done</Button>
          )}
          <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
            {importMutation.data ? 'Close' : 'Cancel'}
          </Button>
        </div>
      </div>
    </div>
  );
};



