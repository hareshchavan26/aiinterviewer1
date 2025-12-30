'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { 
  FileText, 
  Download, 
  Share2, 
  Eye, 
  Calendar,
  Filter,
  Search,
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart3,
  Clock,
  Target
} from 'lucide-react';

interface Report {
  id: string;
  sessionId: string;
  title: string;
  date: Date;
  duration: number; // in minutes
  overallScore: number;
  interviewType: 'behavioral' | 'technical' | 'mixed';
  role: string;
  company: string;
  status: 'completed' | 'in-progress' | 'failed';
  scores: {
    confidence: number;
    clarity: number;
    relevance: number;
    structure: number;
  };
}

interface ReportsListProps {
  onViewReport: (reportId: string) => void;
  onExportReport: (reportId: string) => void;
  onShareReport: (reportId: string) => void;
}

// Mock data - in real app this would come from API
const MOCK_REPORTS: Report[] = [
  {
    id: 'rpt_001',
    sessionId: 'sess_001',
    title: 'Software Engineer Interview - Google',
    date: new Date('2024-01-15T14:30:00'),
    duration: 45,
    overallScore: 85,
    interviewType: 'mixed',
    role: 'Software Engineer',
    company: 'Google',
    status: 'completed',
    scores: {
      confidence: 82,
      clarity: 88,
      relevance: 85,
      structure: 85
    }
  },
  {
    id: 'rpt_002',
    sessionId: 'sess_002',
    title: 'Product Manager Interview - Startup',
    date: new Date('2024-01-14T10:15:00'),
    duration: 30,
    overallScore: 78,
    interviewType: 'behavioral',
    role: 'Product Manager',
    company: 'Startup',
    status: 'completed',
    scores: {
      confidence: 75,
      clarity: 80,
      relevance: 82,
      structure: 76
    }
  },
  {
    id: 'rpt_003',
    sessionId: 'sess_003',
    title: 'Senior Developer Interview - Microsoft',
    date: new Date('2024-01-13T16:45:00'),
    duration: 60,
    overallScore: 91,
    interviewType: 'technical',
    role: 'Senior Developer',
    company: 'Microsoft',
    status: 'completed',
    scores: {
      confidence: 89,
      clarity: 92,
      relevance: 93,
      structure: 90
    }
  },
  {
    id: 'rpt_004',
    sessionId: 'sess_004',
    title: 'Data Scientist Interview - Meta',
    date: new Date('2024-01-12T11:20:00'),
    duration: 50,
    overallScore: 73,
    interviewType: 'mixed',
    role: 'Data Scientist',
    company: 'Meta',
    status: 'completed',
    scores: {
      confidence: 70,
      clarity: 75,
      relevance: 76,
      structure: 72
    }
  },
  {
    id: 'rpt_005',
    sessionId: 'sess_005',
    title: 'Frontend Developer Interview - Netflix',
    date: new Date('2024-01-11T09:30:00'),
    duration: 40,
    overallScore: 88,
    interviewType: 'technical',
    role: 'Frontend Developer',
    company: 'Netflix',
    status: 'completed',
    scores: {
      confidence: 86,
      clarity: 90,
      relevance: 89,
      structure: 87
    }
  }
];

