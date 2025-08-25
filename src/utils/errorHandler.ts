export interface AppError {
  code: string;
  message: string;
  details?: string;
  timestamp: Date;
  userFriendly?: boolean;
}

export class ErrorHandler {
  private static instance: ErrorHandler;
  private errorLog: AppError[] = [];

  static getInstance(): ErrorHandler {
    if (!ErrorHandler.instance) {
      ErrorHandler.instance = new ErrorHandler();
    }
    return ErrorHandler.instance;
  }

  // Handle API errors
  handleApiError(error: any): AppError {
    let appError: AppError;

    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response;
      
      switch (status) {
        case 400:
          appError = {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request data',
            details: data?.error || data?.message,
            timestamp: new Date(),
            userFriendly: true
          };
          break;
        case 401:
          appError = {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
            details: 'Please log in to continue',
            timestamp: new Date(),
            userFriendly: true
          };
          break;
        case 403:
          appError = {
            code: 'FORBIDDEN',
            message: 'Access denied',
            details: 'You don\'t have permission to perform this action',
            timestamp: new Date(),
            userFriendly: true
          };
          break;
        case 404:
          appError = {
            code: 'NOT_FOUND',
            message: 'Resource not found',
            details: 'The requested item could not be found',
            timestamp: new Date(),
            userFriendly: true
          };
          break;
        case 413:
          appError = {
            code: 'FILE_TOO_LARGE',
            message: 'File too large',
            details: 'Please select a smaller file (max 100MB)',
            timestamp: new Date(),
            userFriendly: true
          };
          break;
        case 500:
          appError = {
            code: 'SERVER_ERROR',
            message: 'Server error',
            details: 'Something went wrong on our end. Please try again.',
            timestamp: new Date(),
            userFriendly: true
          };
          break;
        default:
          appError = {
            code: 'API_ERROR',
            message: 'Request failed',
            details: data?.error || data?.message || 'Unknown error occurred',
            timestamp: new Date(),
            userFriendly: true
          };
      }
    } else if (error.request) {
      // Network error
      appError = {
        code: 'NETWORK_ERROR',
        message: 'Network error',
        details: 'Please check your internet connection and try again',
        timestamp: new Date(),
        userFriendly: true
      };
    } else {
      // Other errors
      appError = {
        code: 'UNKNOWN_ERROR',
        message: 'An unexpected error occurred',
        details: error.message || 'Unknown error',
        timestamp: new Date(),
        userFriendly: false
      };
    }

    this.logError(appError);
    return appError;
  }

  // Handle file upload errors
  handleUploadError(error: any): AppError {
    let appError: AppError;

    if (error.code === 'FILE_TOO_LARGE') {
      appError = {
        code: 'FILE_TOO_LARGE',
        message: 'File too large',
        details: 'Please select a file smaller than 100MB',
        timestamp: new Date(),
        userFriendly: true
      };
    } else if (error.code === 'INVALID_FILE_TYPE') {
      appError = {
        code: 'INVALID_FILE_TYPE',
        message: 'Invalid file type',
        details: 'Please select a video (MP4, AVI, MOV, MKV) or image (JPG, PNG, GIF) file',
        timestamp: new Date(),
        userFriendly: true
      };
    } else if (error.code === 'UPLOAD_FAILED') {
      appError = {
        code: 'UPLOAD_FAILED',
        message: 'Upload failed',
        details: 'Failed to upload file. Please try again.',
        timestamp: new Date(),
        userFriendly: true
      };
    } else {
      appError = {
        code: 'UPLOAD_ERROR',
        message: 'Upload error',
        details: error.message || 'An error occurred during upload',
        timestamp: new Date(),
        userFriendly: true
      };
    }

    this.logError(appError);
    return appError;
  }

  // Handle AI processing errors
  handleAIError(error: any, service: string): AppError {
    let appError: AppError;

    if (error.code === 'API_KEY_MISSING') {
      appError = {
        code: 'AI_SERVICE_UNAVAILABLE',
        message: `${service} service unavailable`,
        details: 'AI service is not configured. Using simulation mode.',
        timestamp: new Date(),
        userFriendly: true
      };
    } else if (error.code === 'QUOTA_EXCEEDED') {
      appError = {
        code: 'AI_QUOTA_EXCEEDED',
        message: 'AI service quota exceeded',
        details: 'AI processing limit reached. Please try again later.',
        timestamp: new Date(),
        userFriendly: true
      };
    } else if (error.code === 'PROCESSING_TIMEOUT') {
      appError = {
        code: 'AI_PROCESSING_TIMEOUT',
        message: 'AI processing timeout',
        details: 'Processing took too long. Please try again.',
        timestamp: new Date(),
        userFriendly: true
      };
    } else {
      appError = {
        code: 'AI_PROCESSING_ERROR',
        message: `${service} processing failed`,
        details: error.message || 'AI processing encountered an error',
        timestamp: new Date(),
        userFriendly: true
      };
    }

    this.logError(appError);
    return appError;
  }

  // Handle validation errors
  handleValidationError(field: string, message: string): AppError {
    const appError: AppError = {
      code: 'VALIDATION_ERROR',
      message: `Invalid ${field}`,
      details: message,
      timestamp: new Date(),
      userFriendly: true
    };

    this.logError(appError);
    return appError;
  }

  // Log error for debugging
  private logError(error: AppError): void {
    this.errorLog.push(error);
    console.error('App Error:', error);
    
    // In production, you might want to send this to a logging service
    if (process.env.NODE_ENV === 'production') {
      // Send to logging service
      this.sendToLoggingService(error);
    }
  }

  // Send error to logging service (placeholder)
  private sendToLoggingService(error: AppError): void {
    // Implementation for production logging
    // Example: Sentry, LogRocket, etc.
    console.log('Sending error to logging service:', error);
  }

  // Get error log
  getErrorLog(): AppError[] {
    return [...this.errorLog];
  }

  // Clear error log
  clearErrorLog(): void {
    this.errorLog = [];
  }

  // Get user-friendly error message
  getUserFriendlyMessage(error: AppError): string {
    if (error.userFriendly) {
      return error.message;
    }
    
    // For non-user-friendly errors, return a generic message
    return 'Something went wrong. Please try again.';
  }

  // Check if error is recoverable
  isRecoverable(error: AppError): boolean {
    const nonRecoverableCodes = ['UNAUTHORIZED', 'FORBIDDEN', 'QUOTA_EXCEEDED'];
    return !nonRecoverableCodes.includes(error.code);
  }
}

export default ErrorHandler.getInstance(); 