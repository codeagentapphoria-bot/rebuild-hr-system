import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Edit, Trash2, Building, Upload } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { DepartmentForm } from '../../components/forms/DepartmentForm';
import { DepartmentOrganizationBulkImport } from '../../components/forms/DepartmentOrganizationBulkImport';
import { api } from '../../services/api';
import type { Department } from '../../types';

export const DepartmentManagement: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [showOrgImport, setShowOrgImport] = useState(false);
  const [orgImportError, setOrgImportError] = useState<{ message: string; errors?: any[] } | null>(null);
  const queryClient = useQueryClient();

  // Fetch departments
  const { data: departments, isLoading, error } = useQuery({
    queryKey: ['departments'],
    queryFn: () => api.departments.getAll(),
  });

  // Create department mutation
  const createMutation = useMutation({
    mutationFn: (data: { name: string; description?: string }) =>
      api.departments.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      setShowForm(false);
    },
  });

  // Update department mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { name: string; description?: string } }) =>
      api.departments.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      setEditingDepartment(null);
    },
  });

  // Delete department mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.departments.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      setDeleteConfirm(null);
    },
  });

  // Filter departments based on search term
  const filteredDepartments = departments?.data?.data?.filter((dept: Department) =>
    dept.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    dept.description?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const handleCreate = (data: { name: string; description?: string }) => {
    createMutation.mutate(data);
  };

  const handleUpdate = (data: { name: string; description?: string }) => {
    if (editingDepartment) {
      updateMutation.mutate({ id: editingDepartment.id, data });
    }
  };

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id);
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
      <Alert variant="error" title="Error Loading Departments">
        Failed to load departments. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">Department Management</h1>
          <p className="text-textSecondary">Manage departments and assign department heads</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setShowOrgImport(true)}
            className="flex items-center gap-2"
          >
            <Upload className="h-4 w-4" />
            Bulk Import Organization
          </Button>
          <Button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Department
          </Button>
        </div>
      </div>

      {orgImportError && (
        <Alert variant="error" title="Bulk Import Failed">
          <div className="space-y-2">
            <div>{orgImportError.message}</div>
            {Array.isArray(orgImportError.errors) && orgImportError.errors.length > 0 && (
              <div>
                <div className="text-sm font-medium text-textPrimary mb-1">Top errors</div>
                <div className="border border-gray-200 rounded">
                  <div className="max-h-40 overflow-y-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Entity</th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Department</th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Email</th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Error</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {orgImportError.errors.slice(0, 5).map((e: any, idx: number) => (
                          <tr key={idx}>
                            <td className="px-3 py-2 text-sm text-textPrimary">{e.entity || '-'}</td>
                            <td className="px-3 py-2 text-sm text-textPrimary">{e.department || '-'}</td>
                            <td className="px-3 py-2 text-sm text-textPrimary">{e.email || '-'}</td>
                            <td className="px-3 py-2 text-sm text-textPrimary">{e.error || e.warning}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {orgImportError.errors.length > 5 && (
                    <div className="px-3 py-2 bg-gray-50 text-sm text-textSecondary text-center">
                      ... and {orgImportError.errors.length - 5} more errors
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
            placeholder="Search departments..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-textSecondary" />}
          />
        </div>
      </div>

      {/* Departments List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-textPrimary">
            Departments ({filteredDepartments.length})
          </h3>
        </div>
        
        {filteredDepartments.length === 0 ? (
          <div className="p-8 text-center">
            <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-textSecondary">
              {searchTerm ? 'No departments found matching your search.' : 'No departments found.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredDepartments.map((department: Department) => (
              <div key={department.id} className="p-6 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h4 className="text-lg font-semibold text-textPrimary">
                      {department.name}
                    </h4>
                    {department.description && (
                      <p className="text-textSecondary mt-1">
                        {department.description}
                      </p>
                    )}
                    <div className="flex items-center gap-4 mt-2 text-sm text-textSecondary">
                      <span>Created: {new Date(department.created_at).toLocaleDateString()}</span>
                      <span>Updated: {new Date(department.updated_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingDepartment(department)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDeleteConfirm(department.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create/Edit Form Modal */}
      {showForm && (
        <DepartmentForm
          onSubmit={handleCreate}
          onCancel={() => setShowForm(false)}
          isLoading={createMutation.isPending}
        />
      )}

      {/* Edit Form Modal */}
      {editingDepartment && (
        <DepartmentForm
          initialData={editingDepartment}
          onSubmit={handleUpdate}
          onCancel={() => setEditingDepartment(null)}
          isLoading={updateMutation.isPending}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-textPrimary mb-4">
              Delete Department
            </h3>
            <p className="text-textSecondary mb-6">
              Are you sure you want to delete this department? This action cannot be undone.
            </p>
            <div className="flex items-center gap-3">
              <Button
                variant="danger"
                onClick={() => handleDelete(deleteConfirm)}
                isLoading={deleteMutation.isPending}
              >
                Delete
              </Button>
              <Button
                variant="outline"
                onClick={() => setDeleteConfirm(null)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Import Organization Modal */}
      {showOrgImport && (
        <DepartmentOrganizationBulkImport
          onSuccess={() => {
            setShowOrgImport(false);
            setOrgImportError(null);
            queryClient.invalidateQueries({ queryKey: ['departments'] });
          }}
          onCancel={() => setShowOrgImport(false)}
          onError={(msg: string, errs?: any[]) => {
            setShowOrgImport(false);
            setOrgImportError({ message: msg, errors: errs });
          }}
        />
      )}
    </div>
  );
};
