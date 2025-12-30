'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { AuthForm } from '@/components/auth/AuthForm';
import { useAuth } from '@/components/auth/SessionManager';
import { Brain } from 'lucide-react';

export default function LoginPage() {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleLogin = async (formData: any) => {
    setLoading(true);
    setError('');
    
    try {
      await login(formData.email, formData.password, formData.rememberMe);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center space-x-2 mb-6">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-gray-900">AI Interview</span>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Welcome back</h1>
          <p className="text-gray-600">
            Don't have an account?{' '}
            <Link href="/auth/register" className="text-blue-600 hover:text-blue-500 font-medium">
              Sign up
            </Link>
          </p>
        </div>

        {/* Login Form */}
        <Card className="p-8">
          <AuthForm 
            mode="login"
            onSubmit={handleLogin}
            loading={loading}
            error={error}
          />
        </Card>

        {/* Footer */}
        <div className="text-center mt-6">
          <Link 
            href="/auth/forgot-password" 
            className="text-sm text-gray-600 hover:text-gray-500"
          >
            Forgot your password?
          </Link>
        </div>
      </div>
    </div>
  );
}