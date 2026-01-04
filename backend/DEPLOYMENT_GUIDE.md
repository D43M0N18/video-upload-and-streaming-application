/**
 * PRODUCTION DEPLOYMENT GUIDE
 * Complete guide for deploying the admin system to production
 */

# Production Deployment Guide

## Table of Contents
1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Environment Configuration](#environment-configuration)
3. [Database Setup](#database-setup)
4. [Security Hardening](#security-hardening)
5. [Deployment Steps](#deployment-steps)
6. [Post-Deployment Verification](#post-deployment-verification)
7. [Monitoring & Maintenance](#monitoring--maintenance)
8. [Troubleshooting](#troubleshooting)

---

## Pre-Deployment Checklist

### Code Review
- [ ] All tests passing (unit, integration, E2E)
- [ ] No console.log statements in production code
- [ ] All TODO/FIXME comments resolved
- [ ] Code reviewed and approved
- [ ] Documentation up to date

### Security Audit
- [ ] All dependencies updated to latest secure versions
- [ ] Security headers configured (Helmet)
- [ ] CORS properly configured
- [ ] Rate limiting enabled
- [ ] Input validation on all endpoints
- [ ] SQL/NoSQL injection prevention
- [ ] XSS protection enabled
- [ ] CSRF protection (if using sessions)
- [ ] Sensitive data encryption

### Performance
- [ ] Database indexes created
- [ ] Query optimization completed
- [ ] Caching strategy implemented
- [ ] File upload limits configured
- [ ] Response compression enabled

### Monitoring
- [ ] Error tracking configured (e.g., Sentry)
- [ ] Performance monitoring (e.g., New Relic, Datadog)
- [ ] Log aggregation (e.g., ELK, Splunk)
- [ ] Uptime monitoring (e.g., Pingdom, UptimeRobot)
- [ ] Alerts configured for critical errors

---

## Environment Configuration

### Required Environment Variables

```bash
# Application
NODE_ENV=production
PORT=5000
API_VERSION=v1

# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/video-platform?retryWrites=true&w=majority
MONGODB_TEST_URI=mongodb://localhost:27017/video-platform-test

# JWT
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Security
SESSION_SECRET=your-super-secret-session-key
ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
ALLOWED_ADMIN_IPS=1.2.3.4,5.6.7.8  # Optional: IP whitelist for admin access
IP_WHITELIST_ENABLED=false  # Set to true to enable IP whitelist

# Rate Limiting
ENABLE_RATE_LIMITING=true
AUTH_RATE_LIMIT=5  # requests per 15 minutes
ADMIN_RATE_LIMIT=50  # requests per 15 minutes
UPLOAD_RATE_LIMIT=10  # requests per hour

# File Upload
UPLOAD_PATH=/var/www/uploads
TEMP_PATH=/var/www/temp
MAX_FILE_SIZE=5368709120  # 5GB in bytes
VIRUS_SCAN_ENABLED=false

# Email (Optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=noreply@yourdomain.com
SMTP_PASS=your-email-password
EMAIL_FROM=noreply@yourdomain.com

# Audit & Compliance
AUDIT_RETENTION_DAYS=90
ENABLE_AUDIT_LOGGING=true

# Monitoring
SENTRY_DSN=https://your-sentry-dsn
ENABLE_ERROR_TRACKING=true

# Two-Factor Authentication (Optional)
TWO_FACTOR_ENABLED=false
TWO_FACTOR_ISSUER=Video Platform

# Account Lockout
ACCOUNT_LOCKOUT_ENABLED=true
MAX_LOGIN_ATTEMPTS=5
LOCKOUT_DURATION=1800000  # 30 minutes in milliseconds

# SSL/TLS
SSL_ENABLED=true
SSL_CERT_PATH=/path/to/cert.pem
SSL_KEY_PATH=/path/to/key.pem

# Feature Flags
REQUIRE_API_KEY=false
```

### Environment Variable Management

**DO NOT commit .env files to version control!**

1. **Development**: Use `.env` file locally
2. **Staging**: Use environment variables in hosting platform
3. **Production**: Use secure secret management (AWS Secrets Manager, Azure Key Vault, etc.)

---

## Database Setup

### MongoDB Production Configuration

1. **Create Production Database**
   ```bash
   # Using MongoDB Atlas (recommended)
   - Create a new cluster
   - Set up database user with least privileges
   - Configure IP whitelist
   - Enable encryption at rest
   ```

2. **Database Indexes**
   ```javascript
   // Run this script to create indexes
   npm run db:indexes
   ```

3. **Backup Strategy**
   ```bash
   # Automated daily backups
   - Configure MongoDB Atlas automated backups
   - Retention: 7 days minimum
   - Test restore procedure monthly
   ```

4. **Connection Pooling**
   ```javascript
   // Optimize for production load
   maxPoolSize: 50
   minPoolSize: 10
   maxIdleTimeMS: 300000
   ```

---

## Security Hardening

### 1. Enable HTTPS Only
```nginx
# Nginx configuration
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;
    
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
}
```

### 2. Firewall Configuration
```bash
# UFW (Ubuntu)
sudo ufw allow 22/tcp      # SSH
sudo ufw allow 80/tcp      # HTTP (for redirect)
sudo ufw allow 443/tcp     # HTTPS
sudo ufw enable
```

### 3. Secure Headers
Already configured in `src/middleware/security.js`:
- Content-Security-Policy
- Strict-Transport-Security (HSTS)
- X-Content-Type-Options
- X-Frame-Options
- X-XSS-Protection

### 4. Admin Access Security
- Enable IP whitelist for admin endpoints
- Implement 2FA for admin accounts
- Use strong password policy
- Regular access review and audit

---

## Deployment Steps

### Option 1: Docker Deployment (Recommended)

1. **Build Docker Image**
   ```bash
   docker build -t video-platform-backend:latest .
   ```

2. **Run Container**
   ```bash
   docker run -d \
     --name video-platform-api \
     -p 5000:5000 \
     --env-file .env.production \
     --restart unless-stopped \
     video-platform-backend:latest
   ```

3. **Docker Compose**
   ```yaml
   version: '3.8'
   services:
     api:
       build: .
       ports:
         - "5000:5000"
       env_file:
         - .env.production
       restart: unless-stopped
       healthcheck:
         test: ["CMD", "curl", "-f", "http://localhost:5000/health"]
         interval: 30s
         timeout: 10s
         retries: 3
   ```

### Option 2: PM2 Deployment

1. **Install PM2**
   ```bash
   npm install -g pm2
   ```

2. **Create Ecosystem File**
   ```javascript
   // ecosystem.config.js
   module.exports = {
     apps: [{
       name: 'video-platform-api',
       script: './server.js',
       instances: 'max',
       exec_mode: 'cluster',
       env_production: {
         NODE_ENV: 'production'
       }
     }]
   };
   ```

3. **Start Application**
   ```bash
   pm2 start ecosystem.config.js --env production
   pm2 save
   pm2 startup
   ```

### Option 3: Cloud Platform Deployment

#### AWS Elastic Beanstalk
```bash
eb init -p node.js video-platform-api
eb create production-env
eb deploy
```

#### Heroku
```bash
heroku create video-platform-api
git push heroku main
heroku config:set NODE_ENV=production
```

#### Azure App Service
```bash
az webapp create --resource-group myResourceGroup --plan myAppServicePlan --name video-platform-api
az webapp deployment source config --name video-platform-api --resource-group myResourceGroup --repo-url https://github.com/user/repo --branch main
```

---

## Post-Deployment Verification

### 1. Health Check
```bash
curl https://yourdomain.com/health
# Expected: {"status":"ok","uptime":12345}
```

### 2. API Functionality
```bash
# Test authentication
curl -X POST https://yourdomain.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@test.com","password":"SecurePassword123!@#"}'

# Test admin endpoint (requires token)
curl https://yourdomain.com/api/admin/stats \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 3. Security Headers
```bash
curl -I https://yourdomain.com
# Verify presence of security headers
```

### 4. Rate Limiting
```bash
# Make multiple rapid requests
for i in {1..10}; do curl https://yourdomain.com/api/auth/login; done
# Should be rate limited after threshold
```

### 5. Audit Logs
```bash
# Check audit logs are being created
# Login to admin panel and verify recent actions are logged
```

---

## Monitoring & Maintenance

### 1. Application Monitoring

**PM2 Monitoring**
```bash
pm2 monit
pm2 logs
pm2 status
```

**Docker Monitoring**
```bash
docker stats video-platform-api
docker logs -f video-platform-api
```

### 2. Database Monitoring
- Query performance
- Connection pool usage
- Storage utilization
- Slow queries

### 3. Log Management
```javascript
// Winston logger configuration
// Logs are stored in ./logs directory
// Set up log rotation
{
  "maxsize": 10485760,  // 10MB
  "maxFiles": 10,
  "compress": true
}
```

### 4. Alerts Setup
- CPU usage > 80%
- Memory usage > 85%
- Disk usage > 90%
- Error rate > 1%
- Response time > 2s
- Failed login attempts > 10/min

### 5. Regular Maintenance Tasks

**Daily**
- Review error logs
- Monitor API performance
- Check disk space

**Weekly**
- Security patch updates
- Database performance review
- Backup verification

**Monthly**
- Full security audit
- Dependency updates
- Performance optimization
- Access rights review

---

## Troubleshooting

### Common Issues

#### 1. Application Won't Start
```bash
# Check logs
pm2 logs --err
docker logs video-platform-api

# Verify environment variables
printenv | grep -i mongodb
printenv | grep -i jwt

# Test database connection
node -e "const mongoose = require('mongoose'); mongoose.connect(process.env.MONGODB_URI).then(() => console.log('Connected')).catch(err => console.error(err));"
```

#### 2. High Memory Usage
```bash
# Restart application
pm2 restart video-platform-api

# Increase memory limit (if using Node.js)
NODE_OPTIONS="--max-old-space-size=4096" node server.js
```

#### 3. Rate Limit Issues
```bash
# Check Redis (if using Redis for rate limiting)
redis-cli
> KEYS *

# Clear rate limit
> DEL ratelimit:*
```

#### 4. Database Connection Issues
```bash
# Test connection
mongosh "MONGODB_URI"

# Check IP whitelist in MongoDB Atlas
# Verify credentials
# Check network connectivity
```

#### 5. 502 Bad Gateway
```bash
# Check if application is running
pm2 status
docker ps

# Check Nginx configuration
sudo nginx -t
sudo systemctl restart nginx

# Check firewall
sudo ufw status
```

---

## Rollback Procedure

### Docker
```bash
# Tag previous version
docker tag video-platform-backend:latest video-platform-backend:backup

# Rollback
docker stop video-platform-api
docker rm video-platform-api
docker run -d --name video-platform-api video-platform-backend:backup
```

### PM2
```bash
# Keep previous version in separate directory
pm2 delete video-platform-api
cd /path/to/previous/version
pm2 start ecosystem.config.js
```

### Git
```bash
# Revert to previous commit
git revert HEAD
git push origin main
```

---

## Security Incident Response

### If Breach Detected:

1. **Immediate Actions**
   - Isolate affected systems
   - Preserve logs and evidence
   - Notify security team

2. **Investigation**
   - Review audit logs
   - Identify breach scope
   - Determine attack vector

3. **Remediation**
   - Patch vulnerabilities
   - Reset compromised credentials
   - Update security rules

4. **Recovery**
   - Restore from clean backup
   - Verify system integrity
   - Monitor for anomalies

5. **Post-Incident**
   - Document incident
   - Update security procedures
   - Conduct team training

---

## Support & Resources

- **Documentation**: `/backend/ADMIN_README.md`
- **API Reference**: `/documentation/api.md`
- **Issue Tracker**: GitHub Issues
- **Security Contact**: security@yourdomain.com

---

**Last Updated**: 2024
**Version**: 1.0.0
