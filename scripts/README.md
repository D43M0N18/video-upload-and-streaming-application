# Utility Scripts

This directory contains utility scripts to help with development, testing, and deployment of the Video Streaming Application.

## Available Scripts

### 1. setup-dev.sh

**Purpose:** Automates the development environment setup

**What it does:**
- Checks for required dependencies (Node.js, npm, MongoDB, FFmpeg)
- Installs backend and frontend npm packages
- Creates `.env` files from templates
- Creates necessary upload directories
- Provides next steps for getting started

**Usage:**
```bash
./scripts/setup-dev.sh
```

**Requirements:**
- macOS or Linux
- Bash shell
- Internet connection

**Note:** On first run, you may need to make it executable:
```bash
chmod +x scripts/setup-dev.sh
```

---

### 2. build-prod.sh

**Purpose:** Builds the application for production deployment

**What it does:**
- Cleans previous build artifacts
- Installs production dependencies (backend)
- Runs backend tests
- Builds frontend for production
- Creates a deployable archive (tar.gz)

**Usage:**
```bash
./scripts/build-prod.sh
```

**Output:**
- `video-streaming-[timestamp].tar.gz` - Production-ready archive

**What gets included:**
- Backend source code and dependencies
- Frontend production build (dist/)
- Documentation
- README and LICENSE
- No .env files (security)
- No node_modules (installed separately on server)

**Next Steps after build:**
1. Transfer archive to production server
2. Extract: `tar -xzf video-streaming-*.tar.gz`
3. Follow DEPLOYMENT.md

---

### 3. seed-db.sh

**Purpose:** Seeds the database with sample data for development

**What it does:**
- Connects to MongoDB
- Creates sample users (admin, user, moderator)
- Sets up sample organizations
- Provides test credentials

**Usage:**
```bash
./scripts/seed-db.sh
```

**Requirements:**
- MongoDB running locally or connection string in MONGODB_URI
- mongosh (MongoDB Shell) installed

**Sample Users Created:**
- **Admin:** admin@example.com / admin123
- **User:** user@example.com / user123
- **Moderator:** moderator@example.com / mod123

**⚠️ Security Warning:**
These are sample credentials for **development only**. Never use in production!

**Customization:**
Edit the script to modify:
- User credentials
- Organization details
- Additional sample data

---

## Script Permissions

All scripts should be executable. If not:

```bash
chmod +x scripts/*.sh
```

## Environment Variables

Scripts may use these environment variables:

| Variable | Description | Default |
|----------|-------------|---------- |
| MONGODB_URI | MongoDB connection string | mongodb://localhost:27017/videostreaming |
| NODE_ENV | Environment (dev/prod/test) | development |

Set them before running scripts:

```bash
export MONGODB_URI="mongodb://localhost:27017/mydb"
./scripts/seed-db.sh
```

## Troubleshooting

### "Permission denied" error

**Solution:**
```bash
chmod +x scripts/[script-name].sh
```

### "MongoDB connection failed"

**Solution:**
- Ensure MongoDB is running: `mongod`
- Check connection string
- Verify network connectivity

### "FFmpeg not found"

**Solution:**

**macOS:**
```bash
brew install ffmpeg
```

**Ubuntu/Debian:**
```bash
sudo apt install ffmpeg
```

**Windows:**
Download from https://ffmpeg.org/download.html

### "npm install failed"

**Solutions:**
- Clear npm cache: `npm cache clean --force`
- Delete node_modules: `rm -rf node_modules`
- Check internet connection
- Try with sudo (not recommended)

### "Tests failed during build"

**Solution:**
- Fix failing tests before building
- Or comment out test step (not recommended for production)

## Creating Custom Scripts

Follow these guidelines when adding new scripts:

### 1. File Naming
- Use lowercase with hyphens: `my-script.sh`
- Add `.sh` extension
- Descriptive names

### 2. File Header
```bash
#!/bin/bash

# Script Name: Short description
# Purpose: What this script does
# Usage: ./scripts/my-script.sh [options]

set -e  # Exit on error
```

### 3. User Feedback
```bash
# Use colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${GREEN}✓ Success message${NC}"
echo -e "${RED}✗ Error message${NC}"
```

### 4. Error Handling
```bash
# Check for required tools
if ! command -v node &> /dev/null; then
    echo "Error: Node.js not found"
    exit 1
fi
```

### 5. Make Executable
```bash
chmod +x scripts/my-script.sh
```

### 6. Document It
Add to this README with:
- Purpose
- Usage
- Requirements
- Example output

## Automation Ideas

### Continuous Integration
```bash
# ci-test.sh - Run all tests
#!/bin/bash
set -e

cd backend
npm test

cd ../frontend
npm test

echo "✓ All tests passed"
```

### Database Backup
```bash
# backup-db.sh - Backup MongoDB
#!/bin/bash
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
mongodump --uri="$MONGODB_URI" --out="./backups/db_$TIMESTAMP"
echo "✓ Database backed up to backups/db_$TIMESTAMP"
```

### Log Rotation
```bash
# rotate-logs.sh - Rotate application logs
#!/bin/bash
find ./backend/logs -name "*.log" -mtime +7 -delete
echo "✓ Old logs deleted"
```

### Health Check
```bash
# health-check.sh - Check if services are running
#!/bin/bash

# Check MongoDB
mongosh --eval "db.adminCommand('ping')" &> /dev/null
echo "✓ MongoDB is running"

# Check backend
curl -f http://localhost:5000/health &> /dev/null
echo "✓ Backend is running"

# Check frontend
curl -f http://localhost:5173 &> /dev/null
echo "✓ Frontend is running"
```

## Scheduled Tasks (Cron)

Add scripts to crontab for automation:

```bash
# Edit crontab
crontab -e

# Examples:
# Backup database daily at 2 AM
0 2 * * * /path/to/scripts/backup-db.sh

# Rotate logs weekly
0 0 * * 0 /path/to/scripts/rotate-logs.sh

# Health check every hour
0 * * * * /path/to/scripts/health-check.sh
```

## Windows Equivalents

For Windows users, PowerShell equivalents can be created:

```powershell
# setup-dev.ps1
Write-Host "Setting up development environment..." -ForegroundColor Green

# Check Node.js
if (!(Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "Node.js not found!" -ForegroundColor Red
    exit 1
}

# Install dependencies
cd backend
npm install
cd ../frontend
npm install

Write-Host "Setup complete!" -ForegroundColor Green
```

Run with:
```powershell
.\scripts\setup-dev.ps1
```

## Best Practices

1. **Always test scripts** in development before using in production
2. **Use `set -e`** to exit on errors
3. **Provide feedback** to users about what's happening
4. **Handle errors gracefully** with meaningful messages
5. **Document usage** and requirements
6. **Make scripts idempotent** (safe to run multiple times)
7. **Use environment variables** for configuration
8. **Never hardcode secrets** in scripts

## Contributing

When adding new scripts:
1. Follow the guidelines above
2. Test thoroughly
3. Update this README
4. Submit a pull request
5. Include usage examples

## Support

If you encounter issues with any script:
1. Check the Troubleshooting section
2. Verify all requirements are met
3. Check script permissions
4. Review script output for error messages
5. Open an issue on GitHub with:
   - Script name
   - Error message
   - Operating system
   - Steps to reproduce

---

**Last Updated:** December 2024