export function ReportsList({ onViewReport, onExportReport, onShareReport }: ReportsListProps) {
  const [reports] = useState<Report[]>(MOCK_REPORTS);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'behavioral' | 'technical' | 'mixed'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'score' | 'duration'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Filter and sort reports
  const filteredReports = reports
    .filter(report => {
      const matchesSearch = report.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           report.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           report.company.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesFilter = filterType === 'all' || report.interviewType === filterType;
      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'date':
          comparison = a.date.getTime() - b.date.getTime();
          break;
        case 'score':
          comparison = a.overallScore - b.overallScore;
          break;
        case 'duration':
          comparison = a.duration - b.duration;
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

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

  const getScoreTrend = (currentScore: number, previousScore?: number) => {
    if (!previousScore) return null;
    const diff = currentScore - previousScore;
    if (Math.abs(diff) < 2) return <Minus className="w-4 h-4 text-gray-500" />;
    return diff > 0 
      ? <TrendingUp className="w-4 h-4 text-green-500" />
      : <TrendingDown className="w-4 h-4 text-red-500" />;
  };

  const getTypeColor = (type: string): string => {
    switch (type) {
      case 'behavioral': return 'bg-blue-100 text-blue-800';
      case 'technical': return 'bg-purple-100 text-purple-800';
      case 'mixed': return 'bg-indigo-100 text-indigo-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDuration = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  // Calculate summary stats
  const totalReports = reports.length;
  const averageScore = reports.reduce((sum, report) => sum + report.overallScore, 0) / totalReports;
  const totalTime = reports.reduce((sum, report) => sum + report.duration, 0);
  const recentImprovement = reports.length >= 2 
    ? reports[0].overallScore - reports[1].overallScore 
    : 0;

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Reports</p>
              <p className="text-2xl font-bold text-gray-900">{totalReports}</p>
            </div>
            <FileText className="w-8 h-8 text-blue-600" />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Average Score</p>
              <p className={`text-2xl font-bold ${getScoreColor(averageScore)}`}>
                {averageScore.toFixed(1)}%
              </p>
            </div>
            <Target className="w-8 h-8 text-green-600" />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Practice Time</p>
              <p className="text-2xl font-bold text-gray-900">{formatDuration(totalTime)}</p>
            </div>
            <Clock className="w-8 h-8 text-purple-600" />
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Recent Improvement</p>
              <div className="flex items-center">
                <p className={`text-2xl font-bold ${recentImprovement >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {recentImprovement > 0 ? '+' : ''}{recentImprovement.toFixed(1)}%
                </p>
                {getScoreTrend(reports[0]?.overallScore || 0, reports[1]?.overallScore)}
              </div>
            </div>
            <BarChart3 className="w-8 h-8 text-yellow-600" />
          </div>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className="p-6">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex flex-col md:flex-row gap-4 flex-1">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search reports..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Filter by type */}
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Types</option>
              <option value="behavioral">Behavioral</option>
              <option value="technical">Technical</option>
              <option value="mixed">Mixed</option>
            </select>

            {/* Sort options */}
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split('-');
                setSortBy(field as any);
                setSortOrder(order as any);
              }}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
              <option value="score-desc">Highest Score</option>
              <option value="score-asc">Lowest Score</option>
              <option value="duration-desc">Longest Duration</option>
              <option value="duration-asc">Shortest Duration</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <span className="text-sm text-gray-600">
              {filteredReports.length} of {totalReports} reports
            </span>
          </div>
        </div>
      </Card>

      {/* Reports List */}
      <div className="space-y-4">
        {filteredReports.length === 0 ? (
          <Card className="p-8 text-center">
            <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No reports found</h3>
            <p className="text-gray-600">
              {searchTerm || filterType !== 'all' 
                ? 'Try adjusting your search or filter criteria.'
                : 'Complete your first interview to see reports here.'
              }
            </p>
          </Card>
        ) : (
          filteredReports.map((report, index) => (
            <Card key={report.id} className="p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">{report.title}</h3>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getTypeColor(report.interviewType)}`}>
                      {report.interviewType}
                    </span>
                    {getScoreTrend(report.overallScore, filteredReports[index + 1]?.overallScore)}
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
                    <span className="flex items-center">
                      <Calendar className="w-4 h-4 mr-1" />
                      {report.date.toLocaleDateString()}
                    </span>
                    <span className="flex items-center">
                      <Clock className="w-4 h-4 mr-1" />
                      {formatDuration(report.duration)}
                    </span>
                    <span>{report.role} at {report.company}</span>
                  </div>

                  {/* Score breakdown */}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    <div className="text-center">
                      <div className={`text-2xl font-bold ${getScoreColor(report.overallScore)}`}>
                        {report.overallScore}%
                      </div>
                      <div className="text-xs text-gray-600">Overall</div>
                    </div>
                    
                    {Object.entries(report.scores).map(([key, score]) => (
                      <div key={key} className="text-center">
                        <div className={`text-lg font-semibold ${getScoreColor(score)}`}>
                          {score}%
                        </div>
                        <div className="text-xs text-gray-600 capitalize">{key}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 ml-4">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onViewReport(report.id)}
                    className="flex items-center"
                  >
                    <Eye className="w-4 h-4 mr-1" />
                    View
                  </Button>
                  
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onExportReport(report.id)}
                    className="flex items-center"
                  >
                    <Download className="w-4 h-4 mr-1" />
                    Export
                  </Button>
                  
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onShareReport(report.id)}
                    className="flex items-center"
                  >
                    <Share2 className="w-4 h-4 mr-1" />
                    Share
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}