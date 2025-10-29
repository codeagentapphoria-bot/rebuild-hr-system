import React from 'react';
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from './Button';

interface FeedbackModalProps {
  isOpen: boolean;
  status: 'loading' | 'success' | 'error';
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  onClose: () => void;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  status,
  title,
  message,
  actionLabel,
  onAction,
  onClose,
}) => {
  if (!isOpen) return null;

  const getIcon = () => {
    if (status === 'loading') return <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden />;
    if (status === 'success') return <CheckCircle className="h-6 w-6 text-green-600" aria-hidden />;
    return <AlertCircle className="h-6 w-6 text-red-600" aria-hidden />;
  };

  const getTitle = () => {
    if (title) return title;
    if (status === 'loading') return 'Preparing your download...';
    if (status === 'success') return 'Download ready';
    return 'Something went wrong';
  };

  const getMessage = () => {
    if (message) return message;
    if (status === 'loading') return 'We are generating the paystub PDF. Please wait.';
    if (status === 'success') return 'Your download should start automatically. You may close this window.';
    return 'We could not complete the request. Please try again.';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="feedback-modal-title">
      <div className="absolute inset-0 bg-black bg-opacity-50" onClick={onClose} />
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md border border-gray-200">
        <div className="px-6 py-5">
          <div className="flex items-center gap-3">
            {getIcon()}
            <h3 id="feedback-modal-title" className="text-lg font-semibold text-textPrimary">
              {getTitle()}
            </h3>
          </div>
          <p className="mt-3 text-sm text-textSecondary">
            {getMessage()}
          </p>
        </div>
        <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-2">
          {actionLabel && onAction && (
            <Button onClick={onAction} className="min-w-[96px]">
              {actionLabel}
            </Button>
          )}
          <Button variant="outline" onClick={onClose} className="min-w-[96px]">Close</Button>
        </div>
      </div>
    </div>
  );
};

export default FeedbackModal;


