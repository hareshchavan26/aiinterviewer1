// Core types for authentication service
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

// Authentication service specific types
export interface AuthConfig {
  jwtSecret: string;
  jwtAccessTokenExpiresIn: string;
  jwtRefreshTokenExpiresIn: string;
  bcryptRounds: number;
  sessionMaxAge: number;
}

export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
  ssl?: boolean;
}

export interface RedisConfig {
  host: string;
  port: number;
  password?: string;
  db?: number;
}

export interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  fromName: string;
}

export interface OAuthConfig {
  google: {
    clientId: string;
    clientSecret: string;
    callbackUrl: string;
  };
  github: {
    clientId: string;
    clientSecret: string;
    callbackUrl: string;
  };
}

export interface ServiceConfig {
  port: number;
  nodeEnv: string;
  baseUrl: string;
  frontendUrl: string;
  auth: AuthConfig;
  database: DatabaseConfig;
  redis: RedisConfig;
  email: EmailConfig;
  oauth: OAuthConfig;
}

// Request/Response types
export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface MagicLinkRequest {
  email: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

// Database models
export interface UserModel {
  id: string;
  email: string;
  password_hash?: string;
  first_name: string;
  last_name: string;
  profile_picture?: string;
  role: 'user' | 'admin' | 'moderator';
  email_verified: boolean;
  email_verification_token?: string;
  email_verification_expires_at?: Date;
  password_reset_token?: string;
  password_reset_expires_at?: Date;
  magic_link_token?: string;
  magic_link_expires_at?: Date;
  last_login_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface SessionModel {
  id: string;
  user_id: string;
  access_token: string;
  refresh_token: string;
  expires_at: Date;
  ip_address?: string;
  user_agent?: string;
  last_accessed_at: Date;
  created_at: Date;
}

export interface OAuthAccountModel {
  id: string;
  user_id: string;
  provider: string;
  provider_account_id: string;
  access_token?: string;
  refresh_token?: string;
  expires_at?: Date;
  created_at: Date;
  updated_at: Date;
}

// Service interfaces
export interface AuthRepository {
  // User operations
  createUser(userData: Partial<UserModel>): Promise<UserModel>;
  findUserById(id: string): Promise<UserModel | null>;
  findUserByEmail(email: string): Promise<UserModel | null>;
  findUserByResetToken(token: string): Promise<UserModel | null>;
  findUserByVerificationToken(token: string): Promise<UserModel | null>;
  findUserByMagicLinkToken(token: string): Promise<UserModel | null>;
  updateUser(id: string, userData: Partial<UserModel>): Promise<UserModel>;
  deleteUser(id: string): Promise<void>;
  
  // Session operations
  createSession(sessionData: Partial<SessionModel>): Promise<SessionModel>;
  findSessionById(id: string): Promise<SessionModel | null>;
  findSessionByToken(token: string): Promise<SessionModel | null>;
  updateSession(id: string, sessionData: Partial<SessionModel>): Promise<SessionModel>;
  deleteSession(id: string): Promise<void>;
  deleteUserSessions(userId: string): Promise<void>;
  
  // OAuth operations
  createOAuthAccount(accountData: Partial<OAuthAccountModel>): Promise<OAuthAccountModel>;
  findOAuthAccount(provider: string, providerId: string): Promise<OAuthAccountModel | null>;
  findOAuthAccountsByUserId(userId: string): Promise<OAuthAccountModel[]>;
  updateOAuthAccount(id: string, accountData: Partial<OAuthAccountModel>): Promise<OAuthAccountModel>;
  deleteOAuthAccount(id: string): Promise<void>;
}

export interface EmailService {
  sendVerificationEmail(email: string, token: string): Promise<void>;
  sendPasswordResetEmail(email: string, token: string): Promise<void>;
  sendMagicLinkEmail(email: string, token: string): Promise<void>;
}

export interface TokenService {
  generateAccessToken(userId: string, email: string, sessionId: string): string;
  generateRefreshToken(userId: string, email: string, sessionId: string): string;
  verifyAccessToken(token: string): { userId: string; email: string; sessionId: string };
  verifyRefreshToken(token: string): { userId: string; email: string; sessionId: string };
  generateSecureToken(): string;
}

export interface PasswordService {
  hashPassword(password: string): Promise<string>;
  comparePassword(password: string, hash: string): Promise<boolean>;
  validatePassword(password: string): boolean;
}

// OAuth interfaces
export interface OAuthProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  profilePicture?: string;
  provider: 'google' | 'github';
}

export interface OAuthCallbackRequest {
  code: string;
  state?: string;
}

export interface OAuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
}

export interface OAuthService {
  getAuthorizationUrl(state?: string): string;
  exchangeCodeForTokens(code: string): Promise<OAuthTokens>;
  getUserProfile(accessToken: string): Promise<OAuthProfile>;
}

// Re-export user profile types
export * from './user-profile';

// Re-export RBAC types
export * from './rbac';

// Error types
export class AuthError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 400
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export class ValidationError extends AuthError {
  constructor(message: string, public field?: string) {
    super(message, 'VALIDATION_ERROR', 400);
    this.name = 'ValidationError';
  }
}

export class UnauthorizedError extends AuthError {
  constructor(message: string = 'Unauthorized') {
    super(message, 'UNAUTHORIZED', 401);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends AuthError {
  constructor(message: string = 'Forbidden') {
    super(message, 'FORBIDDEN', 403);
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends AuthError {
  constructor(message: string = 'Not found') {
    super(message, 'NOT_FOUND', 404);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AuthError {
  constructor(message: string = 'Conflict') {
    super(message, 'CONFLICT', 409);
    this.name = 'ConflictError';
  }
}