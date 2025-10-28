import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { User, Mail, Building, DollarSign, Shield, Edit, Save, X } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { api } from '../../services/api';

export const EmployeeProfile: React.FC = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    position: '',
    gender: '',
  });

  // Fetch employee profile
  const { data: profile, isLoading, error, refetch } = useQuery({
    queryKey: ['employee-profile'],
    queryFn: () => api.auth.getProfile(),
  });



  const handleEdit = () => {
    if (profile?.data?.data) {
      setFormData({
        full_name: profile.data.data.full_name || '',
        email: profile.data.data.email || '',
        position: profile.data.data.position || '',
        gender: profile.data.data.gender || '',
      });
    }
    setIsEditing(true);
  };

  const handleSave = async () => {
    try {
      // Basic validation
      if (!formData.full_name.trim()) {
        alert('Full name is required');
        return;
      }
      
      if (!formData.email.trim()) {
        alert('Email is required');
        return;
      }
      
      // Email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        alert('Please enter a valid email address');
        return;
      }
      
      // Filter out empty strings and only send fields that have values
      const updateData: any = {};
      if (formData.full_name.trim()) updateData.full_name = formData.full_name.trim();
      if (formData.email.trim()) updateData.email = formData.email.trim();
      if (formData.position.trim()) updateData.position = formData.position.trim();
      if (formData.gender.trim()) updateData.gender = formData.gender.trim();
      
      await api.auth.updateProfile(updateData);
      setIsEditing(false);
      // Refetch profile data to show updated information
      refetch();
    } catch (error) {
      console.error('Failed to update profile:', error);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handlePasswordChange = (field: string, value: string) => {
    setPasswordData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleChangePassword = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert('New passwords do not match');
      return;
    }

    try {
      await api.auth.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      setShowPasswordForm(false);
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      alert('Password changed successfully');
    } catch (error) {
      console.error('Failed to change password:', error);
      alert('Failed to change password');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-textSecondary">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="error" title="Error Loading Profile">
        Failed to load your profile. Please try again.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">My Profile</h1>
          <p className="text-textSecondary">View and manage your personal information</p>
        </div>
        {!isEditing && (
          <Button onClick={handleEdit} className="flex items-center gap-2">
            <Edit className="h-4 w-4" />
            Edit Profile
          </Button>
        )}
      </div>

      {/* Profile Information */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Personal Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-textPrimary flex items-center gap-2">
              <User className="h-5 w-5" />
              Personal Information
            </h3>
            
            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Full Name
              </label>
              {isEditing ? (
                <Input
                  value={formData.full_name}
                  onChange={(e) => handleInputChange('full_name', e.target.value)}
                  placeholder="Enter full name"
                />
              ) : (
                <p className="text-textPrimary">{profile?.data?.data?.full_name || 'Not provided'}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Email Address
              </label>
              {isEditing ? (
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  placeholder="Enter email address"
                />
              ) : (
                <p className="text-textPrimary flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  {profile?.data?.data?.email || 'Not provided'}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Gender
              </label>
              {isEditing ? (
                <select
                  value={formData.gender}
                  onChange={(e) => handleInputChange('gender', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                >
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              ) : (
                <p className="text-textPrimary">
                  {profile?.data?.data?.gender || 'Not specified'}
                </p>
              )}
            </div>
          </div>

          {/* Employment Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-textPrimary flex items-center gap-2">
              <Building className="h-5 w-5" />
              Employment Information
            </h3>
            
            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Employee ID
              </label>
              <p className="text-textPrimary font-mono">{profile?.data?.data?.employee_id || 'Not assigned'}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Position
              </label>
              {isEditing ? (
                <Input
                  value={formData.position}
                  onChange={(e) => handleInputChange('position', e.target.value)}
                  placeholder="Enter position"
                />
              ) : (
                <p className="text-textPrimary">{profile?.data?.data?.position || 'Not specified'}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Department
              </label>
              <p className="text-textPrimary">{profile?.data?.data?.department?.name || 'Not assigned'}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Monthly Salary
              </label>
              <p className="text-textPrimary flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                ₱{profile?.data?.data?.monthly_salary?.toLocaleString() || '0'}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Account Status
              </label>
              <p className="text-textPrimary flex items-center gap-2">
                <Shield className="h-4 w-4" />
                {profile?.data?.data?.is_active ? 'Active' : 'Inactive'}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Email Verification
              </label>
              <p className="text-textPrimary flex items-center gap-2">
                <Shield className="h-4 w-4" />
                {profile?.data?.data?.email_verified ? 'Verified' : 'Not Verified'}
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        {isEditing && (
          <div className="flex items-center gap-3 pt-6 mt-6 border-t border-gray-200">
            <Button onClick={handleSave} className="flex items-center gap-2">
              <Save className="h-4 w-4" />
              Save Changes
            </Button>
            <Button variant="outline" onClick={handleCancel} className="flex items-center gap-2">
              <X className="h-4 w-4" />
              Cancel
            </Button>
          </div>
        )}
      </div>

      {/* Change Password Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-textPrimary mb-4">Change Password</h3>
        <p className="text-textSecondary mb-4">
          Update your login password for security purposes.
        </p>
        
        {!showPasswordForm ? (
          <Button variant="outline" onClick={() => setShowPasswordForm(true)}>
            Change Password
          </Button>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Current Password
              </label>
              <Input
                type="password"
                value={passwordData.currentPassword}
                onChange={(e) => handlePasswordChange('currentPassword', e.target.value)}
                placeholder="Enter current password"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                New Password
              </label>
              <Input
                type="password"
                value={passwordData.newPassword}
                onChange={(e) => handlePasswordChange('newPassword', e.target.value)}
                placeholder="Enter new password"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-textPrimary mb-1">
                Confirm New Password
              </label>
              <Input
                type="password"
                value={passwordData.confirmPassword}
                onChange={(e) => handlePasswordChange('confirmPassword', e.target.value)}
                placeholder="Confirm new password"
              />
            </div>
            
            <div className="flex items-center gap-3">
              <Button onClick={handleChangePassword}>
                Change Password
              </Button>
              <Button variant="outline" onClick={() => setShowPasswordForm(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
