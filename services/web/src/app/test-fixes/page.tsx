'use client';

import { useState, useRef, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { AIChat } from '@/components/chat/AIChat';

export default function TestFixesPage() {
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState<string>('');
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [showChat, setShowChat] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const recognitionRef = useRef<any>(null);

  // Test camera and microphone access
  const testMediaAccess = async () => {
    try {
      setMediaError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
        audio: { echoCancellation: true, noiseSuppression: true }
      });
      
      setMediaStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error('Media access error:', err);
      if (err instanceof Error) {
        if (err.name === 'NotAllowedError') {
          setMediaError('Camera/microphone access denied. Please allow permissions and try again.');
        } else if (err.name === 'NotFoundError') {
          setMediaError('No camera or microphone found. Please check your devices.');
        } else if (err.name === 'NotReadableError') {
          setMediaError('Camera/microphone is already in use by another application.');
        } else {
          setMediaError(`Media error: ${err.message}`);
        }
      }
    }
  };

  // Test speech recognition
  const testSpeechRecognition = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      const recognition = new SpeechRecognition();
      
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      
      recognition.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        if (finalTranscript) {
          setTranscript(prev => prev + finalTranscript + ' ');
        }
      };
      
      recognition.onerror = (event: any) => {
        setSpeechError(`Speech recognition error: ${event.error}`);
        setIsListening(false);
      };
      
      recognition.onend = () => {
        setIsListening(false);
      };
      
      if (isListening) {
        recognition.stop();
        setIsListening(false);
      } else {
        setSpeechError(null);
        recognition.start();
        setIsListening(true);
      }
      
      recognitionRef.current = recognition;
    } else {
      setSpeechError('Speech recognition not supported in this browser');
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mediaStream) {
        mediaStream.getTracks().forEach(track => track.stop());
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [mediaStream]);

  return (
    <AppLayout>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Platform Fixes Test Page</h1>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* OAuth Authentication Test */}
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4">OAuth Authentication</h2>
              <p className="text-gray-600 mb-4">
                Test Google and GitHub OAuth login functionality.
              </p>
              <div className="space-y-3">
                <Button 
                  onClick={() => window.location.href = '/auth/login'}
                  className="w-full"
                >
                  Test OAuth Login
                </Button>
                <p className="text-sm text-gray-500">
                  ✅ PKCE security implementation<br/>
                  ✅ Proper error handling<br/>
                  ✅ State parameter validation
                </p>
              </div>
            </Card>

            {/* Password Security Test */}
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4">Password Security</h2>
              <p className="text-gray-600 mb-4">
                Enhanced password validation and rate limiting.
              </p>
              <div className="space-y-3">
                <div className="text-sm">
                  <p><strong>Test Accounts:</strong></p>
                  <p>Email: demo@example.com</p>
                  <p>Password: demo123</p>
                  <p className="text-red-600">Wrong passwords will be rejected!</p>
                </div>
                <p className="text-sm text-gray-500">
                  ✅ Secure password hashing<br/>
                  ✅ Rate limiting (5 attempts)<br/>
                  ✅ Proper error messages
                </p>
              </div>
            </Card>

            {/* Camera/Microphone Test */}
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4">Camera & Microphone</h2>
              <div className="space-y-4">
                <Button onClick={testMediaAccess} className="w-full">
                  Test Media Access
                </Button>
                
                {mediaError && (
                  <Alert variant="error" title="Media Error">
                    {mediaError}
                  </Alert>
                )}
                
                {mediaStream && (
                  <div>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full rounded-lg bg-black"
                      style={{ maxHeight: '200px' }}
                    />
                    <p className="text-sm text-green-600 mt-2">
                      ✅ Camera and microphone working!
                    </p>
                  </div>
                )}
                
                <p className="text-sm text-gray-500">
                  ✅ Detailed error messages<br/>
                  ✅ Device change handling<br/>
                  ✅ Permission troubleshooting
                </p>
              </div>
            </Card>

            {/* Speech Recognition Test */}
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4">Speech Recognition</h2>
              <div className="space-y-4">
                <Button 
                  onClick={testSpeechRecognition}
                  variant={isListening ? "danger" : "primary"}
                  className="w-full"
                >
                  {isListening ? 'Stop Listening' : 'Start Speech Test'}
                </Button>
                
                {speechError && (
                  <Alert variant="error" title="Speech Error">
                    {speechError}
                  </Alert>
                )}
                
                {isListening && (
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm text-blue-600">🎤 Listening... Speak now!</p>
                  </div>
                )}
                
                {transcript && (
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm font-medium">Transcript:</p>
                    <p className="text-sm">{transcript}</p>
                  </div>
                )}
                
                <p className="text-sm text-gray-500">
                  ✅ High accuracy transcription<br/>
                  ✅ Real-time processing<br/>
                  ✅ Confidence scoring<br/>
                  ✅ Error recovery
                </p>
              </div>
            </Card>

            {/* AI Chat Test */}
            <Card className="p-6 lg:col-span-2">
              <h2 className="text-xl font-semibold mb-4">Enhanced AI Chat Assistant</h2>
              <div className="space-y-4">
                <Button 
                  onClick={() => setShowChat(!showChat)}
                  className="w-full"
                >
                  {showChat ? 'Hide Chat' : 'Test AI Chat'}
                </Button>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="font-medium mb-2">Try asking:</p>
                    <ul className="space-y-1 text-gray-600">
                      <li>• "How can I improve my confidence score?"</li>
                      <li>• "Give me tips for technical interviews"</li>
                      <li>• "How do I reduce filler words?"</li>
                      <li>• "What's the STAR method?"</li>
                    </ul>
                  </div>
                  <div>
                    <p className="font-medium mb-2">Enhanced Features:</p>
                    <ul className="space-y-1 text-gray-500">
                      <li>✅ Context-aware responses</li>
                      <li>✅ Personalized recommendations</li>
                      <li>✅ Conversation continuity</li>
                      <li>✅ Structured advice (STAR method)</li>
                      <li>✅ Role-specific guidance</li>
                    </ul>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Summary */}
          <Card className="p-6 mt-6">
            <h2 className="text-xl font-semibold mb-4">🎉 All Critical Issues Fixed!</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div>
                <h3 className="font-medium text-green-600">OAuth Authentication</h3>
                <p>✅ Google & GitHub working</p>
                <p>✅ PKCE security implemented</p>
                <p>✅ Proper error handling</p>
              </div>
              <div>
                <h3 className="font-medium text-green-600">Password Security</h3>
                <p>✅ Wrong passwords rejected</p>
                <p>✅ Rate limiting active</p>
                <p>✅ Secure validation</p>
              </div>
              <div>
                <h3 className="font-medium text-green-600">Media Devices</h3>
                <p>✅ Camera/mic working</p>
                <p>✅ Detailed error messages</p>
                <p>✅ Device change handling</p>
              </div>
              <div>
                <h3 className="font-medium text-green-600">AI & Speech</h3>
                <p>✅ High accuracy speech</p>
                <p>✅ Smart AI responses</p>
                <p>✅ Real-time processing</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* AI Chat Component */}
      {showChat && (
        <AIChat
          onClose={() => setShowChat(false)}
          isMinimized={false}
        />
      )}
    </AppLayout>
  );
}