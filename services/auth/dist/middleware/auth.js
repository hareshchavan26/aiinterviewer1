import { UnauthorizedError } from '../types';
import { logger } from '../utils/logger';
export const createAuthMiddleware = (tokenService) => {
    return (req, res, next) => {
        try {
            const authHeader = req.headers.authorization;
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                throw new UnauthorizedError('Authorization header required');
            }
            const token = authHeader.substring(7); // Remove 'Bearer ' prefix
            if (!token) {
                throw new UnauthorizedError('Access token required');
            }
            // Verify token
            const payload = tokenService.verifyAccessToken(token);
            // Add user data to request
            req.userId = payload.userId;
            req.userEmail = payload.email;
            req.sessionId = payload.sessionId;
            next();
        }
        catch (error) {
            logger.debug('Authentication failed', {
                error: error instanceof Error ? error.message : error,
                path: req.path,
                method: req.method,
            });
            if (error instanceof UnauthorizedError) {
                return res.status(401).json({
                    success: false,
                    error: {
                        code: 'UNAUTHORIZED',
                        message: error.message,
                    },
                });
            }
            return res.status(401).json({
                success: false,
                error: {
                    code: 'UNAUTHORIZED',
                    message: 'Invalid or expired token',
                },
            });
        }
    };
};
// Optional authentication middleware (doesn't fail if no token)
export const createOptionalAuthMiddleware = (tokenService) => {
    return (req, res, next) => {
        try {
            const authHeader = req.headers.authorization;
            if (authHeader && authHeader.startsWith('Bearer ')) {
                const token = authHeader.substring(7);
                if (token) {
                    try {
                        const payload = tokenService.verifyAccessToken(token);
                        req.userId = payload.userId;
                        req.userEmail = payload.email;
                        req.sessionId = payload.sessionId;
                    }
                    catch (error) {
                        // Ignore token errors in optional auth
                        logger.debug('Optional auth token invalid', { error });
                    }
                }
            }
            next();
        }
        catch (error) {
            // Never fail in optional auth
            next();
        }
    };
};
// Role-based authorization middleware
export const requireRole = (roles) => {
    return async (req, res, next) => {
        try {
            const userId = req.userId;
            if (!userId) {
                throw new UnauthorizedError('Authentication required');
            }
            // TODO: Fetch user role from database
            // For now, we'll assume all authenticated users have 'user' role
            const userRole = 'user';
            if (!roles.includes(userRole)) {
                return res.status(403).json({
                    success: false,
                    error: {
                        code: 'FORBIDDEN',
                        message: 'Insufficient permissions',
                    },
                });
            }
            next();
        }
        catch (error) {
            next(error);
        }
    };
};
// Rate limiting middleware
export const createRateLimitMiddleware = (windowMs = 15 * 60 * 1000, // 15 minutes
maxRequests = 100) => {
    const requests = new Map();
    return (req, res, next) => {
        const key = req.ip || 'unknown';
        const now = Date.now();
        // Clean up expired entries
        for (const [ip, data] of requests.entries()) {
            if (now > data.resetTime) {
                requests.delete(ip);
            }
        }
        // Get or create request data
        let requestData = requests.get(key);
        if (!requestData || now > requestData.resetTime) {
            requestData = {
                count: 0,
                resetTime: now + windowMs,
            };
            requests.set(key, requestData);
        }
        // Check rate limit
        if (requestData.count >= maxRequests) {
            return res.status(429).json({
                success: false,
                error: {
                    code: 'TOO_MANY_REQUESTS',
                    message: 'Rate limit exceeded',
                },
                retryAfter: Math.ceil((requestData.resetTime - now) / 1000),
            });
        }
        // Increment counter
        requestData.count++;
        // Add rate limit headers
        res.set({
            'X-RateLimit-Limit': maxRequests.toString(),
            'X-RateLimit-Remaining': (maxRequests - requestData.count).toString(),
            'X-RateLimit-Reset': new Date(requestData.resetTime).toISOString(),
        });
        next();
    };
};
// CORS middleware
export const corsMiddleware = (req, res, next) => {
    const origin = req.headers.origin;
    const allowedOrigins = [
        'http://localhost:3000',
        'http://localhost:3001',
        'https://ai-interview-platform.com',
    ];
    if (allowedOrigins.includes(origin || '')) {
        res.setHeader('Access-Control-Allow-Origin', origin || '');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours
    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }
    next();
};
// Security headers middleware
export const securityHeadersMiddleware = (req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Content-Security-Policy', "default-src 'self'");
    next();
};
// Request validation middleware
export const validateContentType = (req, res, next) => {
    if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
        const contentType = req.headers['content-type'];
        if (!contentType || !contentType.includes('application/json')) {
            return res.status(400).json({
                success: false,
                error: {
                    code: 'INVALID_CONTENT_TYPE',
                    message: 'Content-Type must be application/json',
                },
            });
        }
    }
    next();
};
