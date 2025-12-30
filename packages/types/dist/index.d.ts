export interface User {
    id: string;
    email: string;
    passwordHash?: string;
    firstName: string;
    lastName: string;
    profilePicture?: string;
    preferences: UserPreferences;
    subscription: Subscription;
    createdAt: Date;
    updatedAt: Date;
}
export interface UserPreferences {
    defaultIndustry?: string;
    defaultRole?: string;
    notificationSettings: NotificationSettings;
    privacySettings: PrivacySettings;
}
export interface NotificationSettings {
    emailNotifications: boolean;
    pushNotifications: boolean;
    progressUpdates: boolean;
    marketingEmails: boolean;
}
export interface PrivacySettings {
    profileVisibility: 'public' | 'private';
    dataSharing: boolean;
    analyticsOptOut: boolean;
}
export interface AuthResult {
    user: User;
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
}
export interface Session {
    id: string;
    userId: string;
    accessToken: string;
    refreshToken: string;
    expiresAt: Date;
    createdAt: Date;
    lastAccessedAt: Date;
    ipAddress?: string;
    userAgent?: string;
}
export interface InterviewConfig {
    industry: string;
    role: string;
    company: string;
    difficulty: 'easy' | 'medium' | 'hard';
    questionTypes: string[];
    timeLimit: number;
    interviewerPersonality: 'friendly' | 'neutral' | 'stress';
}
export interface InterviewSession {
    id: string;
    userId: string;
    config: InterviewConfig;
    status: 'created' | 'active' | 'paused' | 'completed' | 'cancelled';
    questions: Question[];
    responses: UserResponse[];
    startTime: Date;
    endTime?: Date;
    duration: number;
    metadata: SessionMetadata;
}
export interface Question {
    id: string;
    text: string;
    type: 'behavioral' | 'technical' | 'case_study' | 'situational';
    difficulty: number;
    expectedDuration: number;
    followUpQuestions?: Question[];
}
export interface UserResponse {
    questionId: string;
    textResponse?: string;
    audioUrl?: string;
    videoUrl?: string;
    timestamp: Date;
    duration: number;
    analysis?: ResponseAnalysis;
}
export interface SessionMetadata {
    browserInfo?: string;
    deviceInfo?: string;
    networkQuality?: string;
    recordingQuality?: string;
}
export interface ResponseAnalysis {
    textAnalysis: TextAnalysis;
    speechAnalysis: SpeechAnalysis;
    emotionAnalysis: EmotionAnalysis;
    confidenceScore: number;
    overallScore: number;
}
export interface TextAnalysis {
    wordCount: number;
    sentenceCount: number;
    keywordRelevance: number;
    structureScore: number;
    clarityScore: number;
    grammarScore: number;
}
export interface SpeechAnalysis {
    pace: number;
    pauseCount: number;
    fillerWordCount: number;
    clarityScore: number;
    volumeConsistency: number;
}
export interface EmotionAnalysis {
    confidence: number;
    nervousness: number;
    enthusiasm: number;
    stress: number;
    engagement: number;
}
export interface PerformanceReport {
    id: string;
    sessionId: string;
    userId: string;
    overallScore: number;
    categoryScores: CategoryScores;
    strengths: string[];
    weaknesses: string[];
    improvementPlan: ImprovementPlan;
    benchmarkComparison: BenchmarkComparison;
    transcript: AnnotatedTranscript;
    visualComponents: VisualReportComponents;
    createdAt: Date;
}
export interface VisualReportComponents {
    scoreChart: ScoreVisualization;
    confidenceHeatmap: ConfidenceHeatmap;
    progressChart: ProgressVisualization;
    categoryBreakdown: CategoryVisualization;
}
export interface ScoreVisualization {
    type: 'radar' | 'bar' | 'gauge';
    data: ScoreDataPoint[];
    colors: string[];
    labels: string[];
}
export interface ScoreDataPoint {
    category: string;
    score: number;
    benchmark: number;
    color: string;
}
export interface ConfidenceHeatmap {
    timePoints: HeatmapPoint[];
    dimensions: {
        width: number;
        height: number;
    };
    colorScale: {
        min: string;
        max: string;
        steps: number;
    };
}
export interface HeatmapPoint {
    timestamp: number;
    confidence: number;
    contentQuality: number;
    intensity: number;
    coordinates: {
        x: number;
        y: number;
    };
}
export interface ProgressVisualization {
    type: 'line' | 'area';
    timeSeriesData: ProgressDataPoint[];
    trendLine: TrendData;
}
export interface ProgressDataPoint {
    timestamp: number;
    overallScore: number;
    categoryScores: CategoryScores;
    sessionId: string;
}
export interface TrendData {
    slope: number;
    direction: 'improving' | 'declining' | 'stable';
    confidence: number;
}
export interface CategoryVisualization {
    type: 'donut' | 'stacked-bar';
    segments: CategorySegment[];
    totalScore: number;
}
export interface CategorySegment {
    category: string;
    score: number;
    percentage: number;
    color: string;
    description: string;
}
export interface CategoryScores {
    communication: number;
    technicalAccuracy: number;
    confidence: number;
    clarity: number;
    structure: number;
    relevance: number;
}
export interface ImprovementPlan {
    priorityAreas: string[];
    recommendations: Recommendation[];
    practiceExercises: PracticeExercise[];
    estimatedTimeToImprove: number;
}
export interface Recommendation {
    category: string;
    description: string;
    actionItems: string[];
    resources: Resource[];
}
export interface PracticeExercise {
    title: string;
    description: string;
    difficulty: 'easy' | 'medium' | 'hard';
    estimatedDuration: number;
    category: string;
}
export interface Resource {
    title: string;
    url: string;
    type: 'article' | 'video' | 'course' | 'book';
}
export interface BenchmarkComparison {
    percentile: number;
    averageScore: number;
    topPerformerScore: number;
    industryAverage: number;
    roleAverage: number;
}
export interface AnnotatedTranscript {
    segments: TranscriptSegment[];
    highlights: TranscriptHighlight[];
    summary: string;
}
export interface TranscriptSegment {
    startTime: number;
    endTime: number;
    text: string;
    speaker: 'interviewer' | 'candidate';
    confidence: number;
}
export interface TranscriptHighlight {
    startTime: number;
    endTime: number;
    type: 'strength' | 'weakness' | 'improvement';
    description: string;
    color: string;
}
export interface Subscription {
    id: string;
    userId: string;
    planId: string;
    status: 'active' | 'cancelled' | 'past_due' | 'unpaid';
    currentPeriodStart: Date;
    currentPeriodEnd: Date;
    usage: UsageMetrics;
    stripeSubscriptionId: string;
}
export interface UsageMetrics {
    interviewsThisMonth: number;
    interviewsLimit: number;
    featuresUsed: string[];
    lastResetDate: Date;
}
export interface Plan {
    id: string;
    name: string;
    description: string;
    price: number;
    currency: string;
    interval: 'month' | 'year';
    features: PlanFeature[];
    limits: PlanLimits;
}
export interface PlanFeature {
    name: string;
    description: string;
    included: boolean;
}
export interface PlanLimits {
    interviewsPerMonth: number;
    recordingDuration: number;
    reportRetention: number;
    advancedAnalytics: boolean;
    prioritySupport: boolean;
}
export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    error?: ApiError;
    message?: string;
}
export interface ApiError {
    code: string;
    message: string;
    details?: Record<string, any>;
}
export interface WebRTCSignal {
    type: 'offer' | 'answer' | 'ice-candidate';
    sessionId: string;
    userId: string;
    data: any;
}
export interface MediaStreamConfig {
    audio: boolean;
    video: boolean;
    screen: boolean;
    quality: 'low' | 'medium' | 'high';
}
export interface AuthService {
    register(email: string, password: string): Promise<User>;
    login(email: string, password: string): Promise<AuthResult>;
    loginWithOAuth(provider: string, token: string): Promise<AuthResult>;
    sendMagicLink(email: string): Promise<void>;
    verifyEmail(token: string): Promise<void>;
    resetPassword(token: string, newPassword: string): Promise<void>;
    refreshToken(refreshToken: string): Promise<AuthResult>;
}
export interface InterviewService {
    createSession(config: InterviewConfig): Promise<InterviewSession>;
    startInterview(sessionId: string): Promise<void>;
    submitResponse(sessionId: string, response: UserResponse): Promise<Question>;
    pauseInterview(sessionId: string): Promise<void>;
    endInterview(sessionId: string): Promise<InterviewResult>;
    getSessionState(sessionId: string): Promise<SessionState>;
}
export interface AnalysisService {
    analyzeResponse(response: UserResponse): Promise<ResponseAnalysis>;
    generateRealTimeFeedback(sessionId: string): Promise<RealTimeFeedback>;
    createPerformanceReport(sessionId: string): Promise<PerformanceReport>;
    compareWithBenchmarks(analysis: ResponseAnalysis): Promise<BenchmarkComparison>;
}
export interface BillingService {
    createSubscription(userId: string, planId: string): Promise<Subscription>;
    trackUsage(userId: string, feature: string, amount: number): Promise<void>;
    checkFeatureAccess(userId: string, feature: string): Promise<boolean>;
    processPayment(subscriptionId: string): Promise<PaymentResult>;
    handleWebhook(event: StripeEvent): Promise<void>;
}
export interface InterviewResult {
    sessionId: string;
    finalScore: number;
    reportId: string;
    completedAt: Date;
}
export interface SessionState {
    currentQuestionIndex: number;
    timeRemaining: number;
    status: InterviewSession['status'];
    responses: UserResponse[];
}
export interface RealTimeFeedback {
    confidenceLevel: number;
    speakingPace: number;
    suggestions: string[];
    timestamp: Date;
}
export interface PaymentResult {
    success: boolean;
    transactionId?: string;
    error?: string;
}
export interface StripeEvent {
    id: string;
    type: string;
    data: any;
}
