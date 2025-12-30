import { Router } from 'express';
import { ValidationError, UnauthorizedError, ConflictError, NotFoundError } from '../types';
import { logger, logApiRequest } from '../utils/logger';
export const createAuthRoutes = (authService) => {
    const router = Router();
    // Middleware to log API requests
    const logRequest = (req, res, next) => {
        const start = Date.now();
        res.on('finish', () => {
            const duration = Date.now() - start;
            logApiRequest(req.method, req.path, res.statusCode, duration, req.userId);
        });
        next();
    };
    router.use(logRequest);
    // Register
    router.post('/register', async (req, res, next) => {
        try {
            const registerData = req.body;
            const ipAddress = req.ip;
            const userAgent = req.get('User-Agent');
            const result = await authService.register(registerData, ipAddress, userAgent);
            res.status(201).json({
                success: true,
                data: result,
                message: 'User registered successfully. Please check your email for verification.',
            });
        }
        catch (error) {
            next(error);
        }
    });
    // Login
    router.post('/login', async (req, res, next) => {
        try {
            const loginData = req.body;
            const ipAddress = req.ip;
            const userAgent = req.get('User-Agent');
            const result = await authService.login(loginData, ipAddress, userAgent);
            res.json({
                success: true,
                data: result,
                message: 'Login successful',
            });
        }
        catch (error) {
            next(error);
        }
    });
    // Logout
    router.post('/logout', async (req, res, next) => {
        try {
            const { sessionId } = req.body;
            const userId = req.userId; // From auth middleware
            await authService.logout(sessionId, userId);
            res.json({
                success: true,
                message: 'Logout successful',
            });
        }
        catch (error) {
            next(error);
        }
    });
    // Logout from all sessions
    router.post('/logout-all', async (req, res, next) => {
        try {
            const userId = req.userId; // From auth middleware
            if (!userId) {
                throw new UnauthorizedError('Authentication required');
            }
            await authService.logoutAll(userId);
            res.json({
                success: true,
                message: 'Logged out from all sessions',
            });
        }
        catch (error) {
            next(error);
        }
    });
    // Refresh token
    router.post('/refresh', async (req, res, next) => {
        try {
            const refreshData = req.body;
            const ipAddress = req.ip;
            const result = await authService.refreshToken(refreshData, ipAddress);
            res.json({
                success: true,
                data: result,
                message: 'Token refreshed successfully',
            });
        }
        catch (error) {
            next(error);
        }
    });
    // Forgot password
    router.post('/forgot-password', async (req, res, next) => {
        try {
            const forgotPasswordData = req.body;
            const ipAddress = req.ip;
            await authService.forgotPassword(forgotPasswordData, ipAddress);
            res.json({
                success: true,
                message: 'If an account with that email exists, a password reset link has been sent.',
            });
        }
        catch (error) {
            next(error);
        }
    });
    // Reset password
    router.post('/reset-password', async (req, res, next) => {
        try {
            const resetPasswordData = req.body;
            const ipAddress = req.ip;
            await authService.resetPassword(resetPasswordData, ipAddress);
            res.json({
                success: true,
                message: 'Password reset successfully',
            });
        }
        catch (error) {
            next(error);
        }
    });
    // Send magic link
    router.post('/magic-link', async (req, res, next) => {
        try {
            const magicLinkData = req.body;
            const ipAddress = req.ip;
            await authService.sendMagicLink(magicLinkData, ipAddress);
            res.json({
                success: true,
                message: 'If an account with that email exists, a magic link has been sent.',
            });
        }
        catch (error) {
            next(error);
        }
    });
    // Verify magic link
    router.get('/magic-link/verify', async (req, res, next) => {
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
        }
        catch (error) {
            next(error);
        }
    });
    // Verify email
    router.get('/verify-email', async (req, res, next) => {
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
        }
        catch (error) {
            next(error);
        }
    });
    // Get current user (requires authentication)
    router.get('/me', async (req, res, next) => {
        try {
            const userId = req.userId;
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
        }
        catch (error) {
            next(error);
        }
    });
    // Health check
    router.get('/health', (req, res) => {
        res.json({
            success: true,
            message: 'Auth service is healthy',
            timestamp: new Date().toISOString(),
        });
    });
    return router;
};
// Error handling middleware
export const errorHandler = (error, req, res, next) => {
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
