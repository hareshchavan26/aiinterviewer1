import { Router, Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth';
import { 
  RegisterRequest,
  LoginRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  MagicLinkRequest,
  RefreshTokenRequest,
  OAuthCallbackRequest,
  ValidationError,
  UnauthorizedError,
  ConflictError,
  NotFoundError
} from '../types';
import { logger, logApiRequest } from '../utils/logger';

export const createAuthRoutes = (authService: AuthService): Router => {
  const router = Router();

  // Middleware to log API requests
  const logRequest = (req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      logApiRequest(req.method, req.path, res.statusCode, duration, (req as any).userId);
    });
    next();
  };

  router.use(logRequest);

  // Register
  router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const registerData: RegisterRequest = req.body;
      const ipAddress = req.ip;
      const userAgent = req.get('User-Agent');

      const result = await authService.register(registerData, ipAddress, userAgent);

      res.status(201).json({
        success: true,
        data: result,
        message: 'User registered successfully. Please check your email for verification.',
      });
    } catch (error) {
      next(error);
    }
  });

  // Login
  router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const loginData: LoginRequest = req.body;
      const ipAddress = req.ip;
      const userAgent = req.get('User-Agent');

      const result = await authService.login(loginData, ipAddress, userAgent);

      res.json({
        success: true,
        data: result,
        message: 'Login successful',
      });
    } catch (error) {
      next(error);
    }
  });

  // Logout
  router.post('/logout', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { sessionId } = req.body;
      const userId = (req as any).userId; // From auth middleware

      await authService.logout(sessionId, userId);

      res.json({
        success: true,
        message: 'Logout successful',
      });
    } catch (error) {
      next(error);
    }
  });

  // Logout from all sessions
  router.post('/logout-all', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId; // From auth middleware

      if (!userId) {
        throw new UnauthorizedError('Authentication required');
      }

      await authService.logoutAll(userId);

      res.json({
        success: true,
        message: 'Logged out from all sessions',
      });
    } catch (error) {
      next(error);
    }
  });

  // Refresh token
  router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const refreshData: RefreshTokenRequest = req.body;
      const ipAddress = req.ip;

      const result = await authService.refreshToken(refreshData, ipAddress);

      res.json({
        success: true,
        data: result,
        message: 'Token refreshed successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  // Forgot password
  router.post('/forgot-password', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const forgotPasswordData: ForgotPasswordRequest = req.body;
      const ipAddress = req.ip;

      await authService.forgotPassword(forgotPasswordData, ipAddress);

      res.json({
        success: true,
        message: 'If an account with that email exists, a password reset link has been sent.',
      });
    } catch (error) {
      next(error);
    }
  });

  // Reset password
  router.post('/reset-password', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const resetPasswordData: ResetPasswordRequest = req.body;
      const ipAddress = req.ip;

      await authService.resetPassword(resetPasswordData, ipAddress);

      res.json({
        success: true,
        message: 'Password reset successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  // Send magic link
  router.post('/magic-link', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const magicLinkData: MagicLinkRequest = req.body;
      const ipAddress = req.ip;

      await authService.sendMagicLink(magicLinkData, ipAddress);

      res.json({
        success: true,
        message: 'If an account with that email exists, a magic link has been sent.',
      });
    } catch (error) {
      next(error);
    }
  });

  // Verify magic link
  router.get('/magic-link/verify', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { token, email } = req.query;
      const ipAddress = req.ip;
      const userAgent = req.get('User-Agent');

      if (!token || !email || typeof token !== 'string' || typeof email !== 'string') {
        throw new ValidationError('Token and email are required');
      }

      const result = await authService.verifyMagicLink(token, email, ipAddress, userAgent);

      res.json({
        success: true,
        data: result,
        message: 'Magic link login successful',
      });
    } catch (error) {
      next(error);
    }
  });

  // Verify email
  router.get('/verify-email', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { token } = req.query;

      if (!token || typeof token !== 'string') {
        throw new ValidationError('Verification token is required');
      }

      await authService.verifyEmail(token);

      res.json({
        success: true,
        message: 'Email verified successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  // Get current user (requires authentication)
  router.get('/me', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;

      if (!userId) {
        throw new UnauthorizedError('Authentication required');
      }

      // This would typically fetch user details from the repository
      // For now, we'll return a placeholder response
      res.json({
        success: true,
        data: {
          userId,
          message: 'User details would be returned here',
        },
      });
    } catch (error) {
      next(error);
    }
  });

  // OAuth routes
  router.get('/oauth/:provider/authorize', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const provider = req.params.provider as 'google' | 'github';
      const state = req.query.state as string;
      
      if (!['google', 'github'].includes(provider)) {
        return res.status(400).json({ 
          success: false,
          error: 'Invalid OAuth provider. Supported providers: google, github' 
        });
      }

      const authUrl = await authService.getOAuthAuthorizationUrl(provider, state);
      
      res.json({
        success: true,
        data: { authUrl },
        message: `${provider} authorization URL generated successfully`,
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/oauth/:provider/callback', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const provider = req.params.provider as 'google' | 'github';
      const ipAddress = req.ip;
      const userAgent = req.get('User-Agent');
      
      if (!['google', 'github'].includes(provider)) {
        return res.status(400).json({ 
          success: false,
          error: 'Invalid OAuth provider. Supported providers: google, github' 
        });
      }

      const result = await authService.handleOAuthCallback(provider, req.body, ipAddress, userAgent);
      
      res.json({
        success: true,
        data: result,
        message: `${provider} OAuth login successful`,
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/oauth/:provider/link', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const provider = req.params.provider as 'google' | 'github';
      const userId = (req as any).userId; // From auth middleware
      const ipAddress = req.ip;
      const userAgent = req.get('User-Agent');
      
      if (!userId) {
        return res.status(401).json({ 
          success: false,
          error: 'Authentication required' 
        });
      }
      
      if (!['google', 'github'].includes(provider)) {
        return res.status(400).json({ 
          success: false,
          error: 'Invalid OAuth provider. Supported providers: google, github' 
        });
      }

      await authService.linkOAuthAccount(userId, provider, req.body, ipAddress, userAgent);
      
      res.json({
        success: true,
        message: `${provider} account linked successfully`,
      });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/oauth/:provider/unlink', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const provider = req.params.provider as 'google' | 'github';
      const userId = (req as any).userId; // From auth middleware
      const ipAddress = req.ip;
      const userAgent = req.get('User-Agent');
      
      if (!userId) {
        return res.status(401).json({ 
          success: false,
          error: 'Authentication required' 
        });
      }
      
      if (!['google', 'github'].includes(provider)) {
        return res.status(400).json({ 
          success: false,
          error: 'Invalid OAuth provider. Supported providers: google, github' 
        });
      }

      await authService.unlinkOAuthAccount(userId, provider, ipAddress, userAgent);
      
      res.json({
        success: true,
        message: `${provider} account unlinked successfully`,
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/oauth/accounts', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId; // From auth middleware
      
      if (!userId) {
        return res.status(401).json({ 
          success: false,
          error: 'Authentication required' 
        });
      }

      const linkedAccounts = await authService.getLinkedOAuthAccounts(userId);
      
      res.json({
        success: true,
        data: { linkedAccounts },
        message: 'Linked OAuth accounts retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/oauth/providers', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const providers = authService.getEnabledOAuthProviders();
      
      res.json({
        success: true,
        data: { providers },
        message: 'Available OAuth providers retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  });

  // Health check
  router.get('/health', (req: Request, res: Response) => {
    res.json({
      success: true,
      message: 'Auth service is healthy',
      timestamp: new Date().toISOString(),
    });
  });

  return router;
};

// Error handling middleware
export const errorHandler = (error: Error, req: Request, res: Response, next: NextFunction) => {
  logger.error('API Error', { 
    error: error.message, 
    stack: error.stack, 
    path: req.path, 
    method: req.method,
    body: req.body,
    query: req.query,
  });

  if (error instanceof ValidationError) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: error.message,
        field: error.field,
      },
    });
  }

  if (error instanceof UnauthorizedError) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: error.message,
      },
    });
  }

  if (error instanceof ConflictError) {
    return res.status(409).json({
      success: false,
      error: {
        code: 'CONFLICT',
        message: error.message,
      },
    });
  }

  if (error instanceof NotFoundError) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: error.message,
      },
    });
  }

  // Default error
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An internal server error occurred',
    },
  });
};