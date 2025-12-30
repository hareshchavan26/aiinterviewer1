'use client';

import { useState, useCallback } from 'react';
import { handleError, AppError } from '@/lib/error-handler';

export function useErrorHandler() {
  const [error, setError] = useState<AppError | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleAsync = useCallback(async <T>(
    asyncFn: () => Promise<T>,
    onSuccess?: (result: T) => void,
    onError?: (error: AppError) => void
  ): Promise<T | null> => {
    try {
      setIsLoading(true);
      setError(null);
      
      const result = await asyncFn();
      
      if (onSuccess) {
        onSuccess(result);
      }
      
      return result;
    } catch (err) {
      const appError = handleError(err);
      setError(appError);
      
      if (onError) {
        onError(appError);
      }
      
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const retry = useCallback(async <T>(
    asyncFn: () => Promise<T>,
    onSuccess?: (result: T) => void
  ): Promise<T | null> => {
    return handleAsync(asyncFn, onSuccess);
  }, [handleAsync]);

  return {
    error,
    isLoading,
    handleAsync,
    clearError,
    retry,
  };
}