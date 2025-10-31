import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Download, Clock, Users, Building, Calendar, X, Camera, RefreshCw, TrendingUp, TrendingDown, ArrowUpDown } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { api } from '../../services/api';
import { getAssetUrl } from '../../utils/server-urls';
import type { AttendanceRecord, Employee, Department } from '../../types';

export const AttendanceManagement: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<'employee' | 'totalHours' | 'expectedHours' | 'deviation' | 'absentDays' | 'attendanceRate'>('deviation');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [analyticsRows, setAnalyticsRows] = useState<Array<any>>([]);

  // Fetch attendance records
  const { data: attendanceRecords, isLoading, error, refetch } = useQuery({
    queryKey: ['attendance', selectedDate, selectedDepartment],
    queryFn: async () => {
      const response = await api.attendance.getRecords({ 
        date: selectedDate, 
        department_id: selectedDepartment 
      });
      return response;
    },
  });

  // Fetch employees for assignment
  const { data: employees } = useQuery({
    queryKey: ['employees'],
    queryFn: () => api.employees.getAll(),
  });

  // Fetch departments
  const { data: departments } = useQuery({
    queryKey: ['departments'],
    queryFn: () => api.departments.getAll(),
  });

  // Handle row click to show details
  const handleRowClick = (record: AttendanceRecord) => {
    setSelectedRecord(record);
    setShowDetailsModal(true);
  };

  // Close modal
  const handleCloseModal = () => {
    setShowDetailsModal(false);
    setSelectedRecord(null);
  };



  // Filter records based on search term
  const filteredRecords = attendanceRecords?.data?.data?.filter((record: AttendanceRecord) => {
    const employee = employees?.data?.data?.find((emp: Employee) => emp.id === record.user_id);
    if (!employee) return false;
    
    const matchesSearch = 
      (employee.full_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (employee.email?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (employee.employee_id?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    
    return matchesSearch;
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

  const calculateHours = (record: AttendanceRecord) => {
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

  // Compute analytics over a date range (last 14 days by default)
  const fetchAnalytics = async (days = 14) => {
    try {
      setAnalyticsLoading(true);
      setAnalyticsError(null);
      const dates: string[] = [];
      const end = new Date(selectedDate);
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(end);
        d.setDate(end.getDate() - i);
        dates.push(d.toISOString().split('T')[0]);
      }
      
      // Fetch attendance for all dates (optionally filtered by department)
      const responses = await Promise.all(
        dates.map((d) => 
          api.attendance.getRecords({ 
            date: d, 
            department_id: selectedDepartment || undefined 
          }).catch(() => ({ data: { data: [] } }))
        )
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
        // Consider only employees present in employee list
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
        Failed to load attendance records. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">Attendance Management</h1>
          <p className="text-textSecondary">View and monitor employee attendance records</p>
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
          <Button
            onClick={() => refetch()}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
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
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            leftIcon={<Calendar className="h-4 w-4 text-textSecondary" />}
          />
        </div>
        <div className="w-64">
          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="">All Departments</option>
            {departments?.data?.data?.map((dept: Department) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>
        <Button variant="outline" className="flex items-center gap-2">
          <Download className="h-4 w-4" />
          Export
        </Button>
      </div>

      {/* Attendance Records */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-textPrimary">
            Attendance Records ({filteredRecords.length})
          </h3>
        </div>
        
        {filteredRecords.length === 0 ? (
          <div className="p-8 text-center">
            <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-textSecondary">
              No attendance records found for the selected date.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredRecords.map((record: AttendanceRecord) => (
              <div 
                key={record.id} 
                className="p-6 hover:bg-gray-50 cursor-pointer transition-colors duration-200"
                onClick={() => handleRowClick(record)}
              >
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

      {/* Attendance Details Modal */}
      {showDetailsModal && selectedRecord && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h3 className="text-xl font-semibold text-textPrimary">Attendance Details</h3>
                <p className="text-textSecondary">
                  {getEmployeeName(selectedRecord.user_id)} - {new Date(selectedRecord.date).toLocaleDateString()}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCloseModal}
                className="p-2"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="p-6 space-y-6">
              {/* Employee Information */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-textPrimary mb-3">Employee Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-textSecondary">Employee Name</p>
                    <p className="font-semibold text-textPrimary">{getEmployeeName(selectedRecord.user_id)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Department</p>
                    <p className="font-semibold text-textPrimary">{getDepartmentName(selectedRecord.user_id)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Date</p>
                    <p className="font-semibold text-textPrimary">{new Date(selectedRecord.date).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Status</p>
                    <span className={`inline-block px-2 py-1 rounded text-xs font-semibold ${
                      selectedRecord.status === 'present' ? 'bg-green-100 text-green-800' :
                      selectedRecord.status === 'late' ? 'bg-yellow-100 text-yellow-800' :
                      selectedRecord.status === 'half_day' ? 'bg-blue-100 text-blue-800' :
                      selectedRecord.status === 'absent' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {selectedRecord.status || 'N/A'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Morning Session Details */}
              <div className="bg-blue-50 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-textPrimary mb-3 flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Morning Session
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-textSecondary">Clock In Time</p>
                    <p className="font-semibold text-textPrimary">
                      {selectedRecord.morning_login_time ? formatTime(selectedRecord.morning_login_time) : 'Not recorded'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Clock Out Time</p>
                    <p className="font-semibold text-textPrimary">
                      {selectedRecord.morning_logout_time ? formatTime(selectedRecord.morning_logout_time) : 'Not recorded'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Hours Worked</p>
                    <p className="font-semibold text-textPrimary">
                      {selectedRecord.morning_hours_worked || 0} hours
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Late Deduction</p>
                    <p className="font-semibold text-textPrimary">
                      {selectedRecord.morning_late_deduction_hours || 0} hours
                    </p>
                  </div>
                </div>
              </div>

              {/* Afternoon Session Details */}
              <div className="bg-green-50 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-textPrimary mb-3 flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Afternoon Session
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-textSecondary">Clock In Time</p>
                    <p className="font-semibold text-textPrimary">
                      {selectedRecord.afternoon_login_time ? formatTime(selectedRecord.afternoon_login_time) : 'Not recorded'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Clock Out Time</p>
                    <p className="font-semibold text-textPrimary">
                      {selectedRecord.afternoon_logout_time ? formatTime(selectedRecord.afternoon_logout_time) : 'Not recorded'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Hours Worked</p>
                    <p className="font-semibold text-textPrimary">
                      {selectedRecord.afternoon_hours_worked || 0} hours
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Late Deduction</p>
                    <p className="font-semibold text-textPrimary">
                      {selectedRecord.afternoon_late_deduction_hours || 0} hours                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        
                    </p>
                  </div>
                </div>
              </div>

              {/* Daily Summary */}
              <div className="bg-purple-50 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-textPrimary mb-3">Daily Summary</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-textSecondary">Total Hours Worked</p>
                    <p className="font-semibold text-textPrimary text-lg">
                      {selectedRecord.total_hours_worked || 0} hours
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Total Late Deduction</p>
                    <p className="font-semibold text-textPrimary text-lg">
                      {selectedRecord.total_late_deduction_hours || 0} hours
                    </p>
                  </div>
                </div>
              </div>

              {/* Additional Information */}
              {selectedRecord.notes && (
                <div className="bg-yellow-50 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-textPrimary mb-3">Additional Information</h4>
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-textSecondary">Notes</p>
                      <p className="font-semibold text-textPrimary">{selectedRecord.notes}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Captured Images */}
              {(selectedRecord.morning_login_captured_image || 
                selectedRecord.morning_logout_captured_image || 
                selectedRecord.afternoon_login_captured_image || 
                selectedRecord.afternoon_logout_captured_image) && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-textPrimary mb-3 flex items-center gap-2">
                    <Camera className="h-5 w-5" />
                    Captured Images
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Morning Login Image */}
                    {selectedRecord.morning_login_captured_image && (
                      <div className="bg-white rounded-lg p-3">
                        <h5 className="text-sm font-medium text-textPrimary mb-2">Morning Clock In</h5>
                        <img
                          src={getAssetUrl(selectedRecord.morning_login_captured_image)}
                          alt="Morning clock in capture"
                          className="w-full h-48 object-cover rounded-lg shadow-sm"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      </div>
                    )}
                    
                    {/* Morning Logout Image */}
                    {selectedRecord.morning_logout_captured_image && (
                      <div className="bg-white rounded-lg p-3">
                        <h5 className="text-sm font-medium text-textPrimary mb-2">Morning Clock Out</h5>
                        <img
                          src={getAssetUrl(selectedRecord.morning_logout_captured_image)}
                          alt="Morning clock out capture"
                          className="w-full h-48 object-cover rounded-lg shadow-sm"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      </div>
                    )}
                    
                    {/* Afternoon Login Image */}
                    {selectedRecord.afternoon_login_captured_image && (
                      <div className="bg-white rounded-lg p-3">
                        <h5 className="text-sm font-medium text-textPrimary mb-2">Afternoon Clock In</h5>
                        <img
                          src={getAssetUrl(selectedRecord.afternoon_login_captured_image)}
                          alt="Afternoon clock in capture"
                          className="w-full h-48 object-cover rounded-lg shadow-sm"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      </div>
                    )}
                    
                    {/* Afternoon Logout Image */}
                    {selectedRecord.afternoon_logout_captured_image && (
                      <div className="bg-white rounded-lg p-3">
                        <h5 className="text-sm font-medium text-textPrimary mb-2">Afternoon Clock Out</h5>
                        <img
                          src={getAssetUrl(selectedRecord.afternoon_logout_captured_image)}
                          alt="Afternoon clock out capture"
                          className="w-full h-48 object-cover rounded-lg shadow-sm"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end p-6 border-t border-gray-200">
              <Button onClick={handleCloseModal}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Analytics Modal */}
      {showAnalytics && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-textPrimary">Attendance Analytics (Last 14 days)</h2>
                <p className="text-sm text-textSecondary">Monitor total hours, absences, and deviations from expected attendance{selectedDepartment ? ` - ${departments?.data?.data?.find((d: Department) => d.id === selectedDepartment)?.name || ''}` : ' - All Employees'}</p>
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
