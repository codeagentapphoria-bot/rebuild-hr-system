import React, { useState } from 'react';
import { X, Users, Calendar, AlertCircle } from 'lucide-react';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { Employee } from '../../types';

interface InitializeBalancesModalProps {
  employees: Employee[];
  onConfirm: (data: { user_id: string; year: number }) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const InitializeBalancesModal: React.FC<InitializeBalancesModalProps> = ({
  employees,
  onConfirm,
  onCancel,
  isLoading = false,
}) => {
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee) {
      alert('Please select an employee.');
      return;
    }
    onConfirm({ user_id: selectedEmployee, year });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-md bg-blue-100 text-blue-600">
              <Users className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-textPrimary">
              Initialize Leave Balances
            </h2>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onCancel}
            className="text-textSecondary hover:text-textPrimary"
            disabled={isLoading}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Employee Selection */}
          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Select Employee *
            </label>
            <select
              value={selectedEmployee}
              onChange={(e) => setSelectedEmployee(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              required
            >
              <option value="">Choose an employee...</option>
              {Array.isArray(employees) && employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.full_name} ({employee.employee_id})
                </option>
              ))}
            </select>
          </div>

          {/* Year Selection */}
          <div>
            <label className="block text-sm font-medium text-textPrimary mb-1">
              Year *
            </label>
            <Input
              type="number"
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value))}
              min="2020"
              max="2030"
              className="w-full"
              required
            />
            <p className="text-xs text-textSecondary mt-1">
              Leave balances will be initialized for the selected year
            </p>
          </div>

          {/* Information */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <Calendar className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-blue-700">
                <p className="font-medium mb-1">What this will do:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Create leave balances for all available leave types</li>
                  <li>Set default days based on leave type configuration</li>
                  <li>Skip leave types that already have balances for this year</li>
                  <li>Only create balances for the selected employee</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Warning */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-yellow-700">
                <p className="font-medium mb-1">Note:</p>
                <p>
                  This will only create balances for leave types that don't already exist for this employee and year.
                  Existing balances will not be modified.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isLoading}
              disabled={isLoading || !selectedEmployee}
            >
              Initialize Balances
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
