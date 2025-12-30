'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { useAuth } from '@/components/auth/SessionManager';
import { 
  ArrowLeft,
  Download, 
  Share2, 
  BarChart3,
  MessageSquare,
  TrendingUp,
  Clock,
  Target,
  Star,
  AlertCircle,
  CheckCircle,
  Eye,
  EyeOff,
  Volume2,
  VolumeX,
  Calendar,
  Award,
  FileText,
  Lightbulb
} from 'lucide-react';

interface DetailedReport {
  id: string;
  sessionId: string;
  date: Date;
  role: string;
  company: string;
  type: 'behavioral' | 'technical' | 'mixed';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  duration: number;
  overallScore: number;
  scores: {
    confidence: number;
    clarity: number;
    relevance: number;
    structure: number;
  };
  questionsAnswered: number;
  transcript: TranscriptEntry[];
  recommendations: Recommendation[];
  analysis: DetailedAnalysis;
  status: 'completed' | 'partial';
}

interface TranscriptEntry {
  id: string;
  timestamp: Date;
  speaker: 'interviewer' | 'candidate';
  text: string;
  confidence?: number;
  analysis?: {
    sentiment: 'positive' | 'neutral' | 'negative';
    keyPoints: string[];
    improvements: string[];
  };
}

interface Recommendation {
  category: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  actionItems: string[];
}

interface DetailedAnalysis {
  strengths: string[];
  weaknesses: string[];
  keyInsights: string[];
  comparisonToPrevious?: {
    scoreChange: number;
    improvementAreas: string[];
    regressionAreas: string[];
  };
}

// Mock data - in real app this would come from API
const MOCK_DETAILED_REPORT: DetailedReport = {
  id: 'rpt_001',
  sessionId: 'session_001',
  date: new Date('2024-01-15T10:30:00'),
  role: 'Software Engineer',
  company: 'Tech Corp',
  type: 'technical',
  difficulty: 'intermediate',
  duration: 45,
  overallScore: 85,
  scores: {
    confidence: 82,
    clarity: 88,
    relevance: 87,
    structure: 83
  },
  questionsAnswered: 8,
  transcript: [
    {
      id: 'trans_1',
      timestamp: new Date('2024-01-15T10:31:00'),
      speaker: 'interviewer',
      text: 'Tell me about yourself and your experience with software development.',
      analysis: {
        sentiment: 'neutral',
        keyPoints: ['Introduction question', 'Experience inquiry'],
        improvements: []
      }
    },
    {
      id: 'trans_2',
      timestamp: new Date('2024-01-15T10:31:30'),
      speaker: 'candidate',
      text: 'I have been working as a software developer for about 3 years, primarily focusing on web development using React and Node.js. I enjoy solving complex problems and building user-friendly applications.',
      confidence: 0.85,
      analysis: {
        sentiment: 'positive',
        keyPoints: ['3 years experience', 'React/Node.js expertise', 'Problem-solving focus'],
        improvements: []
      }
    },
    {
      id: 'trans_3',
      timestamp: new Date('2024-01-15T10:33:00'),
      speaker: 'interviewer',
      text: 'Can you walk me through how you would design a scalable web application?',
      analysis: {
        sentiment: 'neutral',
        keyPoints: ['System design question', 'Scalability focus'],
        improvements: []
      }
    },
    {
      id: 'trans_4',
      timestamp: new Date('2024-01-15T10:33:45'),
      speaker: 'candidate',
      text: 'Um, well, I would start by, uh, identifying the core requirements and then choose appropriate technologies. I think using microservices architecture would be good for scalability.',
      confidence: 0.65,
      analysis: {
        sentiment: 'neutral',
        keyPoints: ['Requirements analysis', 'Microservices mention'],
        improvements: []
      }
    }
  ],
  recommendations: [
    {
      category: 'Communication',
      title: 'Reduce filler words',
      description: 'You used "um" and "uh" 8 times during the interview. Practice speaking more deliberately to sound more confident.',
      priority: 'high',
      actionItems: [
        'Practice answering questions out loud daily',
        'Record yourself and count filler words',
        'Pause instead of using filler words'
      ]
    },
    {
      category: 'Technical Content',
      title: 'Provide more specific examples',
      description: 'Your answers would be stronger with concrete examples and quantifiable achievements.',
      priority: 'medium',
      actionItems: [
        'Prepare STAR method examples',
        'Include specific metrics and outcomes',
        'Practice explaining technical concepts clearly'
      ]
    }
  ],
  analysis: {
    strengths: [
      'Good technical knowledge of React and Node.js',
      'Clear understanding of scalability concepts',
      'Positive attitude and enthusiasm'
    ],
    weaknesses: [
      'Frequent use of filler words',
      'Lack of specific examples',
      'Could be more structured in responses'
    ],
    keyInsights: [
      'Strong technical foundation but needs to work on presentation',
      'Confidence decreases with complex questions',
      'Would benefit from more interview practice'
    ],
    comparisonToPrevious: {
      scoreChange: 5,
      improvementAreas: ['Technical knowledge', 'Clarity'],
      regressionAreas: ['Confidence']
    }
  },
  status: 'completed'
};

