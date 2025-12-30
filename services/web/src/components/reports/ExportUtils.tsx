'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { 
  Download, 
  FileText, 
  Share2, 
  Mail, 
  Link,
  CheckCircle,
  X
} from 'lucide-react';

interface ExportData {
  reports?: any[];
  progressData?: any;
  sessionData?: any;
  type: 'report' | 'progress' | 'session';
  title: string;
}

interface ExportUtilsProps {
  data: ExportData;
  onClose?: () => void;
}

export function ExportUtils({ data, onClose }: ExportUtilsProps) {
  const [exportFormat, setExportFormat] = useState<'json' | 'csv' | 'pdf'>('json');
  const [shareMethod, setShareMethod] = useState<'link' | 'email' | 'social'>('link');
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [shareableLink, setShareableLink] = useState<string | null>(null);

  const handleExport = async () => {
    setIsExporting(true);
    
    try {
      // Simulate export processing
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const exportData = {
        ...data,
        exportedAt: new Date().toISOString(),
        format: exportFormat,
        metadata: {
          platform: 'AI Mock Interview Platform',
          version: '1.0.0'
        }
      };

      let blob: Blob;
      let filename: string;
      let mimeType: string;

      switch (exportFormat) {
        case 'json':
          blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
          filename = `${data.type}-${Date.now()}.json`;
          mimeType = 'application/json';
          break;
          
        case 'csv':
          const csvContent = convertToCSV(exportData);
          blob = new Blob([csvContent], { type: 'text/csv' });
          filename = `${data.type}-${Date.now()}.csv`;
          mimeType = 'text/csv';
          break;
          
        case 'pdf':
          // For PDF, we'd typically use a library like jsPDF
          // For now, we'll create a simple text representation
          const pdfContent = generatePDFContent(exportData);
          blob = new Blob([pdfContent], { type: 'application/pdf' });
          filename = `${data.type}-${Date.now()}.pdf`;
          mimeType = 'application/pdf';
          break;
          
        default:
          throw new Error('Unsupported export format');
      }

      // Create download link
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setExportSuccess(true);
      
      // Auto-close success message after 3 seconds
      setTimeout(() => {
        setExportSuccess(false);
      }, 3000);
      
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    try {
      // Generate shareable link (in real app, this would call an API)
      const mockShareableLink = `https://interview-platform.com/shared/${data.type}/${Date.now()}`;
      setShareableLink(mockShareableLink);

      switch (shareMethod) {
        case 'link':
          await navigator.clipboard.writeText(mockShareableLink);
          break;
          
        case 'email':
          const emailSubject = encodeURIComponent(`My ${data.title} - AI Interview Platform`);
          const emailBody = encodeURIComponent(
            `Check out my interview ${data.type} from the AI Interview Platform:\n\n${mockShareableLink}\n\nGenerated on ${new Date().toLocaleDateString()}`
          );
          window.open(`mailto:?subject=${emailSubject}&body=${emailBody}`);
          break;
          
        case 'social':
          if (navigator.share) {
            await navigator.share({
              title: `My ${data.title}`,
              text: `Check out my interview ${data.type} from the AI Interview Platform!`,
              url: mockShareableLink
            });
          } else {
            // Fallback to copying link
            await navigator.clipboard.writeText(mockShareableLink);
          }
          break;
      }
    } catch (error) {
      console.error('Share failed:', error);
    }
  };

  const convertToCSV = (data: any): string => {
    // Simple CSV conversion - in real app, this would be more sophisticated
    if (data.reports) {
      const headers = ['Date', 'Role', 'Company', 'Type', 'Overall Score', 'Confidence', 'Clarity', 'Relevance', 'Structure'];
      const rows = data.reports.map((report: any) => [
        report.date,
        report.role,
        report.company,
        report.type,
        report.overallScore,
        report.scores?.confidence || '',
        report.scores?.clarity || '',
        report.scores?.relevance || '',
        report.scores?.structure || ''
      ]);
      
      return [headers, ...rows].map(row => row.join(',')).join('\n');
    }
    
    return 'No data available for CSV export';
  };

  const generatePDFContent = (data: any): string => {
    // Simple text representation for PDF - in real app, would use proper PDF generation
    return `
${data.title}
Generated on: ${new Date().toLocaleDateString()}

${JSON.stringify(data, null, 2)}
    `;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md p-6 relative">
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-2">Export & Share</h3>
          <p className="text-sm text-gray-600">{data.title}</p>
        </div>

        {exportSuccess && (
          <Alert variant="success" className="mb-4">
            <CheckCircle className="w-4 h-4" />
            Export completed successfully!
          </Alert>
        )}

        {/* Export Section */}
        <div className="mb-6">
          <h4 className="font-medium mb-3 flex items-center">
            <Download className="w-4 h-4 mr-2" />
            Export Data
          </h4>
          
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Export Format
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'json', label: 'JSON', icon: FileText },
                  { value: 'csv', label: 'CSV', icon: FileText },
                  { value: 'pdf', label: 'PDF', icon: FileText }
                ].map(format => (
                  <button
                    key={format.value}
                    onClick={() => setExportFormat(format.value as any)}
                    className={`p-3 border rounded-lg text-center transition-colors ${
                      exportFormat === format.value
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <format.icon className="w-4 h-4 mx-auto mb-1" />
                    <div className="text-xs font-medium">{format.label}</div>
                  </button>
                ))}
              </div>
            </div>
            
            <Button
              onClick={handleExport}
              disabled={isExporting}
              className="w-full"
            >
              {isExporting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Exporting...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Export {exportFormat.toUpperCase()}
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Share Section */}
        <div>
          <h4 className="font-medium mb-3 flex items-center">
            <Share2 className="w-4 h-4 mr-2" />
            Share Results
          </h4>
          
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Share Method
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'link', label: 'Copy Link', icon: Link },
                  { value: 'email', label: 'Email', icon: Mail },
                  { value: 'social', label: 'Social', icon: Share2 }
                ].map(method => (
                  <button
                    key={method.value}
                    onClick={() => setShareMethod(method.value as any)}
                    className={`p-3 border rounded-lg text-center transition-colors ${
                      shareMethod === method.value
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <method.icon className="w-4 h-4 mx-auto mb-1" />
                    <div className="text-xs font-medium">{method.label}</div>
                  </button>
                ))}
              </div>
            </div>
            
            <Button
              onClick={handleShare}
              variant="secondary"
              className="w-full"
            >
              <Share2 className="w-4 h-4 mr-2" />
              Share via {shareMethod === 'link' ? 'Link' : shareMethod === 'email' ? 'Email' : 'Social'}
            </Button>
            
            {shareableLink && (
              <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                <div className="text-xs text-gray-600 mb-1">Shareable Link:</div>
                <div className="text-sm font-mono text-gray-800 break-all">
                  {shareableLink}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Privacy Notice */}
        <div className="mt-6 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="text-xs text-yellow-800">
            <strong>Privacy Notice:</strong> Shared links expire after 30 days and can be accessed by anyone with the link. 
            Exported files contain your personal interview data.
          </div>
        </div>
      </Card>
    </div>
  );
}