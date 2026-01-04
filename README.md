# Video Upload and Streaming Application

A full-stack video management system with sensitivity analysis, real-time progress tracking, and secure streaming capabilities.

## 📚 Documentation

**Essential Documentation:**
- 📥 [Installation Guide](INSTALLATION.md) - Complete setup instructions for all platforms
- 📖 [User Manual](USER_MANUAL.md) - Comprehensive guide for end users
- 🔌 [API Documentation](API_DOCUMENTATION.md) - Complete REST API reference
- 🏗️ [Architecture Overview](ARCHITECTURE.md) - System design and technical architecture
- 💡 [Design Decisions](DESIGN_DECISIONS.md) - Assumptions and rationale behind key choices

**Additional Resources:**
- 🚀 [Deployment Guide](backend/DEPLOYMENT_GUIDE.md) - Production deployment instructions
- ✅ [Production Checklist](backend/PRODUCTION_CHECKLIST.md) - Pre-launch checklist
- 📝 [Changelog](CHANGELOG.md) - Version history and updates
- 🤝 [Contributing](CONTRIBUTING.md) - Guidelines for contributors

## 🎯 Features

- **User Authentication**: Secure registration and login with JWT tokens
- **Role-Based Access Control (RBAC)**: Viewer, Editor, and Admin roles
- **Video Upload**: Multi-format video upload with validation (MP4, WebM, MOV, MKV)
- **Sensitivity Analysis**: Automated content analysis using FFmpeg frame extraction
- **Real-time Updates**: Socket.io integration for live processing status
- **Video Streaming**: HTTP range request support for efficient playback
- **Multi-tenant Architecture**: Tenant isolation for enterprise use
- **Responsive UI**: Modern React interface with Tailwind CSS

## 📁 Project Structure

```
video-upload-and-streaming-application/
├── backend/                    # Node.js/Express backend
│   ├── src/
│   │   ├── config/            # Configuration files (DB, JWT, Multer, Socket)
│   │   ├── models/            # Mongoose schemas (User, Video, ProcessingJob)
│   │   ├── routes/            # API routes
│   │   ├── controllers/       # Request handlers
│   │   ├── middleware/        # Auth, RBAC, error handling
│   │   ├── services/          # Business logic (storage, processing, analysis)
│   │   └── utils/             # Utilities (logger, validators)
│   └── server.js              # Server entry point
│
├── frontend/                   # React/Vite frontend
│   ├── src/
│   │   ├── components/        # React components
│   │   ├── context/           # Context providers (Auth, Video, Socket)
│   │   ├── services/          # API and Socket services
│   │   ├── pages/             # Page components
│   │   └── styles/            # CSS files
│   └── index.html             # HTML entry point
│
└── documentation/              # Project documentation
```

## 🚀 Quick Start

### Prerequisites

- Node.js (v18 or higher)
- MongoDB (v6 or higher)
- FFmpeg (for video processing)

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```bash
cp .env.example .env
```

4. Configure environment variables in `.env`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/video-streaming
JWT_SECRET=your-super-secret-jwt-key-change-in-production
STORAGE_PATH=./uploads/videos
CORS_ORIGIN=http://localhost:5173
```

5. Start the server:
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

The backend will be running at `http://localhost:5000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```bash
cp .env.example .env
```

4. Configure environment variables in `.env`:
```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
```

5. Start the development server:
```bash
npm run dev
```

The frontend will be running at `http://localhost:5173`

### Install FFmpeg

#### macOS:
```bash
brew install ffmpeg
```

#### Ubuntu/Debian:
```bash
sudo apt update
sudo apt install ffmpeg
```

#### Windows:
Download from [ffmpeg.org](https://ffmpeg.org/download.html) and add to PATH

## 📖 Usage

### 1. Register a New Account

1. Navigate to `http://localhost:5173/register`
2. Fill in your details (email, password, first name, last name)
3. Click "Register"

### 2. Login

1. Navigate to `http://localhost:5173/login`
2. Enter your credentials
3. Click "Login"

### 3. Upload a Video (Editor/Admin only)

1. Click "Upload" in the navigation bar
2. Select a video file (max 500MB)
3. Enter title and optional description/tags
4. Click "Upload Video"
5. Monitor real-time upload progress

### 4. View Videos

1. Navigate to "Dashboard"
2. Browse your video library
3. Filter by status (All, Completed, Processing)
4. Search videos by title

### 5. Watch Videos

1. Click "Watch" on a completed video
2. Video streams with adaptive playback
3. View metadata and statistics

## 🔐 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `POST /api/auth/refresh` - Refresh access token
- `GET /api/auth/profile` - Get user profile

### Videos
- `POST /api/videos/upload` - Upload video (Editor/Admin)
- `GET /api/videos` - Get all user videos
- `GET /api/videos/:id` - Get video by ID
- `PUT /api/videos/:id` - Update video metadata
- `DELETE /api/videos/:id` - Delete video
- `GET /api/videos/:id/status` - Get processing status
- `GET /api/videos/stats` - Get user statistics

### Streaming
- `GET /api/stream/:id` - Stream video
- `GET /api/stream/:id/download` - Download video

## 🔧 Technologies Used

### Backend
- **Node.js** - Runtime environment
- **Express** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **Socket.io** - Real-time communication
- **Multer** - File upload handling
- **FFmpeg** - Video processing
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **Winston** - Logging

### Frontend
- **React** - UI library
- **Vite** - Build tool
- **React Router** - Routing
- **Axios** - HTTP client
- **Socket.io Client** - WebSocket client
- **Tailwind CSS** - Styling

## 🎭 User Roles

### Viewer
- View own videos
- Stream videos
- View statistics

### Editor
- All Viewer permissions
- Upload videos
- Edit/delete own videos

### Admin
- All Editor permissions
- Access all tenant videos
- Manage users (future feature)

## 🔄 Video Processing Pipeline

1. **Upload** - Video uploaded via Multer
2. **Storage** - Saved to local storage (S3 support planned)
3. **Metadata Extraction** - FFmpeg extracts duration, codec, resolution
4. **Sensitivity Analysis** - Frame extraction and analysis
5. **Status Updates** - Real-time progress via Socket.io
6. **Completion** - Video ready for streaming

## 📊 Real-time Updates

Socket.io events:
- `processing_start` - Processing initiated
- `processing_progress` - Progress update (0-100%)
- `processing_complete` - Processing finished
- `processing_failed` - Processing error

## 🛡️ Security Features

- JWT-based authentication
- Password hashing with bcryptjs
- CORS protection
- Input validation
- File type/size validation
- Tenant isolation
- Role-based access control

## 🚧 Future Enhancements

- AWS S3 storage integration
- Advanced ML-based sensitivity detection
- Video transcoding to multiple formats
- Thumbnail generation
- Video comments and ratings
- Admin dashboard
- Analytics and insights
- CDN integration
- Adaptive bitrate streaming (HLS/DASH)

## 🐛 Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running: `mongod`
- Check MONGODB_URI in `.env`

### FFmpeg Not Found
- Install FFmpeg (see installation section)
- Set FFMPEG_PATH in `.env` if not in system PATH

### Upload Fails
- Check file size (max 500MB)
- Verify file type (MP4, WebM, MOV, MKV)
- Ensure sufficient disk space

### Socket Connection Issues
- Verify CORS settings
- Check firewall settings
- Ensure token is valid

## 📄 License

MIT License - feel free to use this project for learning and development.

## 👥 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For issues and questions, please open an issue on the repository.

---

**Built with ❤️ using Node.js, React, and MongoDB**
