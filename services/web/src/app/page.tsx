'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { 
  Brain, 
  Video, 
  BarChart3, 
  ArrowRight,
  Github,
  Mail
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Simple Header */}
      <header className="px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">AI Interview</span>
          </div>
          <Link href="/auth/login">
            <Button variant="outline" size="sm">
              Sign In
            </Button>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="px-6 py-12">
        <div className="max-w-4xl mx-auto text-center">
          {/* Hero Section */}
          <div className="mb-16">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
              Practice Interviews with{' '}
              <span className="text-blue-600">AI</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Get personalized feedback and improve your interview skills with our AI-powered platform
            </p>
          </div>

          {/* Auth Options */}
          <Card className="max-w-md mx-auto p-8 mb-12">
            <h2 className="text-2xl font-semibold text-gray-900 mb-6">Get Started</h2>
            
            <div className="space-y-4">
              {/* OAuth Buttons */}
              <Button 
                className="w-full flex items-center justify-center space-x-2"
                size="lg"
                onClick={() => {
                  // This will be handled by the OAuth implementation
                  window.location.href = '/auth/login';
                }}
              >
                <Github className="w-5 h-5" />
                <span>Continue with GitHub</span>
              </Button>
              
              <Button 
                variant="outline"
                className="w-full flex items-center justify-center space-x-2"
                size="lg"
                onClick={() => {
                  // This will be handled by the OAuth implementation
                  window.location.href = '/auth/login';
                }}
              >
                <Mail className="w-5 h-5" />
                <span>Continue with Google</span>
              </Button>

              {/* Divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">or</span>
                </div>
              </div>

              {/* Email Options */}
              <Link href="/auth/register" className="block">
                <Button variant="outline" className="w-full" size="lg">
                  Sign Up with Email
                </Button>
              </Link>
              
              <Link href="/auth/login" className="block">
                <Button variant="secondary" className="w-full" size="lg">
                  Sign In with Email
                </Button>
              </Link>
            </div>

            <p className="text-xs text-gray-500 mt-6 text-center">
              By continuing, you agree to our Terms of Service and Privacy Policy
            </p>
          </Card>

          {/* Simple Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                <Brain className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">AI Interviewer</h3>
              <p className="text-sm text-gray-600">Practice with intelligent AI that gives real feedback</p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                <Video className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Video Practice</h3>
              <p className="text-sm text-gray-600">Record yourself and get feedback on presentation</p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                <BarChart3 className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Track Progress</h3>
              <p className="text-sm text-gray-600">See your improvement over time with detailed reports</p>
            </div>
          </div>
        </div>
      </main>

      {/* Simple Footer */}
      <footer className="px-6 py-8 border-t border-gray-200 mt-16">
        <div className="max-w-6xl mx-auto text-center text-sm text-gray-500">
          <p>&copy; 2024 AI Interview Platform. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}