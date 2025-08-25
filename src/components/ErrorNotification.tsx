import React from 'react';
import { AlertCircle, X, RefreshCw, Info } from 'lucide-react';
import { AppError } from '../utils/errorHandler';

interface ErrorNotificationProps {
  error: AppError;
  onClose: () => void;
  onRetry?: () => void;
  className?: string;
}

const ErrorNotification: React.FC<ErrorNotificationProps> = ({
  error,
  onClose,
  onRetry,
  className = ''
}) => {
  const getErrorIcon = () => {
    switch (error.code) {
      case 'NETWORK_ERROR':
      case 'SERVER_ERROR':
        return <RefreshCw size={20} className="text-red-400" />;
      case 'VALIDATION_ERROR':
      case 'FILE_TOO_LARGE':
      case 'INVALID_FILE_TYPE':
        return <Info size={20} className="text-yellow-400" />;
      default:
        return <AlertCircle size={20} className="text-red-400" />;
    }
  };

  const getErrorColor = () => {
    switch (error.code) {
      case 'NETWORK_ERROR':
      case 'SERVER_ERROR':
        return 'bg-red-500/10 border-red-500/20 text-red-400';
      case 'VALIDATION_ERROR':
      case 'FILE_TOO_LARGE':
      case 'INVALID_FILE_TYPE':
        return 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400';
      case 'AI_SERVICE_UNAVAILABLE':
        return 'bg-blue-500/10 border-blue-500/20 text-blue-400';
      default:
        return 'bg-red-500/10 border-red-500/20 text-red-400';
    }
  };

  const getActionButton = () => {
    if (error.code === 'NETWORK_ERROR' && onRetry) {
      return (
        <button
          onClick={onRetry}
          className="px-3 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded text-sm transition-colors"
        >
          Retry
        </button>
      );
    }
    return null;
  };

  return (
    <div className={`fixed top-4 right-4 z-50 max-w-md ${className}`}>
      <div className={`border rounded-lg p-4 shadow-lg backdrop-blur-md ${getErrorColor()}`}>
        <div className="flex items-start space-x-3">
          {getErrorIcon()}
          
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold mb-1">{error.message}</h4>
            {error.details && (
              <p className="text-sm opacity-80 mb-2">{error.details}</p>
            )}
            <div className="flex items-center justify-between">
              <span className="text-xs opacity-60">
                {error.timestamp.toLocaleTimeString()}
              </span>
              {getActionButton()}
            </div>
          </div>
          
          <button
            onClick={onClose}
            className="text-white/60 hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ErrorNotification; 