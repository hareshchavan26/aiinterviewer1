'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Alert } from '@/components/ui/Alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { AppLayout } from '@/components/layout/AppLayout';
import { ArrowLeft, Mail } from 'lucide-react';

export default function MagicLinkPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSendMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email) {
      setError('Email is required');
      return;
    }

    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      setSuccess(true);
    } catch (err) {
      setError('Failed to send magic link. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <AppLayout showSidebar={false} showFooter={false}>
        <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-md w-full space-y-8">
            <Card>
              <CardHeader className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Mail className="h-8 w-8 text-green-600" />
                </div>
                <CardTitle>Check your email</CardTitle>
                <CardDescription>
                  We've sent a magic link to {email}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <Alert variant="success">
                  Click the link in your email to sign in instantly. The link will expire in 15 minutes.
                </Alert>

                <div className="space-y-4">
                  <p className="text-sm text-gray-600 text-center">
                    Didn't receive the email? Check your spam folder or try again.
                  </p>
                  
                  <Button
                    onClick={() => setSuccess(false)}
                    variant="outline"
                    className="w-full"
                  >
                    Send another link
                  </Button>
                </div>

                <div className="text-center">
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
          </div>
        </div>
      </AppLayout>
    );
  }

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
              Sign in with magic link
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              Enter your email and we'll send you a secure link to sign in instantly.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Magic Link Sign In</CardTitle>
              <CardDescription>
                No password required - just click the link we send you
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSendMagicLink} className="space-y-6">
                {error && (
                  <Alert variant="error">
                    {error}
                  </Alert>
                )}

                <Input
                  label="Email address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  disabled={loading}
                  required
                />

                <Button 
                  type="submit" 
                  className="w-full" 
                  size="lg" 
                  loading={loading}
                  disabled={loading}
                >
                  <Mail className="mr-2 h-4 w-4" />
                  Send Magic Link
                </Button>
              </form>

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

          {/* Benefits */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <h3 className="text-sm font-medium text-blue-900 mb-2">
              Why use magic links?
            </h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• No password to remember or type</li>
              <li>• More secure than traditional passwords</li>
              <li>• Works on any device with email access</li>
            </ul>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}