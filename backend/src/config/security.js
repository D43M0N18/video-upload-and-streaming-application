/**
 * Security Configuration
 * Centralized security settings for the application
 */

/**
 * CORS Configuration
 */
export const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [
      'http://localhost:3000',
      'http://localhost:5173'
    ];
    
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['X-Total-Count', 'X-Page-Count']
};

/**
 * Helmet Security Headers Configuration
 */
export const helmetOptions = {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"]
    }
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  referrerPolicy: {
    policy: 'strict-origin-when-cross-origin'
  },
  noSniff: true,
  xssFilter: true,
  hidePoweredBy: true
};

/**
 * Rate Limiting Configuration
 */
export const rateLimitConfig = {
  // Global rate limit
  global: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false
  },
  
  // Auth endpoints (more restrictive)
  auth: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // limit each IP to 5 login attempts per windowMs
    skipSuccessfulRequests: true,
    message: 'Too many login attempts, please try again later.'
  },
  
  // Admin endpoints (most restrictive)
  admin: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 50, // limit each IP to 50 requests per windowMs
    message: 'Too many admin requests, please try again later.'
  },
  
  // Upload endpoints
  upload: {
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // limit each IP to 10 uploads per hour
    message: 'Upload limit exceeded, please try again later.'
  }
};

/**
 * Session Configuration
 */
export const sessionConfig = {
  secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production', // require HTTPS in production
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    sameSite: 'strict'
  },
  name: 'sessionId' // Don't use default session cookie name
};

/**
 * Password Policy
 */
export const passwordPolicy = {
  minLength: 8,
  maxLength: 128,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: true,
  preventCommonPasswords: true,
  maxConsecutiveChars: 3
};

/**
 * Token Configuration
 */
export const tokenConfig = {
  accessToken: {
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    issuer: 'video-platform',
    audience: 'video-platform-users'
  },
  refreshToken: {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    issuer: 'video-platform',
    audience: 'video-platform-users'
  }
};

/**
 * File Upload Security
 */
export const uploadConfig = {
  maxFileSize: 5 * 1024 * 1024 * 1024, // 5GB
  allowedMimeTypes: [
    'video/mp4',
    'video/mpeg',
    'video/quicktime',
    'video/x-msvideo',
    'video/x-flv',
    'video/webm',
    'video/x-matroska'
  ],
  allowedExtensions: ['.mp4', '.mpeg', '.mov', '.avi', '.flv', '.webm', '.mkv'],
  virusScanEnabled: process.env.VIRUS_SCAN_ENABLED === 'true',
  uploadPath: process.env.UPLOAD_PATH || './uploads',
  tempPath: process.env.TEMP_PATH || './temp'
};

/**
 * Audit Log Configuration
 */
export const auditConfig = {
  retentionDays: parseInt(process.env.AUDIT_RETENTION_DAYS) || 90,
  criticalActions: [
    'user_role_change',
    'user_delete',
    'user_status_change',
    'bulk_user_update',
    'failed_login',
    'permission_change'
  ],
  sensitiveFields: [
    'password',
    'refreshToken',
    'accessToken',
    'ssn',
    'creditCard'
  ]
};

/**
 * IP Whitelisting for Admin Access
 */
export const ipWhitelist = {
  enabled: process.env.IP_WHITELIST_ENABLED === 'true',
  allowedIPs: process.env.ALLOWED_ADMIN_IPS?.split(',') || [],
  bypassInDevelopment: true
};

/**
 * Two-Factor Authentication (2FA) Configuration
 */
export const twoFactorConfig = {
  enabled: process.env.TWO_FACTOR_ENABLED === 'true',
  issuer: 'Video Platform',
  window: 1, // Allow 1 time step before/after current
  algorithm: 'sha256'
};

/**
 * Account Lockout Policy
 */
export const lockoutPolicy = {
  enabled: process.env.ACCOUNT_LOCKOUT_ENABLED === 'true',
  maxAttempts: 5,
  lockoutDuration: 30 * 60 * 1000, // 30 minutes
  resetAfterSuccess: true
};

/**
 * Encryption Configuration
 */
export const encryptionConfig = {
  algorithm: 'aes-256-gcm',
  keyLength: 32,
  ivLength: 16,
  saltLength: 64,
  iterations: 100000,
  digest: 'sha512'
};

/**
 * API Security
 */
export const apiSecurity = {
  requireApiKey: process.env.REQUIRE_API_KEY === 'true',
  apiKeyHeader: 'X-API-Key',
  requestIdHeader: 'X-Request-ID',
  correlationIdHeader: 'X-Correlation-ID'
};

/**
 * Input Validation
 */
export const validationConfig = {
  maxRequestBodySize: '10mb',
  maxJsonDepth: 10,
  maxArrayLength: 1000,
  sanitizeHtml: true,
  trimStrings: true
};

/**
 * SSL/TLS Configuration
 */
export const sslConfig = {
  enabled: process.env.SSL_ENABLED === 'true',
  cert: process.env.SSL_CERT_PATH,
  key: process.env.SSL_KEY_PATH,
  ca: process.env.SSL_CA_PATH,
  rejectUnauthorized: process.env.NODE_ENV === 'production'
};

export default {
  cors: corsOptions,
  helmet: helmetOptions,
  rateLimit: rateLimitConfig,
  session: sessionConfig,
  password: passwordPolicy,
  token: tokenConfig,
  upload: uploadConfig,
  audit: auditConfig,
  ipWhitelist,
  twoFactor: twoFactorConfig,
  lockout: lockoutPolicy,
  encryption: encryptionConfig,
  api: apiSecurity,
  validation: validationConfig,
  ssl: sslConfig
};
