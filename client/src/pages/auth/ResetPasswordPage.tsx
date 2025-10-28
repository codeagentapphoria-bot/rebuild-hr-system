import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { api } from '../../services/api';

const schema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirm: z.string(),
}).refine((data) => data.password === data.confirm, {
  message: 'Passwords do not match',
  path: ['confirm'],
});

type FormData = z.infer<typeof schema>;

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setMessage(null);
    try {
      await api.auth.resetPassword(token, data.password);
      setMessage({ type: 'success', text: 'Password reset successfully. You can now sign in.' });
      setTimeout(() => navigate('/login'), 1500);
    } catch (err: any) {
      const text = err.response?.data?.message || 'Failed to reset password';
      setMessage({ type: 'error', text });
    }
  };

  return (
    <div className="min-h-screen bg-backgroundPrimary flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-bold text-textPrimary">Reset your password</h2>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
          {message && (
            <Alert variant={message.type} title={message.type === 'success' ? 'Success' : 'Error'}>{message.text}</Alert>
          )}
          <div className="space-y-4">
            <Input
              label="New Password"
              type="password"
              placeholder="Enter new password"
              leftIcon={<Lock className="h-4 w-4 text-textSecondary" />}
              error={errors.password?.message || null}
              {...register('password')}
            />
            <Input
              label="Confirm Password"
              type="password"
              placeholder="Re-enter new password"
              leftIcon={<Lock className="h-4 w-4 text-textSecondary" />}
              error={errors.confirm?.message || null}
              {...register('confirm')}
            />
          </div>
          <div>
            <Button type="submit" className="w-full">Reset Password</Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ResetPasswordPage;

