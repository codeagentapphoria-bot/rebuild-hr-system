import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Download, QrCode, Users, Building, Search, Eye, Trash2 } from 'lucide-react';
import QRCode from 'qrcode';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ConfirmationModal } from '../../components/ui/ConfirmationModal';
import { api } from '../../services/api';
import type { Employee, Department, IDCard } from '../../types';

// ID Card Configuration - Centralized settings
const ID_CARD_CONFIG = {
  canvas: {
    width: 340,
    height: 220,
  },
  layout: {
    leftSectionWidth: 0.6, // 60% of canvas width
    rightSectionWidth: 0.4, // 40% of canvas width
  },
  qrCode: {
    // Both canvas and preview use the same size for consistency
    size: 126, // pixels - same size for both canvas and preview
    iconSize: 32, // pixels - placeholder icon size
  },
  text: {
    leftMargin: 52, // 20px base + 16px padding + 16px margin (ml-4 = 16px)
    topMargin: 40,
  }
};

export const IDCardManagement: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
  const [previewCard, setPreviewCard] = useState<IDCard | null>(null);
  const [previewEmployeeId, setPreviewEmployeeId] = useState<string>('');
  const [showPreview, setShowPreview] = useState(false);
  const [qrCodeImage, setQrCodeImage] = useState<string>('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [cardToDelete, setCardToDelete] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Generate QR code when preview card changes
  useEffect(() => {
    if (previewCard?.qr_code_data) {
      QRCode.toDataURL(previewCard.qr_code_data, {
        width: 200,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      }).then(setQrCodeImage).catch(console.error);
    }
  }, [previewCard]);

  // Fetch employees
  const { data: employees, isLoading: employeesLoading, error: employeesError } = useQuery({
    queryKey: ['employees'],
    queryFn: () => api.employees.getAll(),
  });

  // Fetch departments
  const { data: departments, isLoading: departmentsLoading } = useQuery({
    queryKey: ['departments'],
    queryFn: () => api.departments.getAll(),
  });

  // Fetch ID cards
  const { data: idCards, isLoading: idCardsLoading, error: idCardsError } = useQuery({
    queryKey: ['idCards'],
    queryFn: () => api.idCards.getAll(),
  });

  // Generate ID card mutation
  const generateMutation = useMutation({
    mutationFn: (employeeIds: string[]) => {
      return api.idCards.generateBulk(employeeIds);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['idCards'] });
      setSelectedEmployees([]);
    },
  });

  // Generate single ID card mutation
  const generateSingleMutation = useMutation({
    mutationFn: (employeeId: string) => {
      return api.idCards.generate(employeeId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['idCards'] });
    },
    onError: (error: any) => {
      console.error('ID card generation failed:', error);
    },
  });

  // Deactivate ID card mutation
  const deactivateMutation = useMutation({
    mutationFn: (employeeId: string) => {
      return api.idCards.deactivate(employeeId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['idCards'] });
    },
  });

  // Preview ID card mutation
  const previewMutation = useMutation({
    mutationFn: (employeeId: string) => {
      setPreviewEmployeeId(employeeId);
      return api.idCards.getByEmployeeId(employeeId);
    },
    onSuccess: (data) => {
      console.log('🎯 Preview data received:', data);
      console.log('📊 Preview card data:', data.data);
      console.log('🎯 Actual ID card data:', data.data.data);
      setPreviewCard(data.data.data);
      setShowPreview(true);
    },
  });

  // Filter employees based on search term, department, and active status
  const filteredEmployees = employees?.data?.data?.filter((emp: Employee) => {
    const matchesSearch = 
      (emp.full_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (emp.email?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (emp.employee_id?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    
    const matchesDepartment = !selectedDepartment || emp.department_id === selectedDepartment;
    const isActive = emp.is_active === true; // Only show active employees for ID card generation
    
    return matchesSearch && matchesDepartment && isActive;
  }) || [];

  // Get ID card status for each employee
  const getIDCardStatus = (employeeId: string) => {
    const idCard = (idCards as any)?.data?.data?.find((card: IDCard) => {
      // The ID card stores the employee_id string (like EMP-2025-0000001), not the user UUID
      // We need to find the employee by their employee_id field, not their database ID
      const employee = employees?.data?.data?.find((emp: Employee) => emp.id === employeeId);
      const employeeIdString = employee?.employee_id;
      return card.employee_id === employeeIdString;
    });
    
    return idCard ? { exists: true, isActive: idCard.is_active, idCard } : { exists: false, isActive: false, idCard: null };
  };

  const handleSelectEmployee = (employeeId: string) => {
    setSelectedEmployees(prev => 
      prev.includes(employeeId) 
        ? prev.filter(id => id !== employeeId)
        : [...prev, employeeId]
    );
  };

  const handleSelectAll = () => {
    if (selectedEmployees.length === filteredEmployees.length) {
      setSelectedEmployees([]);
    } else {
      setSelectedEmployees(filteredEmployees.map((emp: Employee) => emp.id));
    }
  };

  const handleGenerateSelected = () => {
    if (selectedEmployees.length > 0) {
      generateMutation.mutate(selectedEmployees);
    }
  };

  const handleGenerateAll = () => {
    const allEmployeeIds = filteredEmployees.map((emp: Employee) => emp.id);
    generateMutation.mutate(allEmployeeIds);
  };

  const handleGenerateSingle = (employeeId: string) => {
    generateSingleMutation.mutate(employeeId);
  };

  const handlePreview = (employeeId: string) => {
    previewMutation.mutate(employeeId);
  };

  const handleDeactivate = (employeeId: string) => {
    setCardToDelete(employeeId);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    if (cardToDelete) {
      deactivateMutation.mutate(cardToDelete);
      setShowDeleteConfirm(false);
      setCardToDelete(null);
    }
  };

  const cancelDelete = () => {
    setShowDeleteConfirm(false);
    setCardToDelete(null);
  };

  const handleDownload = async (employeeId: string) => {
    try {
      // Find the employee to get their details
      const employee = employees?.data?.data?.find((emp: Employee) => emp.id === employeeId);
      if (!employee) return;

      const employeeName = employee.full_name?.replace(/\s+/g, '-') || 'employee';
      
      // Get ID card data
      const idCardData = await api.idCards.getByEmployeeId(employeeId);
      const idCard = idCardData.data.data;
      
      // Generate QR code
      const qrCodeDataUrl = await QRCode.toDataURL(idCard.qr_code_data, {
        width: 200,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });
      
      // Create canvas for portrait ID card
      const canvas = document.createElement('canvas');
      canvas.width = ID_CARD_CONFIG.canvas.width;
      canvas.height = ID_CARD_CONFIG.canvas.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      // Load background image
      const backgroundImage = new Image();
      await new Promise((resolve, reject) => {
        backgroundImage.onload = resolve;
        backgroundImage.onerror = reject;
        backgroundImage.src = '/src/assets/pvc_bg_id.png';
      });
      
      // Draw background image with contain sizing to preserve aspect ratio
      const bgAspectRatio = backgroundImage.width / backgroundImage.height;
      const canvasAspectRatio = canvas.width / canvas.height;
      
      let bgWidth, bgHeight, bgX, bgY;
      
      if (bgAspectRatio > canvasAspectRatio) {
        // Background is wider, fit to height
        bgHeight = canvas.height;
        bgWidth = bgHeight * bgAspectRatio;
        bgX = (canvas.width - bgWidth) / 2;
        bgY = 0;
      } else {
        // Background is taller, fit to width
        bgWidth = canvas.width;
        bgHeight = bgWidth / bgAspectRatio;
        bgX = 0;
        bgY = (canvas.height - bgHeight) / 2;
      }
      
      ctx.drawImage(backgroundImage, bgX, bgY, bgWidth, bgHeight);
      
      // Left section - Employee information (matching preview layout)
      const leftWidth = canvas.width * ID_CARD_CONFIG.layout.leftSectionWidth;
      const leftMargin = 20; // Base margin (p-4 = 16px + some padding)
      const topMargin = canvas.height / 2 - 40; // Center vertically like preview (adjusted for text height)
      
      // Employee information with better styling for visibility
      ctx.fillStyle = '#000000';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.font = 'bold 16px Arial';
      ctx.textAlign = 'left';
      
      // Add text shadow for better visibility
      ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
      ctx.shadowBlur = 2;
      ctx.shadowOffsetX = 1;
      ctx.shadowOffsetY = 1;
      
      ctx.fillText((idCard.full_name || employee.full_name).toUpperCase(), leftMargin, topMargin);
      
      ctx.font = '12px Arial';
      ctx.fillText(`Position: ${idCard.position || employee.position}`, leftMargin, topMargin + 25);
      ctx.fillText(`Department: ${idCard.department_name || getDepartmentName(employee.department_id)}`, leftMargin, topMargin + 45);
      ctx.fillText(`ID: ${idCard.employee_id || employee.employee_id}`, leftMargin, topMargin + 65);
      
      // Reset shadow
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      
      // Right section - QR Code (centered vertically on the right)
      const rightStartX = leftWidth;
      const rightCenterX = rightStartX + (canvas.width - rightStartX) / 2;
      const centerY = canvas.height / 2;
      
      // Load QR code image
      const qrImage = new Image();
      await new Promise((resolve, reject) => {
        qrImage.onload = resolve;
        qrImage.onerror = reject;
        qrImage.src = qrCodeDataUrl;
      });
      
      // Draw QR code (centered on the right side)
      const qrSize = ID_CARD_CONFIG.qrCode.size;
      ctx.drawImage(qrImage, rightCenterX - qrSize / 2, centerY - qrSize / 2, qrSize, qrSize);
      
      // Download
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `id-card-${employeeName}.png`;
      link.click();
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  const getDepartmentName = (departmentId: string) => {
    const department = departments?.data?.data?.find((dept: Department) => dept.id === departmentId);
    return department?.name || 'No Department';
  };

  if (employeesLoading || departmentsLoading || idCardsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (employeesError || idCardsError) {
    return (
      <Alert variant="error" title="Error Loading Data">
        Failed to load data. Please try again.
      </Alert>
    );
  }

  return (
    <>
      <style>{`
        .text-shadow {
          text-shadow: 1px 1px 2px rgba(255, 255, 255, 0.8);
        }
      `}</style>
      <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">ID Card Management</h1>
          <p className="text-textSecondary">Generate and manage employee ID cards (active employees only)</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={handleGenerateSelected}
            disabled={selectedEmployees.length === 0}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Generate Selected ({selectedEmployees.length})
          </Button>
          <Button
            onClick={handleGenerateAll}
            disabled={filteredEmployees.length === 0}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Generate All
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
      </div>

      {/* Employee List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-textPrimary">
              Employees ({filteredEmployees.length})
            </h3>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSelectAll}
            >
              {selectedEmployees.length === filteredEmployees.length ? 'Deselect All' : 'Select All'}
            </Button>
          </div>
        </div>
        
        {filteredEmployees.length === 0 ? (
          <div className="p-8 text-center">
            <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-textSecondary">
              {searchTerm || selectedDepartment ? 'No employees found matching your filters.' : 'No employees found.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredEmployees.map((employee: Employee) => {
              const idCardStatus = getIDCardStatus(employee.id);
              
              return (
                <div key={employee.id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <input
                        type="checkbox"
                        checked={selectedEmployees.includes(employee.id)}
                        onChange={() => handleSelectEmployee(employee.id)}
                        className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded"
                      />
                      <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                        <Users className="h-6 w-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <h4 className="text-lg font-semibold text-textPrimary">
                            {employee.full_name}
                          </h4>
                          {idCardStatus.exists && (
                            <span className={`px-2 py-1 text-xs rounded-full ${
                              idCardStatus.isActive 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {idCardStatus.isActive ? 'Active' : 'Inactive'}
                            </span>
                          )}
                          {!idCardStatus.exists && (
                            <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-600">
                              No ID Card
                            </span>
                          )}
                        </div>
                        <p className="text-textSecondary">{employee.email}</p>
                        <div className="flex items-center gap-4 mt-1 text-sm text-textSecondary">
                          <span>ID: {employee.employee_id || 'Not assigned'}</span>
                          <span className="flex items-center gap-1">
                            <Building className="h-4 w-4" />
                            {getDepartmentName(employee.department_id)}
                          </span>
                          <span>Position: {employee.position}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {idCardStatus.exists ? (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePreview(employee.id)}
                            disabled={previewMutation.isPending}
                            title="Preview ID Card"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownload(employee.id)}
                            title="Download ID Card"
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDeactivate(employee.id)}
                            disabled={deactivateMutation.isPending}
                            className="text-red-600 hover:text-red-700"
                            title="Deactivate ID Card"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleGenerateSingle(employee.id)}
                          disabled={generateSingleMutation.isPending}
                          title="Generate ID Card"
                        >
                          <QrCode className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Generation Status */}
      {generateMutation.isPending && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center">
            <LoadingSpinner size="sm" />
            <span className="ml-2 text-blue-800">
              Generating ID cards... Please wait.
            </span>
          </div>
        </div>
      )}

      {generateMutation.isSuccess && (
        <Alert variant="success" title="ID Cards Generated">
          Successfully generated {generateMutation.data?.data?.generated || selectedEmployees.length} ID cards.
        </Alert>
      )}

      {generateSingleMutation.isError && (
        <Alert variant="error" title="ID Card Generation Failed">
          {(generateSingleMutation.error as any)?.response?.data?.message || 'Failed to generate ID card. The employee may be inactive or the ID card may already exist.'}
        </Alert>
      )}

      {generateMutation.isError && (
        <Alert variant="error" title="Bulk ID Card Generation Failed">
          {(generateMutation.error as any)?.response?.data?.message || 'Failed to generate ID cards.'}
        </Alert>
      )}

      {/* ID Card Preview Modal */}
      {showPreview && previewCard && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-3xl w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-textPrimary">
                ID Card Preview
              </h3>
              <button
                onClick={() => setShowPreview(false)}
                className="text-textSecondary hover:text-textPrimary"
              >
                ✕
              </button>
            </div>
            
            {/* Portrait ID Card Preview with PVC Background */}
            <div className="rounded overflow-hidden mb-4 w-full max-w-sm mx-auto" style={{ aspectRatio: `${ID_CARD_CONFIG.canvas.width}/${ID_CARD_CONFIG.canvas.height}` }}>
              <div className="relative h-full w-full" style={{ backgroundImage: 'url(/src/assets/pvc_bg_id.png)', backgroundSize: 'contain', backgroundRepeat: 'no-repeat', backgroundPosition: 'center' }}>
                {/* Left Section - Employee Info */}
                <div className={`absolute left-0 top-0 w-[${ID_CARD_CONFIG.layout.leftSectionWidth * 100}%] h-full p-4 flex items-center`}>
                  <div className="text-black drop-shadow-lg ml-4">
                    <h3 className="text-base font-bold mb-2 text-shadow">
                      {(previewCard.full_name || 'Employee Name').toUpperCase()}
                    </h3>
                    <p className="text-xs mb-1 text-shadow">
                      Position: {previewCard.position || 'Position'}
                    </p>
                    <p className="text-xs mb-1 text-shadow">
                      Department: {previewCard.department_name || 'Department'}
                    </p>
                    <p className="text-xs text-shadow">
                      ID: {previewCard.employee_id || 'N/A'}
                    </p>
                  </div>
                </div>
                
                {/* Right Section - QR Code */}
                <div className={`absolute right-0 top-0 w-[${ID_CARD_CONFIG.layout.rightSectionWidth * 100}%] h-full flex items-center justify-center`}>
                  {qrCodeImage ? (
                    <img 
                      src={qrCodeImage} 
                      alt="QR Code" 
                      style={{ 
                        width: `${ID_CARD_CONFIG.qrCode.size}px`, 
                        height: `${ID_CARD_CONFIG.qrCode.size}px` 
                      }}
                    />
                  ) : (
                    <div 
                      className="flex items-center justify-center"
                      style={{ 
                        width: `${ID_CARD_CONFIG.qrCode.size}px`, 
                        height: `${ID_CARD_CONFIG.qrCode.size}px` 
                      }}
                    >
                      <QrCode 
                        className="text-gray-400"
                        style={{ 
                          width: `${ID_CARD_CONFIG.qrCode.iconSize}px`, 
                          height: `${ID_CARD_CONFIG.qrCode.iconSize}px` 
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {/* Card Details */}
            <div className="text-xs text-textSecondary mb-4 space-y-1">
              <p><span className="font-semibold">Status:</span> {previewCard.is_active ? 'Active' : 'Inactive'}</p>
              <p><span className="font-semibold">Generated:</span> {new Date(previewCard.generated_at).toLocaleDateString()}</p>
              <p><span className="font-semibold">QR Data:</span> {previewCard.qr_code_data}</p>
            </div>
            
            <div className="flex items-center gap-3">
              <Button
                onClick={() => handleDownload(previewEmployeeId)}
                className="flex-1"
              >
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowPreview(false)}
                className="flex-1"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={showDeleteConfirm}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        title="Deactivate ID Card"
        message="Are you sure you want to deactivate this ID card? The employee will no longer be able to use it for attendance."
        confirmText="Deactivate"
        cancelText="Keep Active"
        variant="warning"
        isLoading={deactivateMutation.isPending}
      />
      </div>
    </>
  );
};
