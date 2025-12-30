'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { AppLayout } from '@/components/layout/AppLayout';
import { AuthForm } from '@/components/auth/AuthForm';
import { useAuth } from '@/components/auth/SessionManager';
import { ArrowLeft } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const { resetPassword } = useAuth();

  const handleResetPassword = async (formData: any) => {
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      await resetPassword(formData.email);
      setSuccess('Password reset instructions have been sent to your email address.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout showSidebar={false} showFooter={false}>
      <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          {/* Header */}
          <div className="text-center">
            <div className="flex justify-center">
              <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">AI</span>
              </div>
            </div>
            <h2 className="mt-6 text-3xl font-bold text-gray-900">
              Reset your password
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              Enter your email address and we'll send you a link to reset your password.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Forgot Password</CardTitle>
              <CardDescription>
                We'll send you a secure link to reset your password
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AuthForm
                mode="reset"
                onSubmit={handleResetPassword}
                loading={loading}
                error={error}
                success={success}
              />

              {/* Back to Login */}
              <div className="mt-6">
                <Link
                  href="/auth/login"
                  className="flex items-center justify-center text-sm text-blue-600 hover:text-blue-500"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to sign in
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Additional Help */}
          <div className="text-center text-sm text-gray-600">
            <p>
              Still having trouble?{' '}
              <Link href="/contact" className="text-blue-600 hover:text-blue-500">
                Contact support
              </Link>
            </p>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}