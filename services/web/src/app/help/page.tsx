'use client';

import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { 
  HelpCircle, 
  MessageCircle, 
  Mail, 
  Phone, 
  Book, 
  Video,
  Mic,
  Camera,
  Settings,
  CreditCard,
  Shield,
  ChevronRight
} from 'lucide-react';

export default function HelpPage() {
  const faqs = [
    {
      question: "How do I start my first interview?",
      answer: "Go to the Dashboard and click 'Start AI Interview'. Choose your role, company, and interview type, then click 'Begin Interview'. Make sure your camera and microphone are working!"
    },
    {
      question: "Why isn't my camera working?",
      answer: "Check that you've allowed camera permissions in your browser. Click the camera icon in your address bar and select 'Allow'. Also make sure no other applications are using your camera."
    },
    {
      question: "How do I navigate between questions?",
      answer: "During an interview, use the 'Previous' and 'Next' buttons in the control panel, or the arrow buttons on the AI interviewer screen to move between questions."
    },
    {
      question: "What's the difference between Free and Pro plans?",
      answer: "Free plan includes 5 interviews per month with basic reports. Pro plan offers unlimited interviews, advanced analytics, video analysis, custom scenarios, and priority support."
    },
    {
      question: "How accurate is the speech recognition?",
      answer: "Our speech recognition is highly accurate and includes confidence scoring. Speak clearly into your microphone for best results. The system automatically handles pauses and filler words."
    },
    {
      question: "Can I practice specific types of interviews?",
      answer: "Yes! You can choose from behavioral, technical, or mixed interview types. Pro users can also create custom interview scenarios tailored to specific roles and companies."
    },
    {
      question: "How do I export my interview reports?",
      answer: "Go to the Reports page and click the 'Export' button on any report. You can download as PDF for sharing or CSV for data analysis. Pro users get additional export options."
    },
    {
      question: "Is my interview data secure?",
      answer: "Absolutely! All data is encrypted in transit and at rest. We follow industry-standard security practices and never share your personal interview data with third parties."
    }
  ];

  const troubleshooting = [
    {
      icon: Camera,
      title: "Camera Issues",
      description: "Camera not working or showing black screen",
      solutions: [
        "Check browser permissions for camera access",
        "Close other applications using the camera",
        "Try refreshing the page",
        "Restart your browser"
      ]
    },
    {
      icon: Mic,
      title: "Microphone Problems",
      description: "Audio not being detected or poor quality",
      solutions: [
        "Check microphone permissions in browser",
        "Test microphone in system settings",
        "Adjust microphone gain in Settings",
        "Use headphones to reduce echo"
      ]
    },
    {
      icon: Video,
      title: "Interview Won't Start",
      description: "Stuck on loading or connection issues",
      solutions: [
        "Check your internet connection",
        "Disable browser extensions temporarily",
        "Clear browser cache and cookies",
        "Try using Chrome or Edge browser"
      ]
    },
    {
      icon: Settings,
      title: "Performance Issues",
      description: "Slow loading or laggy interface",
      solutions: [
        "Close unnecessary browser tabs",
        "Check available system memory",
        "Lower camera resolution in Settings",
        "Use a wired internet connection"
      ]
    }
  ];

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Help & Support</h1>
          <p className="text-gray-600 mt-2">Get help with using the AI Interview platform</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <MessageCircle className="w-5 h-5 mr-2" />
                Live Chat
              </CardTitle>
              <CardDescription>Get instant help from our support team</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full">
                Start Chat
              </Button>
              <p className="text-xs text-gray-500 mt-2 text-center">
                Available 9 AM - 6 PM EST
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Mail className="w-5 h-5 mr-2" />
                Email Support
              </CardTitle>
              <CardDescription>Send us a detailed message</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full">
                <Mail className="w-4 h-4 mr-2" />
                support@aiinterview.com
              </Button>
              <p className="text-xs text-gray-500 mt-2 text-center">
                Response within 24 hours
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Book className="w-5 h-5 mr-2" />
                Documentation
              </CardTitle>
              <CardDescription>Comprehensive guides and tutorials</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full">
                <Book className="w-4 h-4 mr-2" />
                View Docs
              </Button>
              <p className="text-xs text-gray-500 mt-2 text-center">
                Step-by-step guides
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Troubleshooting */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Common Issues</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {troubleshooting.map((item, index) => {
              const Icon = item.icon;
              return (
                <Card key={index}>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Icon className="w-5 h-5 mr-2 text-blue-600" />
                      {item.title}
                    </CardTitle>
                    <CardDescription>{item.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {item.solutions.map((solution, sIndex) => (
                        <li key={sIndex} className="flex items-start">
                          <ChevronRight className="w-4 h-4 text-gray-400 mr-2 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-700">{solution}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* FAQ */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center text-lg">
                    <HelpCircle className="w-5 h-5 mr-2 text-blue-600" />
                    {faq.question}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700">{faq.answer}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Contact Information */}
        <Card>
          <CardHeader>
            <CardTitle>Still Need Help?</CardTitle>
            <CardDescription>Our support team is here to help you succeed</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <MessageCircle className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="font-semibold mb-2">Live Chat</h3>
                <p className="text-sm text-gray-600 mb-3">Get instant answers to your questions</p>
                <Button size="sm">Start Chat</Button>
              </div>
              
              <div className="text-center">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <Mail className="w-6 h-6 text-green-600" />
                </div>
                <h3 className="font-semibold mb-2">Email Support</h3>
                <p className="text-sm text-gray-600 mb-3">Detailed help via email</p>
                <Button size="sm" variant="outline">Send Email</Button>
              </div>
              
              <div className="text-center">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <Phone className="w-6 h-6 text-purple-600" />
                </div>
                <h3 className="font-semibold mb-2">Phone Support</h3>
                <p className="text-sm text-gray-600 mb-3">Pro & Enterprise customers</p>
                <Button size="sm" variant="outline">Call Us</Button>
              </div>
            </div>
            
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <h4 className="font-semibold text-gray-900 mb-2">Support Hours</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                <div>
                  <strong>Live Chat & Email:</strong><br />
                  Monday - Friday: 9 AM - 6 PM EST<br />
                  Saturday: 10 AM - 4 PM EST
                </div>
                <div>
                  <strong>Phone Support:</strong><br />
                  Monday - Friday: 9 AM - 5 PM EST<br />
                  (Pro & Enterprise only)
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}