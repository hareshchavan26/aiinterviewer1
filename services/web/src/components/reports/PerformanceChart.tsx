'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { 
  BarChart3, 
  TrendingUp, 
  Calendar, 
  Filter,
  Download
} from 'lucide-react';

interface ChartData {
  date: Date;
  overallScore: number;
  confidence: number;
  clarity: number;
  relevance: number;
  structure: number;
}

interface PerformanceChartProps {
  data: ChartData[];
  title?: string;
  height?: number;
}

export function PerformanceChart({ 
  data, 
  title = "Performance Over Time",
  height = 300 
}: PerformanceChartProps) {
  const [selectedMetric, setSelectedMetric] = useState<'overall' | 'confidence' | 'clarity' | 'relevance' | 'structure'>('overall');
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'quarter'>('month');

  const metrics = [
    { key: 'overall', label: 'Overall Score', color: 'bg-blue-500' },
    { key: 'confidence', label: 'Confidence', color: 'bg-green-500' },
    { key: 'clarity', label: 'Clarity', color: 'bg-purple-500' },
    { key: 'relevance', label: 'Relevance', color: 'bg-yellow-500' },
    { key: 'structure', label: 'Structure', color: 'bg-red-500' }
  ];

  const getMetricValue = (item: ChartData, metric: string): number => {
    switch (metric) {
      case 'overall': return item.overallScore;
      case 'confidence': return item.confidence;
      case 'clarity': return item.clarity;
      case 'relevance': return item.relevance;
      case 'structure': return item.structure;
      default: return item.overallScore;
    }
  };

  const maxValue = Math.max(...data.map(item => getMetricValue(item, selectedMetric)));
  const minValue = Math.min(...data.map(item => getMetricValue(item, selectedMetric)));
  const range = maxValue - minValue;

  const getBarHeight = (value: number): number => {
    if (range === 0) return 50;
    return ((value - minValue) / range) * 80 + 20; // 20-100% height
  };

  const getScoreColor = (score: number): string => {
    if (score >= 80) return 'bg-green-500';
    if (score >= 60) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const calculateTrend = (): { direction: 'up' | 'down' | 'stable'; percentage: number } => {
    if (data.length < 2) return { direction: 'stable', percentage: 0 };
    
    const recent = getMetricValue(data[data.length - 1], selectedMetric);
    const previous = getMetricValue(data[data.length - 2], selectedMetric);
    const change = recent - previous;
    
    if (Math.abs(change) < 2) return { direction: 'stable', percentage: 0 };
    return {
      direction: change > 0 ? 'up' : 'down',
      percentage: Math.abs(change)
    };
  };

  const trend = calculateTrend();
  const currentMetric = metrics.find(m => m.key === selectedMetric);

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold flex items-center">
            <BarChart3 className="w-5 h-5 mr-2" />
            {title}
          </h3>
          <div className="flex items-center mt-2 text-sm text-gray-600">
            <span className="mr-4">
              Current: {data.length > 0 ? getMetricValue(data[data.length - 1], selectedMetric) : 0}%
            </span>
            {trend.direction !== 'stable' && (
              <div className={`flex items-center ${
                trend.direction === 'up' ? 'text-green-600' : 'text-red-600'
              }`}>
                <TrendingUp className={`w-4 h-4 mr-1 ${trend.direction === 'down' ? 'rotate-180' : ''}`} />
                {trend.direction === 'up' ? '+' : '-'}{trend.percentage.toFixed(1)}%
              </div>
            )}
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as any)}
            className="px-3 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="week">Last Week</option>
            <option value="month">Last Month</option>
            <option value="quarter">Last Quarter</option>
          </select>
          
          <Button variant="secondary" size="sm">
            <Download className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Metric Selector */}
      <div className="flex flex-wrap gap-2 mb-6">
        {metrics.map((metric) => (
          <button
            key={metric.key}
            onClick={() => setSelectedMetric(metric.key as any)}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              selectedMetric === metric.key
                ? 'bg-blue-100 text-blue-700 border border-blue-300'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <div className={`inline-block w-2 h-2 rounded-full mr-2 ${metric.color}`}></div>
            {metric.label}
          </button>
        ))}
      </div>

      {/* Chart */}
      <div className="relative" style={{ height: `${height}px` }}>
        {data.length === 0 ? (
          <div className="flex items-center justify-center h-full bg-gray-50 rounded-lg">
            <div className="text-center">
              <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-600">No data available</p>
              <p className="text-sm text-gray-500">Complete some interviews to see your progress</p>
            </div>
          </div>
        ) : (
          <div className="flex items-end justify-between h-full px-4">
            {data.map((item, index) => {
              const value = getMetricValue(item, selectedMetric);
              const barHeight = getBarHeight(value);
              
              return (
                <div key={index} className="flex flex-col items-center group cursor-pointer">
                  {/* Tooltip */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-gray-800 text-white text-xs rounded py-1 px-2 mb-2 whitespace-nowrap">
                    {item.date.toLocaleDateString()}: {value}%
                  </div>
                  
                  {/* Bar */}
                  <div
                    className={`w-8 rounded-t transition-all duration-300 group-hover:opacity-80 ${
                      selectedMetric === 'overall' 
                        ? getScoreColor(value)
                        : currentMetric?.color || 'bg-blue-500'
                    }`}
                    style={{ height: `${barHeight}%` }}
                  ></div>
                  
                  {/* Date Label */}
                  <div className="text-xs text-gray-500 mt-2 transform -rotate-45 origin-left">
                    {item.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        
        {/* Y-axis labels */}
        {data.length > 0 && (
          <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-xs text-gray-500 -ml-8">
            <span>{maxValue}%</span>
            <span>{Math.round((maxValue + minValue) / 2)}%</span>
            <span>{minValue}%</span>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="mt-4 pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between text-sm text-gray-600">
          <div className="flex items-center space-x-4">
            <span>Sessions: {data.length}</span>
            <span>
              Average: {data.length > 0 
                ? (data.reduce((sum, item) => sum + getMetricValue(item, selectedMetric), 0) / data.length).toFixed(1)
                : 0}%
            </span>
          </div>
          <div className="flex items-center">
            <Calendar className="w-4 h-4 mr-1" />
            {data.length > 0 && (
              <span>
                {data[0].date.toLocaleDateString()} - {data[data.length - 1].date.toLocaleDateString()}
              </span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}