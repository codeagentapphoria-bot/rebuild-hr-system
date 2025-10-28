import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useAuthStore } from './store/auth';
import { LoginPage } from './pages/auth/LoginPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { PasswordSetupPage } from './pages/auth/PasswordSetupPage';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { MainLayout } from './components/layout/MainLayout';
import { LoadingSpinner } from './components/ui/LoadingSpinner';
import { KioskAttendance } from './pages/kiosk/KioskAttendance';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AppContent() {
  const { checkAuth, isAuthenticated, isLoading } = useAuthStore();
  const location = useLocation();
  const isKioskPage = location.pathname.startsWith('/kiosk');
  const isAuthPage = ['/login', '/setup-password', '/forgot-password', '/reset-password'].includes(location.pathname);

  useEffect(() => {
    // Don't check auth on kiosk pages
    if (!isKioskPage) {
      checkAuth();
    }
  }, [checkAuth, isKioskPage]);

  // Don't show loading spinner on kiosk or auth pages
  if (isLoading && !isKioskPage && !isAuthPage) {
    return (
      <div className="min-h-screen bg-backgroundPrimary flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-textSecondary">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Public routes */}
      <Route 
        path="/login" 
        element={
          isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />
        } 
      />
      <Route 
        path="/setup-password" 
        element={<PasswordSetupPage />} 
      />
      <Route 
        path="/forgot-password" 
        element={<ForgotPasswordPage />} 
      />
      <Route 
        path="/reset-password" 
        element={<ResetPasswordPage />} 
      />
      <Route 
        path="/kiosk" 
        element={<Navigate to="/kiosk/attendance" replace />} 
      />
      <Route 
        path="/kiosk/attendance" 
        element={<KioskAttendance />} 
      />
      
      {/* Protected routes */}
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <AppContent />
      </Router>
    </QueryClientProvider>
  );
}

export default App;