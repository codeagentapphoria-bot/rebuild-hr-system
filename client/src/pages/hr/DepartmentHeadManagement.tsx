import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Edit, Trash2, Building, Crown, Upload } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { DepartmentHeadForm } from '../../components/forms/DepartmentHeadForm';
import { DepartmentHeadBulkImport } from '../../components/forms/DepartmentHeadBulkImport';
import { api } from '../../services/api';
import type { DepartmentHead, Department } from '../../types';

export const DepartmentHeadManagement: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkImportError, setBulkImportError] = useState<{ message: string; errors?: any[] } | null>(null);
  const [editingDepartmentHead, setEditingDepartmentHead] = useState<DepartmentHead | undefined>(undefined);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleteType, setDeleteType] = useState<'soft' | 'hard' | null>(null);
  const queryClient = useQueryClient();

  // Fetch department heads
  const { data: departmentHeads, isLoading, error } = useQuery({
    queryKey: ['department-heads'],
    queryFn: () => api.departmentHeads.getAll(),
  });

  // Fetch departments for assignment
  const { data: departments } = useQuery({
    queryKey: ['departments'],
    queryFn: () => api.departments.getAll(),
  });

  // Create department head mutation
  const createMutation = useMutation({
    mutationFn: (data: any) => api.departmentHeads.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-heads'] });
      setShowForm(false);
    },
    onError: (error: any) => {
      console.error('Department head creation error:', error);
    },
  });

  // Update department head mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      api.departmentHeads.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-heads'] });
      setEditingDepartmentHead(undefined);
    },
  });

  // Soft delete department head mutation
  const softDeleteMutation = useMutation({
    mutationFn: (id: string) => {
      console.log('Attempting to soft delete department head with ID:', id);
      return api.departmentHeads.delete(id);
    },
    onSuccess: () => {
      console.log('Department head soft deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['department-heads'] });
      setDeleteConfirm(null);
      setDeleteType(null);
    },
    onError: (error: any) => {
      console.error('Department head soft deletion error:', error);
      console.error('Error response:', error.response?.data);
    },
  });

  // Hard delete department head mutation
  const hardDeleteMutation = useMutation({
    mutationFn: (id: string) => {
      console.log('Attempting to hard delete department head with ID:', id);
      return api.departmentHeads.hardDelete(id);
    },
    onSuccess: () => {
      console.log('Department head hard deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['department-heads'] });
      setDeleteConfirm(null);
      setDeleteType(null);
    },
    onError: (error: any) => {
      console.error('Department head hard deletion error:', error);
      console.error('Error response:', error.response?.data);
    },
  });

  // Reactivate department head mutation
  const reactivateMutation = useMutation({
    mutationFn: (id: string) => {
      console.log('Attempting to reactivate department head with ID:', id);
      return api.departmentHeads.reactivate(id);
    },
    onSuccess: () => {
      console.log('Department head reactivated successfully');
      queryClient.invalidateQueries({ queryKey: ['department-heads'] });
    },
    onError: (error: any) => {
      console.error('Department head reactivation error:', error);
      console.error('Error response:', error.response?.data);
    },
  });

  // Filter department heads based on search term
  const filteredDepartmentHeads = departmentHeads?.data?.data?.filter((dh: DepartmentHead) =>
    (dh.full_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (dh.email?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (dh.position?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  ) || [];

  // Calculate active/inactive counts
  const activeDepartmentHeads = filteredDepartmentHeads.filter((dh: DepartmentHead) => dh.is_active);
  const inactiveDepartmentHeads = filteredDepartmentHeads.filter((dh: DepartmentHead) => !dh.is_active);

  const handleCreate = (data: any) => {
    createMutation.mutate(data);
  };

  const handleUpdate = (data: any) => {
    if (editingDepartmentHead) {
      updateMutation.mutate({ id: editingDepartmentHead.id, data });
    }
  };


  const getDepartmentName = (departmentId: string) => {
    const department = departments?.data?.data?.find((dept: Department) => dept.id === departmentId);
    return department?.name || 'No Department';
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
      <Alert variant="error" title="Error Loading Department Heads">
        Failed to load department heads. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">Department Head Management</h1>
          <p className="text-textSecondary">Manage department heads and their assignments</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setShowBulkImport(true)}
            className="flex items-center gap-2"
          >
            <Upload className="h-4 w-4" />
            Bulk Import
          </Button>
          <Button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Department Head
          </Button>
        </div>
      </div>

      {bulkImportError && (
        <Alert variant="error" title="Bulk Import Failed">
          <div className="space-y-2">
            <div>{bulkImportError.message}</div>
            {Array.isArray(bulkImportError.errors) && bulkImportError.errors.length > 0 && (
              <div>
                <div className="text-sm font-medium text-textPrimary mb-1">Top errors</div>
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
                        {bulkImportError.errors.slice(0, 5).map((e: any, idx: number) => (
                          <tr key={idx}>
                            <td className="px-3 py-2 text-sm text-textPrimary">{e.row}</td>
                            <td className="px-3 py-2 text-sm text-textPrimary">{e.email || '-'}</td>
                            <td className="px-3 py-2 text-sm text-textPrimary">{e.error || e.warning}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {bulkImportError.errors.length > 5 && (
                    <div className="px-3 py-2 bg-gray-50 text-sm text-textSecondary text-center">
                      ... and {bulkImportError.errors.length - 5} more errors
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </Alert>
      )}

      {/* Search and Filters */}
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search department heads..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-textSecondary" />}
          />
        </div>
      </div>

      {/* Department Heads List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <div>
            <h3 className="text-lg font-semibold text-textPrimary">
              Department Heads ({filteredDepartmentHeads.length})
            </h3>
            <div className="flex items-center gap-4 mt-1 text-sm text-textSecondary">
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                Active: {activeDepartmentHeads.length}
              </span>
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                Inactive: {inactiveDepartmentHeads.length}
              </span>
            </div>
          </div>
        </div>
        
        {filteredDepartmentHeads.length === 0 ? (
            <div className="text-center py-8">
              <Crown className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Department Heads</h3>
              <p className="text-gray-500 mb-4">
                Get started by creating your first department head.
              </p>
              <Button onClick={() => setShowForm(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Department Head
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredDepartmentHeads.map((dh: DepartmentHead) => (
                <div key={dh.id} className={`p-6 hover:bg-gray-50 ${!dh.is_active ? 'bg-gray-100 opacity-75' : ''}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${dh.is_active ? 'bg-primary' : 'bg-gray-400'}`}>
                          <Crown className="h-5 w-5 text-white" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className={`text-lg font-semibold ${dh.is_active ? 'text-textPrimary' : 'text-gray-500'}`}>
                              {dh.full_name}
                            </h4>
                            {!dh.is_active && (
                              <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">
                                Inactive
                              </span>
                            )}
                          </div>
                          <p className={`${dh.is_active ? 'text-textSecondary' : 'text-gray-400'}`}>{dh.email}</p>
                          <div className="flex items-center gap-4 mt-1 text-sm text-textSecondary">
                            <span>{dh.position}</span>
                            <span className="flex items-center gap-1">
                              <Building className="h-4 w-4" />
                              {getDepartmentName(dh.department_id)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {dh.is_active ? (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingDepartmentHead(dh)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => {
                              console.log('Delete button clicked for department head:', dh.id, dh.full_name);
                              setDeleteConfirm(dh.id);
                              setDeleteType(null); // Reset delete type
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            console.log('Reactivate button clicked for department head:', dh.id, dh.full_name);
                            reactivateMutation.mutate(dh.id);
                          }}
                          isLoading={reactivateMutation.isPending}
                        >
                          Reactivate
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
      </div>

      {/* Department Head Form Modal */}
      {showForm && (
        <DepartmentHeadForm
          onSubmit={handleCreate}
          onCancel={() => setShowForm(false)}
          departments={departments?.data?.data || []}
          isLoading={createMutation.isPending}
        />
      )}

      {/* Edit Department Head Form Modal */}
      {editingDepartmentHead && (
        <DepartmentHeadForm
          initialData={editingDepartmentHead}
          onSubmit={handleUpdate}
          onCancel={() => setEditingDepartmentHead(undefined)}
          departments={departments?.data?.data || []}
          isLoading={updateMutation.isPending}
        />
      )}

      {/* Bulk Import Modal */}
      {showBulkImport && (
        <DepartmentHeadBulkImport
          departments={(departments?.data?.data || []).map((d: Department) => ({ id: d.id, name: d.name }))}
          onSuccess={() => {
            setShowBulkImport(false);
            queryClient.invalidateQueries({ queryKey: ['department-heads'] });
          }}
          onCancel={() => setShowBulkImport(false)}
          onError={(msg: string, errors?: any[]) => {
            setBulkImportError({ message: msg, errors });
            setShowBulkImport(false);
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-textPrimary mb-4">
              Delete Department Head
            </h3>
            
            {!deleteType ? (
              <>
                <p className="text-textSecondary mb-6">
                  How would you like to delete this department head?
                </p>
                <div className="space-y-3 mb-6">
                  <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer" onClick={() => setDeleteType('soft')}>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 border-2 border-orange-500 rounded-full"></div>
                      <div>
                        <h4 className="font-medium text-textPrimary">Deactivate Department Head</h4>
                        <p className="text-sm text-textSecondary">Department head will be deactivated but all data will be preserved. Can be reactivated later.</p>
                      </div>
                    </div>
                  </div>
                  <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer" onClick={() => setDeleteType('hard')}>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 border-2 border-red-500 rounded-full"></div>
                      <div>
                        <h4 className="font-medium text-textPrimary">Permanently Delete</h4>
                        <p className="text-sm text-textSecondary">Department head and all related data will be permanently removed. This cannot be undone.</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setDeleteConfirm(null);
                      setDeleteType(null);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="text-textSecondary mb-6">
                  {deleteType === 'soft' 
                    ? 'Are you sure you want to deactivate this department head? The department head will be deactivated but all data will be preserved.'
                    : 'Are you sure you want to permanently delete this department head? This action cannot be undone and all related data will be lost.'
                  }
                </p>
                <div className="flex items-center gap-3">
                  <Button
                    variant={deleteType === 'soft' ? 'outline' : 'danger'}
                    onClick={() => {
                      console.log(`${deleteType} delete confirmation clicked for department head ID:`, deleteConfirm);
                      if (deleteConfirm) {
                        if (deleteType === 'soft') {
                          softDeleteMutation.mutate(deleteConfirm);
                        } else {
                          hardDeleteMutation.mutate(deleteConfirm);
                        }
                      }
                    }}
                    isLoading={deleteType === 'soft' ? softDeleteMutation.isPending : hardDeleteMutation.isPending}
                  >
                    {deleteType === 'soft' ? 'Deactivate' : 'Permanently Delete'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setDeleteType(null);
                    }}
                  >
                    Back
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
