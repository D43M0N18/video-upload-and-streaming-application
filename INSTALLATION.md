# Installation and Setup Guide

## Overview
This guide will walk you through setting up the Video Upload and Streaming Application on your local machine or server.

## System Requirements

### Minimum Requirements
- **Operating System**: Windows 10+, macOS 10.15+, or Linux (Ubuntu 20.04+)
- **Node.js**: v18.0.0 or higher
- **MongoDB**: v6.0 or higher
- **RAM**: 4GB minimum (8GB recommended)
- **Storage**: 10GB minimum (depends on video storage needs)
- **FFmpeg**: Latest version for video processing

### Recommended Requirements
- **Node.js**: v20.0.0+
- **MongoDB**: v7.0+
- **RAM**: 16GB
- **Storage**: SSD with 50GB+ free space
- **Network**: Broadband internet for streaming

## Prerequisites Installation

### 1. Install Node.js

#### macOS
```bash
# Using Homebrew
brew install node@20

# Verify installation
node --version  # Should show v20.x.x or higher
npm --version   # Should show v10.x.x or higher
```

#### Ubuntu/Debian
```bash
# Add NodeSource repository
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -

# Install Node.js
sudo apt-get install -y nodejs

# Verify installation
node --version
npm --version
```

#### Windows
1. Download installer from [nodejs.org](https://nodejs.org/)
2. Run the installer and follow the prompts
3. Verify installation in Command Prompt:
```cmd
node --version
npm --version
```

### 2. Install MongoDB

#### macOS
```bash
# Using Homebrew
brew tap mongodb/brew
brew install mongodb-community@7.0

# Start MongoDB service
brew services start mongodb-community@7.0

# Verify MongoDB is running
mongosh --eval "db.version()"
```

#### Ubuntu/Debian
```bash
# Import MongoDB GPG key
curl -fsSL https://pgp.mongodb.com/server-7.0.asc | sudo gpg --dearmor -o /usr/share/keyrings/mongodb-server-7.0.gpg

# Add MongoDB repository
echo "deb [ signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu $(lsb_release -cs)/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list

# Update and install
sudo apt-get update
sudo apt-get install -y mongodb-org

# Start MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod

# Verify
mongosh --eval "db.version()"
```

#### Windows
1. Download installer from [mongodb.com](https://www.mongodb.com/try/download/community)
2. Run the installer
3. Choose "Complete" installation
4. Install as a Windows Service
5. Install MongoDB Compass (optional GUI tool)

### 3. Install FFmpeg

#### macOS
```bash
brew install ffmpeg

# Verify installation
ffmpeg -version
```

#### Ubuntu/Debian
```bash
sudo apt-get update
sudo apt-get install -y ffmpeg

# Verify installation
ffmpeg -version
```

#### Windows
1. Download from [ffmpeg.org](https://ffmpeg.org/download.html)
2. Extract to `C:\ffmpeg`
3. Add `C:\ffmpeg\bin` to System PATH
4. Verify in Command Prompt:
```cmd
ffmpeg -version
```

## Application Installation

### Step 1: Clone or Extract the Project

```bash
# If using git
git clone <repository-url>
cd video-upload-and-streaming-application

# Or extract the ZIP file and navigate to the directory
cd video-upload-and-streaming-application
```

### Step 2: Backend Setup

#### 1. Navigate to Backend Directory
```bash
cd backend
```

#### 2. Install Dependencies
```bash
npm install
```

This will install all required packages including:
- Express.js
- Mongoose
- Socket.io
- JWT libraries
- FFmpeg integration
- And more...

#### 3. Configure Environment Variables

Create a `.env` file:
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
# Server Configuration
PORT=5001
NODE_ENV=development

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/video-streaming

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-chars
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-in-production-min-32-chars
JWT_REFRESH_EXPIRES_IN=7d

# Storage Configuration
STORAGE_PATH=./uploads/videos
MAX_FILE_SIZE=524288000  # 500MB in bytes

# CORS Configuration
CORS_ORIGIN=http://localhost:5173

# Socket.io Configuration
SOCKET_PATH=/socket.io

# Logging
LOG_LEVEL=info
```

**Important Security Notes:**
- Change `JWT_SECRET` and `JWT_REFRESH_SECRET` to strong, random strings (minimum 32 characters)
- Never commit `.env` file to version control
- Use different secrets for development and production

#### 4. Create Required Directories
```bash
mkdir -p uploads/videos
mkdir -p logs
```

#### 5. Create Admin User

Run the admin creation script:
```bash
node scripts/createAdmin.js
```

Follow the prompts:
```
Email: admin@example.com
First Name: Admin
Last Name: User
Password: (enter a strong password)
Tenant ID: default
```

**Save these credentials** - you'll need them to log in!

#### 6. Start the Backend Server

Development mode (with auto-reload):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

You should see:
```
✅ MongoDB Connected: localhost
📊 Database: video-streaming
🚀 Server running on port 5001 in development mode
📡 Socket.io server initialized
🔗 CORS enabled for: http://localhost:5173
```

### Step 3: Frontend Setup

#### 1. Open a New Terminal and Navigate to Frontend
```bash
cd frontend  # From project root
```

#### 2. Install Dependencies
```bash
npm install
```

This will install:
- React
- Vite
- Tailwind CSS
- Socket.io Client
- Axios
- And more...

#### 3. Configure Environment Variables

Create `.env` file:
```bash
cp .env.example .env
```

Edit `.env`:
```env
VITE_API_URL=http://localhost:5001
VITE_SOCKET_URL=http://localhost:5001
```

#### 4. Start the Frontend Development Server
```bash
npm run dev
```

You should see:
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

### Step 4: Verify Installation

#### 1. Access the Application
Open your browser and navigate to:
```
http://localhost:5173
```

#### 2. Test Login
Use the admin credentials you created earlier:
- Email: `admin@example.com`
- Password: `(your password)`

#### 3. Test Features
- ✅ Dashboard loads successfully
- ✅ Upload page accessible
- ✅ Admin panel accessible
- ✅ Socket connection established

## Post-Installation Configuration

### MongoDB Database Indexes

For optimal performance, create indexes:
```bash
mongosh video-streaming
```

```javascript
// Create indexes for users collection
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ tenantId: 1 });
db.users.createIndex({ role: 1 });

// Create indexes for videos collection
db.videos.createIndex({ userId: 1 });
db.videos.createIndex({ status: 1 });
db.videos.createIndex({ tenantId: 1 });
db.videos.createIndex({ createdAt: -1 });

// Create indexes for audit logs
db.auditlogs.createIndex({ createdAt: -1 });
db.auditlogs.createIndex({ userId: 1, createdAt: -1 });
db.auditlogs.createIndex({ action: 1, createdAt: -1 });
```

### File Storage Setup

Ensure proper permissions for upload directory:

#### macOS/Linux
```bash
chmod 755 backend/uploads
chmod 755 backend/uploads/videos
```

#### Windows
Right-click on `backend\uploads` folder → Properties → Security → Ensure full control for your user

## Troubleshooting

### Common Issues

#### MongoDB Connection Failed
```
Error: MongoServerError: connection refused
```
**Solution:**
```bash
# Check if MongoDB is running
# macOS
brew services list | grep mongodb

# Linux
sudo systemctl status mongod

# Start if not running
brew services start mongodb-community  # macOS
sudo systemctl start mongod            # Linux
```

#### Port Already in Use
```
Error: Port 5001 is already in use
```
**Solution:**
1. Change PORT in `backend/.env`
2. Update `VITE_API_URL` in `frontend/.env`
3. Or kill the process using the port:
```bash
# Find process
lsof -i :5001  # macOS/Linux
netstat -ano | findstr :5001  # Windows

# Kill process
kill -9 <PID>  # macOS/Linux
taskkill /PID <PID> /F  # Windows
```

#### FFmpeg Not Found
```
Error: FFmpeg not found in PATH
```
**Solution:**
- Reinstall FFmpeg
- Add FFmpeg to system PATH
- Verify: `ffmpeg -version`

#### Module Not Found
```
Error: Cannot find module 'express'
```
**Solution:**
```bash
cd backend
rm -rf node_modules package-lock.json
npm install

cd ../frontend
rm -rf node_modules package-lock.json
npm install
```

#### CORS Errors in Browser
```
Access to XMLHttpRequest blocked by CORS policy
```
**Solution:**
- Verify `CORS_ORIGIN` in `backend/.env` matches frontend URL
- Restart backend server after changing `.env`

## Production Deployment

For production deployment, see:
- `DEPLOYMENT_GUIDE.md` - Detailed production setup
- `PRODUCTION_CHECKLIST.md` - Security and optimization checklist

## Next Steps

After successful installation:
1. Read the [User Manual](USER_MANUAL.md) to learn how to use the application
2. Review [API Documentation](API_DOCUMENTATION.md) for integration
3. Check [Architecture Overview](ARCHITECTURE.md) to understand the system design

## Support

If you encounter issues:
1. Check the troubleshooting section above
2. Review application logs in `backend/logs/`
3. Check browser console for frontend errors
4. Verify all environment variables are correctly set

## Version Compatibility

| Component | Minimum Version | Recommended Version |
|-----------|----------------|-------------------|
| Node.js   | 18.0.0         | 20.0.0+          |
| MongoDB   | 6.0            | 7.0+             |
| npm       | 9.0.0          | 10.0.0+          |
| FFmpeg    | 4.0            | Latest           |

---

**Installation Complete!** 🎉

You're now ready to use the Video Upload and Streaming Application.
