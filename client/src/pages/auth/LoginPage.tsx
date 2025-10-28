import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { useAuthStore } from '../../store/auth';

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  remember_me: z.boolean().optional(),
});

type LoginFormData = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [errorState, setErrorState] = useState<{
    message: string | null;
    type: 'email' | 'password' | 'general' | null;
  }>({ message: null, type: null });
  const navigate = useNavigate();
  const hrEmail = (import.meta as any).env?.VITE_HR_EMAIL || 'hr@company.com';
  const subject = 'Request for HR Management System Account Access';
  const body = [
    'Dear HR Team,',
    '',
    'I would like to request access to the TITO HR Management System.',
    '',
    'Requester details:',
    '- Full Name: ',
    '- Corporate Email: ',
    '- Department: ',
    '- Position/Title: ',
    '- Contact No.: ',
    '',
    'Reason/Purpose for Access:',
    '- ',
    '',
    'Preferred Role: Employee',
    '',
    'Thank you.',
    '',
    'Best regards,',
    '[Your Name]'
  ].join('\n');
  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(hrEmail)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const mailtoHref = `mailto:${hrEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  const handleContactHrClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    try {
      e.preventDefault();
      const popup = window.open(
        gmailHref,
        'gmail_compose',
        'width=720,height=720,noopener,noreferrer,scrollbars,resizable'
      );
      if (!popup) {
        // Fallback to mailto if popup was blocked
        window.location.href = mailtoHref;
      }
    } catch (_) {
      window.location.href = mailtoHref;
    }
  };
  
  // Use selectors to prevent unnecessary re-renders
  const login = useAuthStore((state) => state.login);
  const isLoading = useAuthStore((state) => state.isLoading);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
  });

  // Monitor errorState changes
  React.useEffect(() => {
    console.log('[DEBUG] errorState changed via useEffect:', errorState);
    console.log('[DEBUG] Should show alert?', errorState.message !== null);
  }, [errorState]);
  
  // Also log when isLoading changes
  React.useEffect(() => {
    console.log('[DEBUG] isLoading changed:', isLoading);
  }, [isLoading]);

  const onSubmit = async (data: LoginFormData) => {
    try {
      console.log('[DEBUG] onSubmit started - current errorState:', errorState);
      
      // Clear any previous errors
      if (errorState.message) {
        console.log('[DEBUG] Clearing previous error');
        setErrorState({ message: null, type: null });
      }
      
      await login(data.email, data.password, !!data.remember_me);
      
      // Redirect based on user role
      const user = useAuthStore.getState().user;
      if (user) {
        switch (user.role) {
          case 'hr':
            navigate('/hr/dashboard');
            break;
          case 'department_head':
            navigate('/dept-head/dashboard');
            break;
          case 'employee':
            navigate('/employee/dashboard');
            break;
          default:
            navigate('/dashboard');
        }
      }
    } catch (err: any) {
      console.log('[DEBUG] Login error caught:', err);
      console.log('[DEBUG] Error response:', err.response?.data);
      
      // Determine error type and message based on response
      const errorCode = err.response?.data?.error?.code;
      const errorMessage = err.response?.data?.error?.message || err.response?.data?.message;
      
      console.log('[DEBUG] Error code:', errorCode);
      console.log('[DEBUG] Error message:', errorMessage);
      
      let errorMessageToShow = '';
      let errorTypeToShow: 'email' | 'password' | 'general' = 'general';
      
      if (err.response?.status === 429 || errorCode === 'AUTH_RATE_LIMIT_EXCEEDED') {
        const retryAfter = err.response?.data?.retryAfter;
        const minutes = retryAfter ? Math.ceil(retryAfter / 60) : 15;
        errorMessageToShow = `Too many attempts. Please try again in about ${minutes} minutes.`;
        errorTypeToShow = 'general';
      } else
      if (errorCode === 'USER_NOT_FOUND') {
        errorMessageToShow = 'This email address is not registered in our system. Please contact HR for account access.';
        errorTypeToShow = 'email';
      } else if (errorCode === 'INVALID_PASSWORD') {
        errorMessageToShow = 'Incorrect password. Please try again or contact HR if you need to reset your password.';
        errorTypeToShow = 'password';
      } else if (errorCode === 'VALIDATION_ERROR') {
        errorMessageToShow = 'Please check your email and password format.';
        errorTypeToShow = 'general';
      } else if (err.response?.status === 401) {
        errorMessageToShow = 'Invalid email or password. Please check your credentials and try again.';
        errorTypeToShow = 'general';
      } else if (err.response?.status === 500) {
        errorMessageToShow = 'Server error occurred. Please try again later or contact support.';
        errorTypeToShow = 'general';
      } else {
        errorMessageToShow = 'Login failed. Please check your internet connection and try again.';
        errorTypeToShow = 'general';
      }
      
      console.log('[DEBUG] Setting error state - message:', errorMessageToShow, 'type:', errorTypeToShow);
      
      // Set error state using callback form to ensure it updates
      setErrorState((prevState) => {
        console.log('[DEBUG] setErrorState callback - prevState:', prevState);
        const newState = { 
          message: errorMessageToShow, 
          type: errorTypeToShow 
        };
        console.log('[DEBUG] setErrorState callback - newState:', newState);
        return newState;
      });
    }
  };

  console.log('[DEBUG] Render - errorState:', errorState);

  return (
    <div className="min-h-screen bg-backgroundPrimary flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-bold text-textPrimary">
            Sign in to your account
          </h2>
          <p className="mt-2 text-center text-sm text-textSecondary">
            HR Management System
          </p>
        </div>
        
        <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
          {console.log('[DEBUG] Should show error?', !!errorState.message, errorState)}
          {errorState.message && (
            <Alert 
              variant="error" 
              title={
                errorState.type === 'email' ? 'Email Not Found' :
                errorState.type === 'password' ? 'Incorrect Password' :
                'Login Failed'
              }
            >
              {errorState.message}
            </Alert>
          )}
          
          <div className="space-y-4">
            <Input
              label="Email address"
              type="email"
              placeholder="Enter your email"
              leftIcon={<Mail className="h-4 w-4 text-textSecondary" />}
              error={errors.email?.message || (errorState.type === 'email' ? errorState.message : null)}
              className={errorState.type === 'email' ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}
              {...register('email')}
            />
            
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              leftIcon={<Lock className="h-4 w-4 text-textSecondary" />}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-textSecondary hover:text-textPrimary"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              }
              error={errors.password?.message || (errorState.type === 'password' ? errorState.message : null)}
              className={errorState.type === 'password' ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}
              {...register('password')}
            />
            
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember_me"
                  type="checkbox"
                  className="h-4 w-4 text-buttonPrimary focus:ring-buttonPrimary border-gray-300 rounded"
                  {...register('remember_me')}
                />
                <label htmlFor="remember_me" className="ml-2 block text-sm text-textSecondary">
                  Remember me
                </label>
              </div>
              
              <div className="text-sm">
                <Link
                  to="/forgot-password"
                  className="font-medium text-buttonPrimary hover:text-opacity-80"
                >
                  Forgot your password?
                </Link>
              </div>
            </div>
          </div>
          
          <div>
            <Button
              type="submit"
              className="w-full"
              isLoading={isLoading}
              disabled={isLoading}
            >
              Sign in
            </Button>
          </div>
          
          <div className="text-center">
            <p className="text-sm text-textSecondary">
              Don't have an account?{' '}
              <a
                href={gmailHref}
                onClick={handleContactHrClick}
                className="font-medium text-buttonPrimary hover:text-opacity-80"
                title={`Or use your mail app: ${mailtoHref}`}
              >
                Contact HR for access
              </a>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};
