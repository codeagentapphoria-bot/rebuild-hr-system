import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { api } from '../../services/api';

const schema = z.object({
  email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
});

type FormData = z.infer<typeof schema>;

export const ForgotPasswordPage: React.FC = () => {
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setMessage(null);
    try {
      await api.auth.requestPasswordReset(data.email);
      setMessage({ type: 'success', text: 'If the email exists, a reset link has been sent.' });
    } catch (err: any) {
      const text = err.response?.data?.message || 'Failed to send reset instructions';
      setMessage({ type: 'error', text });
    }
  };

  return (
    <div className="min-h-screen bg-backgroundPrimary flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-bold text-textPrimary">Forgot your password?</h2>
          <p className="mt-2 text-center text-sm text-textSecondary">We’ll email you instructions to reset it.</p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
          {message && (
            <Alert variant={message.type} title={message.type === 'success' ? 'Success' : 'Error'}>{message.text}</Alert>
          )}
          <div className="space-y-4">
            <Input
              label="Email address"
              type="email"
              placeholder="Enter your email"
              leftIcon={<Mail className="h-4 w-4 text-textSecondary" />}
              error={errors.email?.message || null}
              {...register('email')}
            />
          </div>
          <div>
            <Button type="submit" className="w-full">Send reset link</Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;

