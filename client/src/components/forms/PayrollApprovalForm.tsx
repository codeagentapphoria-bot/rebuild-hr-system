import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

import { Button } from '../ui/Button';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { api } from '../../services/api';
import type { PayrollRecord } from '../../types';

interface PayrollApprovalFormProps {
  record: PayrollRecord;
  onSubmit: (data: any) => void; // kept for compatibility, not used
  onCancel: () => void;
  isLoading?: boolean; // not used
}

export const PayrollApprovalForm: React.FC<PayrollApprovalFormProps> = ({
  record,
  onCancel,
}) => {
  const [benefits, setBenefits] = useState<any[]>([]);
  const [deductions, setDeductions] = useState<any[]>([]);
  const [leaveSummary, setLeaveSummary] = useState<{ total_leave_days: number; breakdown: any[] } | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const formatCurrency = (value: number | undefined | null) =>
    `₱${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  useEffect(() => {
    let mounted = true;
    const fetchBreakdown = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [benefitsRes, deductionsRes, leaveRes] = await Promise.all([
          api.payroll.getRecordBenefits(record.id).catch(() => ({ data: { data: [] } })),
          api.payroll.getRecordDeductions(record.id).catch(() => ({ data: { data: [] } })),
          api.payroll.getLeaveSummary(record.id).catch(() => ({ data: { data: null } })),
        ]);
        if (!mounted) return;
        setBenefits(benefitsRes?.data?.data || benefitsRes?.data || []);
        const leave = leaveRes?.data?.data || leaveRes?.data || null;
        setLeaveSummary(leave);
        // Prefer per-record deductions; if empty but totals exist, fallback to employee active assignments
        let rawDeductions = deductionsRes?.data?.data || deductionsRes?.data || [];
        if ((!rawDeductions || rawDeductions.length === 0) && Number((record as any).total_deductions || 0) > 0) {
          const assignmentsRes = await api.deductions.getEmployeeDeductions((record as any).user_id).catch(() => ({ data: { data: [] } }));
          const assignments = assignmentsRes?.data?.data || assignmentsRes?.data || [];
          // Map employee assignments to deduction-like items
          rawDeductions = (Array.isArray(assignments) ? assignments : []).map((a: any) => ({
            deduction_name: a.deduction_type_name || a.name || 'Deduction',
            deduction_amount: a.monthly_deduction || a.amount || 0,
          }));
        }
        setDeductions(Array.isArray(rawDeductions) ? rawDeductions : []);
      } catch (e: any) {
        if (!mounted) return;
        setError('Failed to load paystub details');
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    fetchBreakdown();
    return () => {
      mounted = false;
    };
  }, [record.id]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-textPrimary">Paystub Details</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={onCancel}
            className="p-1"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : error ? (
          <div className="text-center text-red-600 py-6 text-sm">{error}</div>
        ) : (
          <div className="space-y-5">
            {/* Header */}
            <div className="flex items-start justify-between">
              <div>
                <h4 className="text-xl font-bold text-textPrimary">TITO HR Management</h4>
                <p className="text-sm text-textSecondary">Paystub</p>
              </div>
              <div className="text-right text-sm">
                <div className="text-textSecondary">Pay Period</div>
                <div className="font-medium">{(record as any).period_name || 'N/A'}</div>
              </div>
            </div>

            {/* Employee + Summary meta */}
            <div className="border rounded-lg">
              <div className="grid grid-cols-2 gap-4 p-4 text-sm">
                <div>
                  <div className="text-textSecondary">Employee</div>
                  <div className="font-medium">{record.employee_name}</div>
                </div>
                <div>
                  <div className="text-textSecondary">Employee ID</div>
                  <div className="font-medium">{record.employee_id_number}</div>
                </div>
                <div>
                  <div className="text-textSecondary">Department</div>
                  <div className="font-medium">{record.department_name}</div>
                </div>
                <div>
                  <div className="text-textSecondary">Pay Date</div>
                  <div className="font-medium">{new Date().toLocaleDateString()}</div>
                </div>
              </div>
            </div>

            {/* Salary Details */}
            <div className="border rounded-lg">
              <div className="bg-gray-50 px-4 py-2 font-semibold">Salary Details</div>
              <div className="p-4 text-sm">
                <div className="flex items-center justify-between py-1">
                  <span>Monthly Salary</span>
                  <span className="font-medium">{formatCurrency(record.monthly_salary as any)}</span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span>Total Work Hours</span>
                  <span className="font-medium">{Number((record as any).total_worked_hours || record.total_hours || 0).toFixed(2)} hrs</span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span>Overtime Hours</span>
                  <span className="font-medium">{Number((record as any).total_overtime_hours || 0).toFixed(2)} hrs</span>
                </div>
                <div className="border-t mt-2 pt-2 flex items-center justify-between py-1">
                  <span>Gross Pay</span>
                  <span className="font-semibold">{formatCurrency(record.gross_pay as any)}</span>
                </div>
              </div>
            </div>

            {/* Benefits vs Deductions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Benefits */}
              <div className="border rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-4 py-2 font-semibold">Benefits</div>
                <div className="p-2 text-sm">
                  {benefits && benefits.length > 0 ? (
                    benefits.map((b: any, idx: number) => {
                      const name = b.benefit_name || b.name || b.benefit_type_name || 'Benefit';
                      const amount = Number(b.benefit_amount || b.amount || 0);
                      return (
                        <div key={idx} className="flex items-center justify-between px-2 py-2">
                          <span>{name}</span>
                          <span className="font-medium">+{formatCurrency(amount)}</span>
                        </div>
                      );
                    })
                  ) : Number(record.total_benefits || 0) > 0 ? (
                    <div className="flex items-center justify-between px-2 py-2">
                      <span>Non-itemized benefits</span>
                      <span className="font-medium">+{formatCurrency(record.total_benefits as any)}</span>
                    </div>
                  ) : (
                    <div className="px-2 py-2 text-textSecondary">No benefits</div>
                  )}
                  <div className="border-t mt-1 pt-2 flex items-center justify-between px-2 py-2 font-semibold">
                    <span>Total Benefits</span>
                    <span>+{formatCurrency(record.total_benefits as any)}</span>
                  </div>
                </div>
              </div>

              {/* Deductions */}
              <div className="border rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-4 py-2 font-semibold">Deductions</div>
                <div className="p-2 text-sm">
                  {deductions && deductions.length > 0 ? (
                    deductions.map((d: any, idx: number) => {
                      const name = d.deduction_name || d.name || d.deduction_type_name || 'Deduction';
                      const amount = Number(d.deduction_amount || d.amount || d.monthly_deduction || 0);
                      return (
                        <div key={idx} className="flex items-center justify-between px-2 py-2">
                          <span>{name}</span>
                          <span className="font-medium">-{formatCurrency(amount)}</span>
                        </div>
                      );
                    })
                  ) : Number(record.total_deductions || 0) > 0 ? (
                    <div className="flex items-center justify-between px-2 py-2">
                      <span>Non-itemized deductions</span>
                      <span className="font-medium">-{formatCurrency(record.total_deductions as any)}</span>
                    </div>
                  ) : (
                    <div className="px-2 py-2 text-textSecondary">No deductions</div>
                  )}
                  <div className="border-t mt-1 pt-2 flex items-center justify-between px-2 py-2 font-semibold">
                    <span>Total Deductions</span>
                    <span>-{formatCurrency(record.total_deductions as any)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Summary */}
            <div className="border rounded-lg p-4 text-sm">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <div className="text-textSecondary">Gross Pay</div>
                  <div className="font-semibold">{formatCurrency(record.gross_pay as any)}</div>
                </div>
                <div>
                  <div className="text-textSecondary">Benefits</div>
                  <div className="font-semibold">+{formatCurrency(record.total_benefits as any)}</div>
                </div>
                <div>
                  <div className="text-textSecondary">Deductions</div>
                  <div className="font-semibold">-{formatCurrency(record.total_deductions as any)}</div>
                </div>
                <div>
                  <div className="text-textSecondary">Net Pay</div>
                  <div className="text-xl font-bold text-primary">{formatCurrency(record.net_pay as any)}</div>
                </div>
              </div>
              {leaveSummary && (
                <div className="mt-4 border-t pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-textSecondary">Total Leave Days (this period)</span>
                    <span className="font-semibold">{leaveSummary.total_leave_days}</span>
                  </div>
                  {Array.isArray(leaveSummary.breakdown) && leaveSummary.breakdown.length > 0 && (
                    <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2">
                      {leaveSummary.breakdown.map((item: any, idx: number) => (
                        <div key={idx} className="flex items-center justify-between text-xs bg-gray-50 px-2 py-1 rounded">
                          <span className="text-textSecondary">{item.leave_type_name}</span>
                          <span className="font-medium">{item.days} day{item.days === 1 ? '' : 's'}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <Button variant="outline" onClick={onCancel}>Close</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};