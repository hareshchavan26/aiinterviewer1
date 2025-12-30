import dotenv from 'dotenv';
// Load environment variables
dotenv.config();
const getEnvVar = (name, defaultValue) => {
    const value = process.env[name];
    if (value === undefined) {
        if (defaultValue !== undefined) {
            return defaultValue;
        }
        throw new Error(`Environment variable ${name} is required`);
    }
    return value;
};
const getEnvVarAsNumber = (name, defaultValue) => {
    const value = process.env[name];
    if (value === undefined) {
        if (defaultValue !== undefined) {
            return defaultValue;
        }
        throw new Error(`Environment variable ${name} is required`);
    }
    const parsed = parseInt(value, 10);
    if (isNaN(parsed)) {
        throw new Error(`Environment variable ${name} must be a number`);
    }
    return parsed;
};
const getEnvVarAsBoolean = (name, defaultValue) => {
    const value = process.env[name];
    if (value === undefined) {
        if (defaultValue !== undefined) {
            return defaultValue;
        }
        throw new Error(`Environment variable ${name} is required`);
    }
    return value.toLowerCase() === 'true';
};
export const config = {
    port: getEnvVarAsNumber('PORT', 3000),
    nodeEnv: getEnvVar('NODE_ENV', 'development'),
    baseUrl: getEnvVar('BASE_URL', 'http://localhost:3000'),
    frontendUrl: getEnvVar('FRONTEND_URL', 'http://localhost:3001'),
    auth: {
        jwtSecret: getEnvVar('JWT_SECRET'),
        jwtAccessTokenExpiresIn: getEnvVar('JWT_ACCESS_TOKEN_EXPIRES_IN', '15m'),
        jwtRefreshTokenExpiresIn: getEnvVar('JWT_REFRESH_TOKEN_EXPIRES_IN', '7d'),
        bcryptRounds: getEnvVarAsNumber('BCRYPT_ROUNDS', 12),
        sessionMaxAge: getEnvVarAsNumber('SESSION_MAX_AGE', 86400000), // 24 hours
    },
    database: {
        host: getEnvVar('DB_HOST', 'localhost'),
        port: getEnvVarAsNumber('DB_PORT', 5432),
        database: getEnvVar('DB_NAME', 'ai_interview_platform'),
        username: getEnvVar('DB_USER', 'postgres'),
        password: getEnvVar('DB_PASSWORD', 'postgres'),
        ssl: getEnvVarAsBoolean('DB_SSL', false),
    },
    redis: {
        host: getEnvVar('REDIS_HOST', 'localhost'),
        port: getEnvVarAsNumber('REDIS_PORT', 6379),
        password: process.env.REDIS_PASSWORD,
        db: getEnvVarAsNumber('REDIS_DB', 0),
    },
    email: {
        host: getEnvVar('SMTP_HOST'),
        port: getEnvVarAsNumber('SMTP_PORT', 587),
        secure: getEnvVarAsBoolean('SMTP_SECURE', false),
        user: getEnvVar('SMTP_USER'),
        pass: getEnvVar('SMTP_PASS'),
        from: getEnvVar('FROM_EMAIL'),
        fromName: getEnvVar('FROM_NAME', 'AI Interview Platform'),
    },
    oauth: {
        google: {
            clientId: getEnvVar('GOOGLE_CLIENT_ID'),
            clientSecret: getEnvVar('GOOGLE_CLIENT_SECRET'),
            callbackUrl: getEnvVar('GOOGLE_CALLBACK_URL', '/auth/google/callback'),
        },
        github: {
            clientId: getEnvVar('GITHUB_CLIENT_ID'),
            clientSecret: getEnvVar('GITHUB_CLIENT_SECRET'),
            callbackUrl: getEnvVar('GITHUB_CALLBACK_URL', '/auth/github/callback'),
        },
    },
};
export default config;
