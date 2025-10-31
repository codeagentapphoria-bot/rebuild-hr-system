import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Calendar, Clock, Users, TrendingUp, TrendingDown, Building, X, ArrowUpDown } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { api } from '../../services/api';
import type { AttendanceRecord, Employee, Department } from '../../types';

export const DepartmentAttendance: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<'employee' | 'totalHours' | 'expectedHours' | 'deviation' | 'absentDays' | 'attendanceRate'>('deviation');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [analyticsRows, setAnalyticsRows] = useState<Array<any>>([]);

  // Fetch department attendance
  const { data: attendance, isLoading, error } = useQuery({
    queryKey: ['department-attendance', dateFilter],
    queryFn: () => api.departmentHead.getDepartmentAttendance({ date: dateFilter }),
    select: (response) => response.data,
  });

  // Fetch employees for assignment
  const { data: employees } = useQuery({
    queryKey: ['department-employees'],
    queryFn: () => api.departmentHead.getDepartmentEmployees(),
  });

  // Fetch departments
  const { data: departments } = useQuery({
    queryKey: ['departments'],
    queryFn: () => api.departments.getAll(),
  });

  // Filter attendance records
  const filteredAttendance = attendance?.data?.filter((record: any) => {
    const employee = employees?.data?.data?.find((emp: Employee) => emp.id === record.user_id);
    if (!employee) return false;
    
    const matchesSearch = 
      (employee.first_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (employee.last_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (employee.email?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (employee.employee_id?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || record.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  }) || [];

  const getEmployeeName = (userId: string) => {
    const employee = employees?.data?.data?.find((emp: Employee) => emp.id === userId);
    return employee ? employee.full_name : 'Unknown Employee';
  };

  const getDepartmentName = (userId: string) => {
    const employee = employees?.data?.data?.find((emp: Employee) => emp.id === userId);
    const department = departments?.data?.data?.find((dept: Department) => dept.id === employee?.department_id);
    return department?.name || 'No Department';
  };

  const formatTime = (timeString?: string) => {
    if (!timeString) return 'N/A';
    try {
      return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch (error) {
      return timeString;
    }
  };

  const calculateHours = (record: any) => {
    // First check if total_hours_worked is already calculated
    if (record.total_hours_worked !== undefined && record.total_hours_worked !== null && record.total_hours_worked > 0) {
      const hours = typeof record.total_hours_worked === 'string' ? parseFloat(record.total_hours_worked) : record.total_hours_worked;
      return `${hours.toFixed(1)} hrs`;
    }
    
    // If not, calculate from session hours
    if (record.morning_hours_worked !== undefined || record.afternoon_hours_worked !== undefined) {
      const morning = typeof record.morning_hours_worked === 'string' ? parseFloat(record.morning_hours_worked) : (record.morning_hours_worked || 0);
      const afternoon = typeof record.afternoon_hours_worked === 'string' ? parseFloat(record.afternoon_hours_worked) : (record.afternoon_hours_worked || 0);
      const total = morning + afternoon;
      return total > 0 ? `${total.toFixed(1)} hrs` : 'In Progress';
    }
    
    // Fallback to legacy total_hours
    if (record.total_hours !== undefined && record.total_hours !== null) {
      const hours = typeof record.total_hours === 'string' ? parseFloat(record.total_hours) : record.total_hours;
      return `${hours.toFixed(1)} hrs`;
    }
    
    return 'In Progress';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'present':
        return 'bg-green-100 text-green-800';
      case 'late':
        return 'bg-yellow-100 text-yellow-800';
      case 'absent':
        return 'bg-red-100 text-red-800';
      case 'half_day':
        return 'bg-orange-100 text-orange-800';
      case 'on_leave':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Compute analytics over a date range (last 14 days by default)
  const fetchAnalytics = async (days = 14) => {
    try {
      setAnalyticsLoading(true);
      setAnalyticsError(null);
      const dates: string[] = [];
      const end = new Date(dateFilter);
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(end);
        d.setDate(end.getDate() - i);
        dates.push(d.toISOString().split('T')[0]);
      }
      const responses = await Promise.all(
        dates.map((d) => api.departmentHead.getDepartmentAttendance({ date: d }).catch(() => ({ data: { data: [] } })))
      );
      const byUser: Record<string, { name: string; daysPresent: number; daysAbsent: number; totalHours: number; hoursSeries: number[] }>
        = {} as any;
      const empList: Employee[] = employees?.data?.data || [];

      responses.forEach((res, idx) => {
        const records = res?.data?.data || res?.data || [];
        const dateStr = dates[idx];
        // Build a quick map of records by user for the day
        const mapForDay: Record<string, any> = {};
        records.forEach((r: any) => { mapForDay[r.user_id] = r; });
        // Consider only employees present in department list
        empList.forEach((emp) => {
          const r = mapForDay[emp.id];
          const status = r?.status || 'absent';
          const hours = (() => {
            if (!r) return 0;
            if (r.total_hours_worked !== undefined && r.total_hours_worked !== null) return Number(r.total_hours_worked || 0);
            const morning = Number(r.morning_hours_worked || 0);
            const afternoon = Number(r.afternoon_hours_worked || 0);
            const total = morning + afternoon;
            if (total > 0) return total;
            if (r.total_hours !== undefined && r.total_hours !== null) return Number(r.total_hours || 0);
            return 0;
          })();
          if (!byUser[emp.id]) {
            byUser[emp.id] = { name: emp.full_name, daysPresent: 0, daysAbsent: 0, totalHours: 0, hoursSeries: [] };
          }
          byUser[emp.id].totalHours += hours;
          byUser[emp.id].hoursSeries.push(hours);
          if (status === 'present' || hours > 0) byUser[emp.id].daysPresent += 1; else byUser[emp.id].daysAbsent += 1;
        });
      });

      const rows = Object.entries(byUser).map(([userId, agg]) => {
        const expectedHours = agg.hoursSeries.length * 8; // 8 hours expected per day
        const deviation = expectedHours - agg.totalHours;
        const attendanceRate = agg.hoursSeries.length > 0 ? Math.round((agg.daysPresent / agg.hoursSeries.length) * 100) : 0;
        return { userId, employee: agg.name, totalHours: agg.totalHours, expectedHours, deviation, absentDays: agg.daysAbsent, attendanceRate, hoursSeries: agg.hoursSeries };
      });

      setAnalyticsRows(rows);
    } catch (e: any) {
      setAnalyticsError('Failed to compute analytics');
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const sortedAnalytics = [...analyticsRows].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1;
    if (sortKey === 'employee') return a.employee.localeCompare(b.employee) * dir;
    return ((a as any)[sortKey] - (b as any)[sortKey]) * dir;
  });

  const toggleSort = (key: typeof sortKey) => {
    if (sortKey === key) setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
  };

  const Sparkline: React.FC<{ data: number[] }> = ({ data }) => {
    const max = Math.max(8, ...data, 1);
    const points = data.map((v, i) => `${(i / Math.max(data.length - 1, 1)) * 100},${100 - (v / max) * 100}`).join(' ');
    return (
      <svg viewBox="0 0 100 100" className="w-24 h-6">
        <polyline fill="none" stroke="#3b82f6" strokeWidth="2" points={points} />
      </svg>
    );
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
      <Alert variant="error" title="Error Loading Attendance">
        Failed to load department attendance. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">Department Attendance</h1>
          <p className="text-textSecondary">View and manage department attendance</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="flex items-center gap-2"
            onClick={async () => {
              setShowAnalytics(true);
              await fetchAnalytics(14);
            }}
          >
            <TrendingUp className="h-4 w-4" />
            Analytics
          </Button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 rounded-md bg-green-100 text-green-600">
              <Users className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Present</p>
              <p className="text-2xl font-bold text-textPrimary">
                {attendance?.stats?.present || 0}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 rounded-md bg-yellow-100 text-yellow-600">
              <Clock className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Late</p>
              <p className="text-2xl font-bold text-textPrimary">
                {attendance?.stats?.late || 0}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 rounded-md bg-red-100 text-red-600">
              <Calendar className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Absent</p>
              <p className="text-2xl font-bold text-textPrimary">
                {attendance?.stats?.absent || 0}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 rounded-md bg-blue-100 text-blue-600">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Attendance Rate</p>
              <p className="text-2xl font-bold text-textPrimary">
                {attendance?.stats?.attendanceRate || 0}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search employees..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-textSecondary" />}
          />
        </div>
        <div className="w-48">
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            leftIcon={<Calendar className="h-4 w-4 text-textSecondary" />}
          />
        </div>
        <div className="w-48">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="all">All Status</option>
            <option value="present">Present</option>
            <option value="late">Late</option>
            <option value="absent">Absent</option>
            <option value="half_day">Half Day</option>
            <option value="on_leave">On Leave</option>
          </select>
        </div>
      </div>

      {/* Attendance Records */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-textPrimary">
            Attendance Records ({filteredAttendance.length})
          </h3>
        </div>
        
        {filteredAttendance.length === 0 ? (
          <div className="p-8 text-center">
            <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-textSecondary">
              No attendance records found for the selected date.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredAttendance.map((record: any) => (
              <div key={record.id} className="p-6 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                      <Users className="h-6 w-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-lg font-semibold text-textPrimary">
                        {getEmployeeName(record.user_id)}
                      </h4>
                      <div className="flex items-center gap-4 mt-1 text-sm text-textSecondary">
                        <span className="flex items-center gap-1">
                          <Building className="h-4 w-4" />
                          {getDepartmentName(record.user_id)}
                        </span>
                        <span>Date: {new Date(record.date).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-4 w-2/3">
                    {/* Morning Session */}
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-textSecondary uppercase tracking-wide">Morning Session</p>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-textSecondary w-16">Clock In:</span>
                          <span className="font-semibold text-sm text-textPrimary">
                            {record.morning_login_time ? formatTime(record.morning_login_time) : '-'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-textSecondary w-16">Clock Out:</span>
                          <span className="font-semibold text-sm text-textPrimary">
                            {record.morning_logout_time ? formatTime(record.morning_logout_time) : '-'}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Afternoon Session */}
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-textSecondary uppercase tracking-wide">Afternoon Session</p>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-textSecondary w-16">Clock In:</span>
                          <span className="font-semibold text-sm text-textPrimary">
                            {record.afternoon_login_time ? formatTime(record.afternoon_login_time) : '-'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-textSecondary w-16">Clock Out:</span>
                          <span className="font-semibold text-sm text-textPrimary">
                            {record.afternoon_logout_time ? formatTime(record.afternoon_logout_time) : '-'}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Total Hours */}
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-textSecondary uppercase tracking-wide">Total Hours</p>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-textSecondary w-16">Worked:</span>
                          <span className="font-semibold text-sm text-textPrimary">
                            {calculateHours(record)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-textSecondary w-16">Status:</span>
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                            record.status === 'present' ? 'bg-green-100 text-green-800' :
                            record.status === 'late' ? 'bg-yellow-100 text-yellow-800' :
                            record.status === 'half_day' ? 'bg-blue-100 text-blue-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {record.status || 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Session Status Indicator */}
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-textSecondary uppercase tracking-wide">Session Status</p>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${
                            record.morning_login_time && record.morning_logout_time ? 'bg-green-500' :
                            record.morning_login_time ? 'bg-yellow-500' : 'bg-gray-300'
                          }`}></span>
                          <span className="text-xs text-textSecondary">Morning</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${
                            record.afternoon_login_time && record.afternoon_logout_time ? 'bg-green-500' :
                            record.afternoon_login_time ? 'bg-yellow-500' : 'bg-gray-300'
                          }`}></span>
                          <span className="text-xs text-textSecondary">Afternoon</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Analytics Modal */}
      {showAnalytics && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-textPrimary">Attendance Analytics (Last 14 days)</h2>
                <p className="text-sm text-textSecondary">Monitor total hours, absences, and deviations from expected attendance</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setShowAnalytics(false)} className="flex items-center gap-2">
                <X className="h-4 w-4" />
                Close
              </Button>
            </div>

            {analyticsLoading ? (
              <div className="p-8 flex items-center justify-center"><LoadingSpinner size="lg" /></div>
            ) : analyticsError ? (
              <div className="p-6"><Alert variant="error" title="Analytics Error">{analyticsError}</Alert></div>
            ) : (
              <div className="p-6 space-y-6">
                {/* KPI Tiles */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {(() => {
                    const totalHours = analyticsRows.reduce((s, r) => s + (r.totalHours || 0), 0);
                    const expectedHours = analyticsRows.reduce((s, r) => s + (r.expectedHours || 0), 0);
                    const totalAbsent = analyticsRows.reduce((s, r) => s + (r.absentDays || 0), 0);
                    const avgRate = analyticsRows.length ? Math.round(analyticsRows.reduce((s, r) => s + (r.attendanceRate || 0), 0) / analyticsRows.length) : 0;
                    return (
                      <>
                        <div className="bg-white p-4 rounded-lg border"><div className="text-sm text-textSecondary">Total Hours</div><div className="text-2xl font-bold text-textPrimary">{totalHours.toFixed(1)} hrs</div></div>
                        <div className="bg-white p-4 rounded-lg border"><div className="text-sm text-textSecondary">Expected Hours</div><div className="text-2xl font-bold text-textPrimary">{expectedHours.toFixed(1)} hrs</div></div>
                        <div className="bg-white p-4 rounded-lg border"><div className="text-sm text-textSecondary">Absent Days</div><div className="text-2xl font-bold text-textPrimary">{totalAbsent}</div></div>
                        <div className="bg-white p-4 rounded-lg border"><div className="text-sm text-textSecondary">Avg Attendance Rate</div><div className="text-2xl font-bold text-textPrimary">{avgRate}%</div></div>
                      </>
                    );
                  })()}
                </div>

                {/* Sortable table */}
                <div className="bg-white rounded-lg border overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        {[
                          ['Employee', 'employee'],
                          ['Total Hours', 'totalHours'],
                          ['Expected Hours', 'expectedHours'],
                          ['Deviation', 'deviation'],
                          ['Absent Days', 'absentDays'],
                          ['Attendance Rate', 'attendanceRate'],
                          ['Trend', 'trend']
                        ].map(([label, key]) => (
                          <th key={key} className="px-4 py-2 text-left font-semibold text-textSecondary uppercase tracking-wide">
                            <button
                              type="button"
                              className="flex items-center gap-1 hover:text-textPrimary"
                              onClick={() => key !== 'trend' && toggleSort(key as any)}
                            >
                              <span>{label}</span>
                              {key !== 'trend' && <ArrowUpDown className="h-3 w-3" />}
                            </button>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sortedAnalytics.map((row) => {
                        const underperform = row.deviation > 8 || row.attendanceRate < 90; // more than 1 day missing or <90%
                        return (
                          <tr key={row.userId} className={underperform ? 'bg-red-50' : ''}>
                            <td className="px-4 py-2 font-medium text-textPrimary">{row.employee}</td>
                            <td className="px-4 py-2 tabular-nums">{row.totalHours.toFixed(1)} hrs</td>
                            <td className="px-4 py-2 tabular-nums">{row.expectedHours.toFixed(1)} hrs</td>
                            <td className={`px-4 py-2 tabular-nums ${row.deviation > 0 ? 'text-red-600' : 'text-green-600'}`}>{row.deviation.toFixed(1)} hrs</td>
                            <td className="px-4 py-2 tabular-nums">{row.absentDays}</td>
                            <td className={`px-4 py-2 tabular-nums ${row.attendanceRate < 90 ? 'text-red-600' : 'text-green-600'}`}>{row.attendanceRate}%</td>
                            <td className="px-4 py-2"><Sparkline data={row.hoursSeries} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Underperformers callout */}
                <div className="bg-white p-4 rounded-lg border">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingDown className="h-4 w-4 text-red-600" />
                    <span className="font-semibold text-textPrimary">Underperforming Employees</span>
                  </div>
                  <div className="text-sm text-textSecondary">
                    Employees highlighted in red exhibit a deviation greater than 8 hours or an attendance rate below 90% over the selected window.
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
