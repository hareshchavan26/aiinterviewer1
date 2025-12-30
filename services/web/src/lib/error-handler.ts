// Global error handling utilities
export class AppError extends Error {
  constructor(
    message: string,
    public code: string = 'UNKNOWN_ERROR',
    public statusCode: number = 500,
    public isOperational: boolean = true
  ) {
    super(message);
    this.name = 'AppError';
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, field?: string) {
    super(message, 'VALIDATION_ERROR', 400);
    this.name = 'ValidationError';
  }
}

export class NetworkError extends AppError {
  constructor(message: string = 'Network connection failed') {
    super(message, 'NETWORK_ERROR', 0);
    this.name = 'NetworkError';
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(message, 'AUTH_ERROR', 401);
    this.name = 'AuthenticationError';
  }
}

export function handleError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof Error) {
    // Network errors
    if (error.message.includes('fetch') || error.message.includes('timeout')) {
      return new NetworkError(error.message);
    }

    // Authentication errors
    if (error.message.includes('401') || error.message.includes('Unauthorized')) {
      return new AuthenticationError();
    }

    // Validation errors
    if (error.message.includes('400') || error.message.includes('Bad Request')) {
      return new ValidationError(error.message);
    }

    return new AppError(error.message, 'UNKNOWN_ERROR', 500);
  }

  return new AppError('An unexpected error occurred', 'UNKNOWN_ERROR', 500);
}

export function getErrorMessage(error: unknown): string {
  const appError = handleError(error);
  return appError.message;
}

export function logError(error: unknown, context?: string) {
  const appError = handleError(error);
  console.error(`[${context || 'APP'}] ${appError.name}: ${appError.message}`, {
    code: appError.code,
    statusCode: appError.statusCode,
    stack: appError.stack,
  });
}