export default function DetailedReportPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [report, setReport] = useState<DetailedReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'transcript' | 'analysis' | 'recommendations'>('overview');
  const [transcriptFilter, setTranscriptFilter] = useState<'all' | 'candidate' | 'interviewer'>('all');

  useEffect(() => {
    const loadReport = async () => {
      setLoading(true);
      try {
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // In real app, fetch report by ID
        if (params.id === 'rpt_001') {
          setReport(MOCK_DETAILED_REPORT);
        } else {
          setReport(null);
        }
      } catch (error) {
        console.error('Failed to load report:', error);
        setReport(null);
      } finally {
        setLoading(false);
      }
    };

    if (isAuthenticated && params.id) {
      loadReport();
    }
  }, [isAuthenticated, params.id]);

  const handleExport = () => {
    if (!report) return;
    
    const exportData = {
      report,
      exportedAt: new Date().toISOString(),
      exportedBy: user?.email
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `detailed-report-${report.id}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `Interview Report - ${report?.role}`,
        text: `Check out my interview performance report for ${report?.role} at ${report?.company}`,
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
    }
  };

  const getScoreColor = (score: number): string => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBackground = (score: number): string => {
    if (score >= 80) return 'bg-green-100';
    if (score >= 60) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'border-red-500 bg-red-50';
      case 'medium': return 'border-yellow-500 bg-yellow-50';
      case 'low': return 'border-green-500 bg-green-50';
      default: return 'border-gray-500 bg-gray-50';
    }
  };

  const filteredTranscript = report?.transcript.filter(entry => {
    if (transcriptFilter === 'all') return true;
    return entry.speaker === transcriptFilter;
  }) || [];

  if (!isAuthenticated) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Alert variant="warning" title="Authentication Required">
            Please sign in to access your interview reports.
          </Alert>
        </div>
      </AppLayout>
    );
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Loading report...</span>
        </div>
      </AppLayout>
    );
  }

  if (!report) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Alert variant="error" title="Report Not Found">
            The requested report could not be found.
          </Alert>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-6">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Button
                  variant="secondary"
                  onClick={() => router.back()}
                  className="flex items-center"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Reports
                </Button>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">
                    {report.role} Interview Report
                  </h1>
                  <p className="text-gray-600 mt-1">
                    {report.company} • {report.date.toLocaleDateString()} • {report.duration} minutes
                  </p>
                </div>
              </div>
              
              <div className="flex space-x-3">
                <Button
                  variant="secondary"
                  onClick={handleExport}
                  className="flex items-center"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </Button>
                <Button
                  variant="secondary"
                  onClick={handleShare}
                  className="flex items-center"
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Share
                </Button>
              </div>
            </div>
          </div>

          {/* Score Overview */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
            <Card className="p-6 text-center">
              <div className={`text-4xl font-bold mb-2 ${getScoreColor(report.overallScore)}`}>
                {report.overallScore}%
              </div>
              <div className="text-sm text-gray-800 mb-2">Overall Score</div>
              {report.analysis.comparisonToPrevious && (
                <div className={`text-xs mt-1 ${report.analysis.comparisonToPrevious.scoreChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {report.analysis.comparisonToPrevious.scoreChange >= 0 ? '+' : ''}{report.analysis.comparisonToPrevious.scoreChange}% from last
                </div>
              )}
            </Card>
            
            {Object.entries(report.scores).map(([key, score]) => (
              <Card key={key} className="p-6 text-center">
                <div className={`text-2xl font-bold mb-2 ${getScoreColor(score)}`}>
                  {score}%
                </div>
                <div className="text-sm text-gray-800 capitalize">{key}</div>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                  <div
                    className={`h-2 rounded-full ${score >= 80 ? 'bg-green-500' : score >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`}
                    style={{ width: `${score}%` }}
                  ></div>
                </div>
              </Card>
            ))}
          </div>

          {/* Tabs */}
          <div className="border-b border-gray-200 mb-8">
            <nav className="-mb-px flex space-x-8">
              {[
                { id: 'overview', label: 'Overview', icon: BarChart3 },
                { id: 'transcript', label: 'Transcript', icon: MessageSquare },
                { id: 'analysis', label: 'Analysis', icon: TrendingUp },
                { id: 'recommendations', label: 'Summary', icon: Lightbulb }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <tab.icon className="w-4 h-4 mr-2" />
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Session Details */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <FileText className="w-5 h-5 mr-2" />
                  Session Details
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Interview Type</span>
                    <span className="font-medium capitalize">{report.type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Difficulty</span>
                    <span className="font-medium capitalize">{report.difficulty}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Questions Answered</span>
                    <span className="font-medium">{report.questionsAnswered}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Duration</span>
                    <span className="font-medium">{report.duration} minutes</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status</span>
                    <span className={`font-medium ${report.status === 'completed' ? 'text-green-600' : 'text-yellow-600'}`}>
                      {report.status}
                    </span>
                  </div>
                </div>
              </Card>

              {/* Key Insights */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <Lightbulb className="w-5 h-5 mr-2" />
                  Key Insights
                </h3>
                <div className="space-y-3">
                  {report.analysis.keyInsights.map((insight, index) => (
                    <div key={index} className="flex items-start">
                      <CheckCircle className="w-4 h-4 text-blue-500 mr-2 mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-gray-700">{insight}</span>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Strengths */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center text-green-600">
                  <CheckCircle className="w-5 h-5 mr-2" />
                  Strengths
                </h3>
                <div className="space-y-2">
                  {report.analysis.strengths.map((strength, index) => (
                    <div key={index} className="flex items-start">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-3 mt-2 flex-shrink-0"></div>
                      <span className="text-sm text-gray-700">{strength}</span>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Areas for Improvement */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center text-orange-600">
                  <AlertCircle className="w-5 h-5 mr-2" />
                  Areas for Improvement
                </h3>
                <div className="space-y-2">
                  {report.analysis.weaknesses.map((weakness, index) => (
                    <div key={index} className="flex items-start">
                      <div className="w-2 h-2 bg-orange-500 rounded-full mr-3 mt-2 flex-shrink-0"></div>
                      <span className="text-sm text-gray-700">{weakness}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {activeTab === 'transcript' && (
            <div className="space-y-6">
              {/* Transcript Filters */}
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Interview Transcript</h3>
                  <div className="flex space-x-2">
                    {['all', 'candidate', 'interviewer'].map(filter => (
                      <button
                        key={filter}
                        onClick={() => setTranscriptFilter(filter as any)}
                        className={`px-3 py-1 rounded text-sm font-medium ${
                          transcriptFilter === filter
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {filter === 'all' ? 'All' : filter === 'candidate' ? 'Your Responses' : 'Interviewer'}
                      </button>
                    ))}
                  </div>
                </div>
              </Card>

              {/* Transcript Entries */}
              <div className="space-y-4">
                {filteredTranscript.map(entry => (
                  <Card
                    key={entry.id}
                    className={`p-6 ${
                      entry.speaker === 'interviewer'
                        ? 'border-l-4 border-blue-500 bg-blue-50'
                        : 'border-l-4 border-green-500 bg-green-50'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center">
                        <span className="font-medium">
                          {entry.speaker === 'interviewer' ? 'AI Interviewer' : 'You'}
                        </span>
                        {entry.confidence && (
                          <span className={`ml-2 px-2 py-1 rounded text-xs ${
                            entry.confidence >= 0.8 ? 'bg-green-100 text-green-800' :
                            entry.confidence >= 0.6 ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {Math.round(entry.confidence * 100)}% confidence
                          </span>
                        )}
                      </div>
                      <span className="text-sm text-gray-500">
                        {entry.timestamp.toLocaleTimeString()}
                      </span>
                    </div>
                    
                    <p className="text-gray-900 mb-3">{entry.text}</p>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'analysis' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Performance Comparison */}
              {report.analysis.comparisonToPrevious && (
                <Card className="p-6 lg:col-span-2">
                  <h3 className="text-lg font-semibold mb-4 flex items-center">
                    <TrendingUp className="w-5 h-5 mr-2" />
                    Performance Comparison
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="text-center">
                      <div className={`text-2xl font-bold ${
                        report.analysis.comparisonToPrevious.scoreChange >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {report.analysis.comparisonToPrevious.scoreChange >= 0 ? '+' : ''}
                        {report.analysis.comparisonToPrevious.scoreChange}%
                      </div>
                      <div className="text-sm text-gray-600">Score Change</div>
                    </div>
                    
                    <div>
                      <h4 className="font-medium text-green-600 mb-2">Improvements</h4>
                      <ul className="text-sm text-gray-600 space-y-1">
                        {report.analysis.comparisonToPrevious.improvementAreas.map((area, index) => (
                          <li key={index} className="flex items-center">
                            <CheckCircle className="w-3 h-3 text-green-500 mr-2" />
                            {area}
                          </li>
                        ))}
                      </ul>
                    </div>
                    
                    <div>
                      <h4 className="font-medium text-orange-600 mb-2">Focus Areas</h4>
                      <ul className="text-sm text-gray-600 space-y-1">
                        {report.analysis.comparisonToPrevious.regressionAreas.map((area, index) => (
                          <li key={index} className="flex items-center">
                            <AlertCircle className="w-3 h-3 text-orange-500 mr-2" />
                            {area}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </Card>
              )}

              {/* Detailed Strengths */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4 text-green-600">What You Did Well</h3>
                <div className="space-y-4">
                  {report.analysis.strengths.map((strength, index) => (
                    <div key={index} className="flex items-start">
                      <Star className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-gray-800">{strength}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Detailed Weaknesses */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4 text-orange-600">Areas to Focus On</h3>
                <div className="space-y-4">
                  {report.analysis.weaknesses.map((weakness, index) => (
                    <div key={index} className="flex items-start">
                      <AlertCircle className="w-5 h-5 text-orange-500 mr-3 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-gray-800">{weakness}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {activeTab === 'recommendations' && (
            <div className="space-y-6">
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Performance Summary</h3>
                <p className="text-gray-800 mb-6">
                  Based on your interview performance, here's a summary of your key strengths and areas of focus:
                </p>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Strengths */}
                  <div className="p-6 bg-green-50 rounded-lg border border-green-200">
                    <h4 className="font-semibold text-lg text-green-800 mb-4">Key Strengths</h4>
                    <div className="space-y-3">
                      {report.analysis.strengths.map((strength, index) => (
                        <div key={index} className="flex items-start">
                          <CheckCircle className="w-4 h-4 text-green-600 mr-2 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-900">{strength}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Areas for Focus */}
                  <div className="p-6 bg-blue-50 rounded-lg border border-blue-200">
                    <h4 className="font-semibold text-lg text-blue-800 mb-4">Areas for Focus</h4>
                    <div className="space-y-3">
                      {report.analysis.weaknesses.map((weakness, index) => (
                        <div key={index} className="flex items-start">
                          <Target className="w-4 h-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-900">{weakness}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>

              {/* Next Steps */}
              <Card className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
                <h3 className="text-lg font-semibold mb-4">Ready for Your Next Interview?</h3>
                <p className="text-gray-600 mb-4">
                  Continue practicing to improve your skills and track your progress over time.
                </p>
                <div className="flex space-x-3">
                  <Button onClick={() => router.push('/interview')}>
                    Start New Interview
                  </Button>
                  <Button variant="secondary" onClick={() => router.push('/practice')}>
                    Quick Practice
                  </Button>
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}