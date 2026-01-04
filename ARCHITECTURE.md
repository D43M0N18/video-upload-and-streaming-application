# Architecture Overview

## Table of Contents
1. [System Overview](#system-overview)
2. [High-Level Architecture](#high-level-architecture)
3. [Technology Stack](#technology-stack)
4. [Backend Architecture](#backend-architecture)
5. [Frontend Architecture](#frontend-architecture)
6. [Database Design](#database-design)
7. [Security Architecture](#security-architecture)
8. [Deployment Architecture](#deployment-architecture)

---

## System Overview

The Video Upload and Streaming Application is a full-stack web application built using the MERN (MongoDB, Express, React, Node.js) stack with real-time capabilities powered by Socket.io.

### Key Capabilities
- User authentication and authorization (JWT-based)
- Role-based access control (Viewer, Editor, Admin)
- Video upload with multi-format support
- Automated video processing and thumbnail generation
- Sensitivity analysis using FFmpeg and ML algorithms
- Real-time processing status updates via WebSockets
- HTTP range request streaming for efficient playback
- Multi-tenant architecture for enterprise scalability
- Comprehensive audit logging

---

## High-Level Architecture

```
┌─────────────┐
│   Client    │
│  (Browser)  │
│   React +   │
│  Socket.io  │
└──────┬──────┘
       │
       │ HTTPS/WSS
       │
┌──────▼──────────────────────────────────┐
│         Load Balancer (Optional)        │
└──────┬──────────────────────────────────┘
       │
       │
┌──────▼──────────────────────────────────┐
│        Application Server(s)             │
│  ┌────────────────────────────────────┐ │
│  │     Node.js + Express.js           │ │
│  │  ┌───────────┐    ┌──────────────┐ │ │
│  │  │  REST API │    │ Socket.io    │ │ │
│  │  │  Endpoints│    │  Server      │ │ │
│  │  └─────┬─────┘    └──────┬───────┘ │ │
│  │        │                 │         │ │
│  │  ┌─────▼─────────────────▼───────┐ │ │
│  │  │    Business Logic Layer       │ │ │
│  │  │  (Services & Controllers)     │ │ │
│  │  └─────┬─────────────────┬───────┘ │ │
│  │        │                 │         │ │
│  └────────┼─────────────────┼─────────┘ │
└───────────┼─────────────────┼───────────┘
            │                 │
     ┌──────▼──────┐   ┌──────▼──────────┐
     │  MongoDB    │   │  File Storage   │
     │  Database   │   │  (Local/Cloud)  │
     └─────────────┘   └─────────────────┘
```

---

## Technology Stack

### Frontend
- **Framework**: React 18+
- **Build Tool**: Vite 5+
- **Styling**: Tailwind CSS + DaisyUI
- **State Management**: Context API
- **HTTP Client**: Axios
- **Real-time**: Socket.io Client
- **Routing**: React Router v7
- **Video Player**: HTML5 Video API

### Backend
- **Runtime**: Node.js 20+
- **Framework**: Express.js 4.x
- **Database**: MongoDB 7.0+
- **ODM**: Mongoose 8.x
- **Authentication**: JWT (jsonwebtoken)
- **Real-time**: Socket.io 4.x
- **Video Processing**: FFmpeg (via fluent-ffmpeg)
- **File Upload**: Multer
- **Validation**: Express-validator
- **Logging**: Winston

### DevOps & Tools
- **Version Control**: Git
- **Package Manager**: npm
- **Environment Management**: dotenv
- **Process Manager**: PM2 (production)
- **Reverse Proxy**: Nginx (production)

---

## Backend Architecture

### Layered Architecture

```
┌───────────────────────────────────────────┐
│          Presentation Layer               │
│  (Routes + Middleware + Controllers)      │
└─────────────────┬─────────────────────────┘
                  │
┌─────────────────▼─────────────────────────┐
│          Business Logic Layer             │
│            (Services)                     │
│  • authService                            │
│  • videoService                           │
│  • adminService                           │
│  • processingService                      │
│  • storageService                         │
└─────────────────┬─────────────────────────┘
                  │
┌─────────────────▼─────────────────────────┐
│          Data Access Layer                │
│         (Models + Database)               │
│  • User Model                             │
│  • Video Model                            │
│  • AuditLog Model                         │
│  • ProcessingJob Model                    │
└───────────────────────────────────────────┘
```

### Directory Structure

```
backend/
├── src/
│   ├── config/              # Configuration files
│   │   ├── database.js      # MongoDB connection
│   │   ├── jwt.js           # JWT config
│   │   ├── multer.js        # File upload config
│   │   └── socket.js        # Socket.io config
│   │
│   ├── models/              # Mongoose schemas
│   │   ├── User.js          # User model
│   │   ├── Video.js         # Video model
│   │   ├── AuditLog.js      # Audit logging model
│   │   └── ProcessingJob.js # Processing queue model
│   │
│   ├── routes/              # Express routes
│   │   ├── auth.routes.js   # Authentication routes
│   │   ├── video.routes.js  # Video CRUD routes
│   │   ├── admin.routes.js  # Admin routes
│   │   └── stream.routes.js # Streaming routes
│   │
│   ├── controllers/         # Request handlers
│   │   ├── authController.js
│   │   ├── videoController.js
│   │   └── adminController.js
│   │
│   ├── services/            # Business logic
│   │   ├── authService.js
│   │   ├── videoService.js
│   │   ├── adminService.js
│   │   ├── videoProcessing.js
│   │   ├── storageService.js
│   │   └── sensitivityAnalysis.js
│   │
│   ├── middleware/          # Express middleware
│   │   ├── auth.js          # JWT authentication
│   │   ├── rbac.js          # Role-based access control
│   │   ├── errorHandler.js  # Error handling
│   │   └── validateRequest.js
│   │
│   └── utils/               # Utility functions
│       ├── logger.js        # Winston logger
│       └── validators.js    # Input validators
│
├── scripts/                 # Utility scripts
│   └── createAdmin.js       # Admin user creation
│
├── uploads/                 # File storage (local)
│   └── videos/
│       └── thumbnails/
│
├── logs/                    # Application logs
│   ├── error.log
│   └── combined.log
│
├── server.js                # Application entry point
├── package.json
└── .env                     # Environment variables
```

### Core Components

#### 1. Authentication & Authorization
- **Strategy**: JWT-based stateless authentication
- **Token Types**: 
  - Access Token (short-lived, 15 minutes)
  - Refresh Token (long-lived, 7 days)
- **Security Features**:
  - Password hashing with bcrypt (10 rounds)
  - Token rotation on refresh
  - IP address tracking
  - Audit logging for all auth events

#### 2. Role-Based Access Control (RBAC)
```javascript
Roles Hierarchy:
Admin (Full Access)
  └── Editor (Upload + View)
       └── Viewer (View Only)

Permissions Matrix:
┌──────────────┬────────┬────────┬───────┐
│ Action       │ Viewer │ Editor │ Admin │
├──────────────┼────────┼────────┼───────┤
│ View Videos  │   ✓    │   ✓    │   ✓   │
│ Upload Video │   ✗    │   ✓    │   ✓   │
│ Edit Own     │   ✗    │   ✓    │   ✓   │
│ Delete Own   │   ✗    │   ✓    │   ✓   │
│ Delete Any   │   ✗    │   ✗    │   ✓   │
│ Manage Users │   ✗    │   ✗    │   ✓   │
│ View Logs    │   ✗    │   ✗    │   ✓   │
└──────────────┴────────┴────────┴───────┘
```

#### 3. Video Processing Pipeline

```
Upload → Storage → Thumbnail → Sensitivity → Complete
  ↓         ↓         ↓            ↓           ↓
Save     Write     FFmpeg       AI/ML      Finalize
to DB     File     Extract     Analysis     Status

Each step updates progress via Socket.io
```

**Processing Steps:**
1. **Upload**: Receive and validate file
2. **Storage**: Write to disk/cloud storage
3. **Metadata Extraction**: Get duration, resolution, codec
4. **Thumbnail Generation**: Extract frame at 50% duration
5. **Sensitivity Analysis**: Analyze frames for sensitive content
6. **Finalization**: Update status, notify user

#### 4. Streaming Service
- **Protocol**: HTTP/1.1 with Range Requests
- **Features**:
  - Partial content delivery (206 responses)
  - Efficient bandwidth usage
  - Resume capability
  - Multiple quality support (future)

---

## Frontend Architecture

### Component Structure

```
frontend/src/
├── components/
│   ├── Auth/                # Authentication components
│   │   ├── LoginForm.jsx
│   │   └── RegisterForm.jsx
│   │
│   ├── Dashboard/           # Dashboard components
│   │   ├── VideoCard.jsx
│   │   ├── VideoLibrary.jsx
│   │   └── ProcessingStatus.jsx
│   │
│   ├── Upload/              # Upload components
│   │   ├── UploadForm.jsx
│   │   └── ProgressBar.jsx
│   │
│   ├── Player/              # Video player components
│   │   ├── VideoPlayer.jsx
│   │   └── Controls.jsx
│   │
│   ├── Navigation/          # Navigation components
│   │   └── Navbar.jsx
│   │
│   └── Common/              # Shared components
│       └── ErrorBoundary.jsx
│
├── context/                 # React Context providers
│   ├── AuthContext.jsx      # Authentication state
│   ├── VideoContext.jsx     # Video state
│   └── SocketContext.jsx    # WebSocket connection
│
├── services/                # API and Socket services
│   ├── api.js               # HTTP API client
│   └── socket.js            # Socket.io client
│
├── pages/                   # Page components
│   ├── LoginPage.jsx
│   ├── RegisterPage.jsx
│   ├── DashboardPage.jsx
│   ├── UploadPage.jsx
│   ├── PlayerPage.jsx
│   └── AdminPanel.jsx
│
└── styles/                  # Styling files
    └── globals.css
```

### State Management

```
┌──────────────────┐
│  AuthContext     │ → User authentication state
│  - user          │ → JWT tokens
│  - isAuth        │ → Login/logout methods
│  - loading       │
└──────────────────┘

┌──────────────────┐
│  VideoContext    │ → Video library state
│  - videos        │ → CRUD operations
│  - filters       │ → Upload progress
│  - stats         │
└──────────────────┘

┌──────────────────┐
│  SocketContext   │ → WebSocket connection
│  - connected     │ → Real-time events
│  - events        │ → Processing updates
└──────────────────┘
```

---

## Database Design

### Entity Relationship Diagram

```
┌─────────────┐        ┌──────────────┐
│    User     │1     n │    Video     │
│─────────────│◄───────│──────────────│
│ _id         │        │ _id          │
│ email       │        │ userId       │
│ password    │        │ title        │
│ firstName   │        │ description  │
│ lastName    │        │ filename     │
│ role        │        │ size         │
│ isActive    │        │ duration     │
│ tenantId    │        │ status       │
│ createdAt   │        │ sensitivity  │
│ lastLogin   │        │ thumbnailPath│
└─────────────┘        │ tenantId     │
                       │ createdAt    │
       │               └──────────────┘
       │                      │
       │1                     │1
       │                      │
       │n                     │n
       │                      │
┌──────▼──────┐        ┌──────▼───────┐
│  AuditLog   │        │ ProcessingJob│
│─────────────│        │──────────────│
│ _id         │        │ _id          │
│ userId      │        │ videoId      │
│ userEmail   │        │ status       │
│ action      │        │ progress     │
│ resourceType│        │ currentStep  │
│ resourceId  │        │ error        │
│ status      │        │ retryCount   │
│ ipAddress   │        │ createdAt    │
│ changes     │        │ updatedAt    │
│ createdAt   │        └──────────────┘
└─────────────┘
```

### Schema Definitions

#### User Schema
```javascript
{
  email: String (unique, indexed),
  password: String (hashed),
  firstName: String,
  lastName: String,
  role: String (enum: viewer, editor, admin),
  isActive: Boolean,
  tenantId: String (indexed),
  lastLogin: Date,
  createdAt: Date,
  updatedAt: Date
}
```

#### Video Schema
```javascript
{
  userId: ObjectId (ref: User),
  title: String,
  description: String,
  filename: String,
  originalName: String,
  size: Number,
  duration: Number,
  status: String (enum: pending, processing, completed, failed),
  sensitivity: {
    level: String (enum: low, medium, high),
    score: Number,
    details: Object
  },
  thumbnailPath: String,
  tenantId: String (indexed),
  createdAt: Date,
  updatedAt: Date
}
```

#### AuditLog Schema
```javascript
{
  userId: ObjectId (optional),
  userEmail: String,
  userRole: String,
  action: String (enum: USER_LOGIN, VIDEO_UPLOADED, etc.),
  resourceType: String (enum: user, video, system),
  resourceId: ObjectId,
  changes: Mixed,
  status: String (enum: success, failure),
  ipAddress: String,
  userAgent: String,
  metadata: Mixed,
  tenantId: String,
  createdAt: Date (indexed)
}
```

---

## Security Architecture

### Security Layers

```
┌────────────────────────────────────────┐
│  1. Transport Layer Security (HTTPS)  │
└────────────────┬───────────────────────┘
                 │
┌────────────────▼───────────────────────┐
│  2. Authentication (JWT)               │
│     - Token-based auth                 │
│     - Refresh token rotation           │
└────────────────┬───────────────────────┘
                 │
┌────────────────▼───────────────────────┐
│  3. Authorization (RBAC)               │
│     - Role-based permissions           │
│     - Resource ownership checks        │
└────────────────┬───────────────────────┘
                 │
┌────────────────▼───────────────────────┐
│  4. Input Validation                   │
│     - Schema validation                │
│     - File type checking               │
│     - Size limits                      │
└────────────────┬───────────────────────┘
                 │
┌────────────────▼───────────────────────┐
│  5. Rate Limiting                      │
│     - API rate limits                  │
│     - Upload throttling                │
└────────────────┬───────────────────────┘
                 │
┌────────────────▼───────────────────────┐
│  6. Audit Logging                      │
│     - All actions logged               │
│     - Immutable logs                   │
└────────────────────────────────────────┘
```

### Security Best Practices Implemented

1. **Password Security**
   - Bcrypt hashing (10 rounds)
   - Strong password requirements
   - No password in API responses

2. **JWT Security**
   - Short-lived access tokens (15m)
   - Secure refresh token mechanism
   - Token invalidation on logout

3. **File Upload Security**
   - File type validation
   - Size limits enforced
   - Virus scanning (configurable)
   - Sanitized filenames

4. **CORS Configuration**
   - Whitelist of allowed origins
   - Credentials support
   - Preflight handling

5. **Environment Variables**
   - Secrets in .env
   - No hardcoded credentials
   - Different configs per environment

---

## Deployment Architecture

### Production Deployment

```
┌──────────────────────────────────────┐
│          Load Balancer               │
│          (Nginx/HAProxy)             │
└───────────┬──────────────────────────┘
            │
    ┌───────┴───────┐
    │               │
┌───▼────┐     ┌───▼────┐
│App     │     │App     │  (Multiple instances)
│Server 1│     │Server 2│
└───┬────┘     └───┬────┘
    │              │
    └──────┬───────┘
           │
    ┌──────▼──────┐
    │  MongoDB    │
    │  Replica Set│
    └─────────────┘
```

### Scaling Strategies

1. **Horizontal Scaling**
   - Multiple Node.js instances
   - Load balancer distribution
   - Sticky sessions for Socket.io

2. **Database Scaling**
   - MongoDB replica sets
   - Read replicas for queries
   - Sharding for large datasets

3. **File Storage Scaling**
   - Cloud storage (S3, Azure Blob)
   - CDN for video delivery
   - Distributed file system

---

**Architecture Version:** 1.0  
**Last Updated:** January 5, 2026
