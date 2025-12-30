'use client';

import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { useAuth } from '@/components/auth/SessionManager';
import { 
  CreditCard, 
  Check, 
  Star, 
  Zap, 
  Crown, 
  Calendar,
  Download,
  ExternalLink
} from 'lucide-react';

interface PlanFeature {
  name: string;
  included: boolean;
}

interface Plan {
  id: string;
  name: string;
  price: number;
  interval: 'month' | 'year';
  description: string;
  features: PlanFeature[];
  popular?: boolean;
  current?: boolean;
}

export default function BillingPage() {
  const { user, upgradePlan } = useAuth();
  const [loading, setLoading] = useState<string | null>(null);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const plans: Plan[] = [
    {
      id: 'free',
      name: 'Free',
      price: 0,
      interval: 'month',
      description: 'Perfect for getting started with interview practice',
      features: [
        { name: '3 AI interviews per month', included: true },
        { name: 'Basic performance reports', included: true },
        { name: 'Speech analysis', included: true },
        { name: 'Email support', included: true },
        { name: 'Advanced analytics', included: false },
        { name: 'Unlimited interviews', included: false },
        { name: 'Video analysis', included: false },
        { name: 'Custom interview scenarios', included: false },
        { name: 'Priority support', included: false }
      ],
      current: user?.subscription.tier === 'free'
    },
    {
      id: 'pro',
      name: 'Pro',
      price: 19,
      interval: 'month',
      description: 'For serious interview preparation with advanced features',
      features: [
        { name: 'Unlimited AI interviews', included: true },
        { name: 'Advanced performance reports', included: true },
        { name: 'Speech & video analysis', included: true },
        { name: 'Custom interview scenarios', included: true },
        { name: 'Advanced analytics & trends', included: true },
        { name: 'Export reports (PDF/CSV)', included: true },
        { name: 'Priority email support', included: true },
        { name: 'Interview recording playback', included: true },
        { name: 'AI coaching recommendations', included: true }
      ],
      popular: true,
      current: user?.subscription.tier === 'pro'
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      price: 49,
      interval: 'month',
      description: 'For teams and organizations with advanced needs',
      features: [
        { name: 'Everything in Pro', included: true },
        { name: 'Team management dashboard', included: true },
        { name: 'Bulk user management', included: true },
        { name: 'Custom branding', included: true },
        { name: 'Advanced integrations', included: true },
        { name: 'Dedicated account manager', included: true },
        { name: '24/7 phone support', included: true },
        { name: 'Custom interview templates', included: true },
        { name: 'Advanced reporting & analytics', included: true }
      ],
      current: user?.subscription.tier === 'enterprise'
    }
  ];

  const handleUpgrade = async (planId: string) => {
    setLoading(planId);
    setError('');
    setSuccess('');

    try {
      await upgradePlan(planId);
      setSuccess(`Successfully upgraded to ${planId} plan!`);
    } catch (err) {
      setError('Failed to upgrade plan. Please try again.');
    } finally {
      setLoading(null);
    }
  };

  const handleDownloadInvoice = (invoiceId: string) => {
    // In a real app, this would download the invoice
    console.log('Download invoice:', invoiceId);
  };

  if (!user) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Alert variant="warning" title="Authentication Required">
            Please sign in to access billing information.
          </Alert>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Billing & Subscription</h1>
          <p className="text-gray-600 mt-2">Manage your subscription and billing information</p>
        </div>

        {success && (
          <Alert variant="success" className="mb-6">
            {success}
          </Alert>
        )}

        {error && (
          <Alert variant="error" className="mb-6">
            {error}
          </Alert>
        )}

        {/* Current Plan */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center">
              <CreditCard className="w-5 h-5 mr-2" />
              Current Plan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-semibold text-gray-900 capitalize">
                  {user.subscription.tier} Plan
                </h3>
                <p className="text-gray-600">
                  {user.subscription.tier === 'free' 
                    ? 'Free forever with basic features'
                    : `$${plans.find(p => p.id === user.subscription.tier)?.price || 0}/month`
                  }
                </p>
                {user.subscription.tier !== 'free' && (
                  <p className="text-sm text-gray-500 mt-1">
                    Next billing date: {user.subscription.nextBillingDate 
                      ? new Date(user.subscription.nextBillingDate).toLocaleDateString()
                      : 'N/A'
                    }
                  </p>
                )}
              </div>
              
              <div className="text-right">
                <div className="text-sm text-gray-600 mb-2">Usage this month</div>
                <div className="text-2xl font-bold text-gray-900">
                  {user.subscription.usage?.sessionsUsed || 0}
                  {user.subscription.usage?.sessionsLimit && (
                    <span className="text-lg text-gray-500">
                      /{user.subscription.usage.sessionsLimit}
                    </span>
                  )}
                </div>
                <div className="text-sm text-gray-500">interviews</div>
              </div>
            </div>

            {user.subscription.usage?.sessionsLimit && (
              <div className="mt-4">
                <div className="flex justify-between text-sm text-gray-600 mb-1">
                  <span>Interview Usage</span>
                  <span>
                    {user.subscription.usage.sessionsUsed} / {user.subscription.usage.sessionsLimit}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full" 
                    style={{ 
                      width: `${Math.min(100, (user.subscription.usage.sessionsUsed / user.subscription.usage.sessionsLimit) * 100)}%` 
                    }}
                  ></div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pricing Plans */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Choose Your Plan</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <Card 
                key={plan.id} 
                className={`relative ${plan.popular ? 'ring-2 ring-blue-500' : ''} ${plan.current ? 'bg-blue-50' : ''}`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <span className="bg-blue-500 text-white px-3 py-1 rounded-full text-sm font-medium flex items-center">
                      <Star className="w-4 h-4 mr-1" />
                      Most Popular
                    </span>
                  </div>
                )}
                
                {plan.current && (
                  <div className="absolute -top-3 right-4">
                    <span className="bg-green-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                      Current Plan
                    </span>
                  </div>
                )}

                <CardHeader className="text-center">
                  <div className="flex items-center justify-center mb-2">
                    {plan.id === 'free' && <Zap className="w-6 h-6 text-gray-600" />}
                    {plan.id === 'pro' && <Crown className="w-6 h-6 text-blue-600" />}
                    {plan.id === 'enterprise' && <Star className="w-6 h-6 text-purple-600" />}
                  </div>
                  <CardTitle className="text-xl">{plan.name}</CardTitle>
                  <div className="text-3xl font-bold text-gray-900">
                    ${plan.price}
                    <span className="text-lg text-gray-500 font-normal">/{plan.interval}</span>
                  </div>
                  <CardDescription className="mt-2">{plan.description}</CardDescription>
                </CardHeader>

                <CardContent>
                  <ul className="space-y-3 mb-6">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-center">
                        <Check 
                          className={`w-4 h-4 mr-3 ${
                            feature.included ? 'text-green-500' : 'text-gray-300'
                          }`} 
                        />
                        <span className={feature.included ? 'text-gray-900' : 'text-gray-400'}>
                          {feature.name}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {!plan.current ? (
                    <Button
                      className="w-full"
                      variant={plan.popular ? 'primary' : 'outline'}
                      onClick={() => handleUpgrade(plan.id)}
                      disabled={loading === plan.id}
                    >
                      {loading === plan.id ? 'Processing...' : `Upgrade to ${plan.name}`}
                    </Button>
                  ) : (
                    <Button className="w-full" variant="secondary" disabled>
                      Current Plan
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Billing History */}
        {user.subscription.tier !== 'free' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="w-5 h-5 mr-2" />
                Billing History
              </CardTitle>
              <CardDescription>Your recent invoices and payments</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Mock billing history */}
                {[
                  {
                    id: 'inv_001',
                    date: '2024-01-01',
                    amount: 19,
                    status: 'paid',
                    description: 'Pro Plan - Monthly'
                  },
                  {
                    id: 'inv_002',
                    date: '2023-12-01',
                    amount: 19,
                    status: 'paid',
                    description: 'Pro Plan - Monthly'
                  },
                  {
                    id: 'inv_003',
                    date: '2023-11-01',
                    amount: 19,
                    status: 'paid',
                    description: 'Pro Plan - Monthly'
                  }
                ].map((invoice) => (
                  <div key={invoice.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div>
                      <div className="font-medium text-gray-900">{invoice.description}</div>
                      <div className="text-sm text-gray-500">
                        {new Date(invoice.date).toLocaleDateString()} • Invoice #{invoice.id}
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <div className="font-medium text-gray-900">${invoice.amount}</div>
                        <div className={`text-sm capitalize ${
                          invoice.status === 'paid' ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {invoice.status}
                        </div>
                      </div>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownloadInvoice(invoice.id)}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {user.subscription.tier !== 'free' && (
                <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-gray-900">Payment Method</h4>
                      <p className="text-sm text-gray-600">•••• •••• •••• 4242</p>
                    </div>
                    <Button variant="outline" size="sm">
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Update
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}