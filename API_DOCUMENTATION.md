# API Documentation

## Overview
This document provides comprehensive documentation for all REST API endpoints in the Video Upload and Streaming Application.

**Base URL:** `http://localhost:5001/api`

**Authentication:** Most endpoints require JWT authentication via Bearer token in the Authorization header.

## Table of Contents
- [Authentication APIs](#authentication-apis)
- [Video APIs](#video-apis)
- [Admin APIs](#admin-apis)
- [Streaming APIs](#streaming-apis)
- [Error Responses](#error-responses)

---

## Authentication APIs

### Register User
Create a new user account.

**Endpoint:** `POST /auth/register`

**Authentication:** Not required

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "firstName": "John",
  "lastName": "Doe"
}
```

**Validation Rules:**
- `email`: Valid email format, unique
- `password`: Minimum 8 characters, at least one uppercase, one lowercase, one number, one special character
- `firstName`: Required, 2-50 characters
- `lastName`: Required, 2-50 characters

**Success Response (201):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "695ad13c3257fcc81d12ed46",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "fullName": "John Doe",
      "role": "viewer",
      "tenantId": "default"
    }
  }
}
```

**Error Responses:**
- `400 Bad Request`: Validation failed or user already exists
- `500 Internal Server Error`: Server error

---

### Login
Authenticate a user and receive JWT tokens.

**Endpoint:** `POST /auth/login`

**Authentication:** Not required

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "695ad13c3257fcc81d12ed46",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "fullName": "John Doe",
      "role": "viewer",
      "tenantId": "default",
      "lastLogin": "2026-01-05T02:15:06.099Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid credentials
- `400 Bad Request`: Validation error

---

### Refresh Token
Obtain a new access token using a refresh token.

**Endpoint:** `POST /auth/refresh`

**Authentication:** Not required

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

### Logout
Invalidate the current session.

**Endpoint:** `POST /auth/logout`

**Authentication:** Required

**Headers:**
```
Authorization: Bearer <access_token>
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

### Get Profile
Retrieve the authenticated user's profile.

**Endpoint:** `GET /auth/profile`

**Authentication:** Required

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "695ad13c3257fcc81d12ed46",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "fullName": "John Doe",
      "role": "viewer",
      "tenantId": "default",
      "isActive": true,
      "createdAt": "2026-01-04T20:44:44.712Z",
      "lastLogin": "2026-01-05T02:15:06.099Z"
    }
  }
}
```

---

## Video APIs

### Upload Video
Upload a new video file.

**Endpoint:** `POST /videos/upload`

**Authentication:** Required (Editor or Admin role)

**Content-Type:** `multipart/form-data`

**Form Data:**
```
file: <video_file>
title: "My Video Title"
description: "Video description"
```

**File Constraints:**
- Max size: 500MB
- Allowed formats: MP4, WebM, MOV, MKV
- Field name must be: `file`

**Success Response (201):**
```json
{
  "success": true,
  "message": "Video uploaded successfully",
  "data": {
    "video": {
      "id": "695abfab175478a6d140d359",
      "title": "My Video Title",
      "description": "Video description",
      "filename": "1730123456789-video.mp4",
      "size": 15728640,
      "duration": 120,
      "status": "processing",
      "userId": "695ad13c3257fcc81d12ed46",
      "createdAt": "2026-01-05T10:30:00.000Z"
    }
  }
}
```

**Error Responses:**
- `400 Bad Request`: No file uploaded or invalid file type
- `403 Forbidden`: Insufficient permissions
- `413 Payload Too Large`: File exceeds size limit

---

### Get All Videos
Retrieve a list of videos with filtering and pagination.

**Endpoint:** `GET /videos`

**Authentication:** Required

**Query Parameters:**
- `page` (number, default: 1): Page number
- `limit` (number, default: 20): Items per page
- `status` (string): Filter by status (`processing`, `completed`, `failed`)
- `sortBy` (string, default: `createdAt`): Sort field
- `order` (string, default: `desc`): Sort order (`asc` or `desc`)

**Example Request:**
```
GET /videos?page=1&limit=10&status=completed&sortBy=createdAt&order=desc
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "videos": [
      {
        "id": "695abfab175478a6d140d359",
        "title": "My Video",
        "description": "Description",
        "filename": "video.mp4",
        "size": 15728640,
        "duration": 120,
        "status": "completed",
        "thumbnailPath": "/uploads/videos/thumbnails/video-thumb.jpg",
        "createdAt": "2026-01-05T10:30:00.000Z",
        "user": {
          "id": "695ad13c3257fcc81d12ed46",
          "fullName": "John Doe"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 25,
      "pages": 3
    }
  }
}
```

---

### Get Video by ID
Retrieve details of a specific video.

**Endpoint:** `GET /videos/:id`

**Authentication:** Required

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "video": {
      "id": "695abfab175478a6d140d359",
      "title": "My Video",
      "description": "Description",
      "filename": "video.mp4",
      "size": 15728640,
      "duration": 120,
      "status": "completed",
      "sensitivity": {
        "level": "low",
        "score": 0.15,
        "details": {
          "violentContent": 0.05,
          "adultContent": 0.10
        }
      },
      "thumbnailPath": "/uploads/videos/thumbnails/video-thumb.jpg",
      "createdAt": "2026-01-05T10:30:00.000Z",
      "updatedAt": "2026-01-05T10:35:00.000Z",
      "user": {
        "id": "695ad13c3257fcc81d12ed46",
        "fullName": "John Doe",
        "email": "user@example.com"
      }
    }
  }
}
```

**Error Responses:**
- `404 Not Found`: Video does not exist

---

### Update Video
Update video metadata.

**Endpoint:** `PUT /videos/:id`

**Authentication:** Required (Owner, Editor, or Admin)

**Request Body:**
```json
{
  "title": "Updated Title",
  "description": "Updated description"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Video updated successfully",
  "data": {
    "video": {
      "id": "695abfab175478a6d140d359",
      "title": "Updated Title",
      "description": "Updated description"
    }
  }
}
```

---

### Delete Video
Delete a video and its associated files.

**Endpoint:** `DELETE /videos/:id`

**Authentication:** Required (Owner or Admin)

**Success Response (200):**
```json
{
  "success": true,
  "message": "Video deleted successfully"
}
```

**Error Responses:**
- `403 Forbidden`: Not authorized to delete this video
- `404 Not Found`: Video does not exist

---

### Get Video Processing Status
Get real-time processing status of a video.

**Endpoint:** `GET /videos/:id/status`

**Authentication:** Required

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "status": "processing",
    "progress": 75,
    "currentStep": "Sensitivity Analysis",
    "steps": {
      "upload": { "completed": true, "progress": 100 },
      "thumbnailGeneration": { "completed": true, "progress": 100 },
      "sensitivityAnalysis": { "completed": false, "progress": 75 },
      "finalization": { "completed": false, "progress": 0 }
    },
    "error": null
  }
}
```

---

### Get Video Statistics
Get aggregate statistics for user's videos.

**Endpoint:** `GET /videos/stats`

**Authentication:** Required

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "total": 25,
    "byStatus": {
      "completed": 20,
      "processing": 3,
      "failed": 2
    },
    "totalSize": 524288000,
    "totalDuration": 3600
  }
}
```

---

## Admin APIs

All admin endpoints require authentication with `admin` role.

### Get All Users
Retrieve a list of all users (Admin only).

**Endpoint:** `GET /admin/users`

**Authentication:** Required (Admin only)

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `role` (string): Filter by role
- `search` (string): Search by email or name
- `sortBy` (string): Sort field
- `order` (string): Sort order

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": "695ad13c3257fcc81d12ed46",
        "email": "user@example.com",
        "firstName": "John",
        "lastName": "Doe",
        "fullName": "John Doe",
        "role": "viewer",
        "isActive": true,
        "createdAt": "2026-01-04T20:44:44.712Z",
        "lastLogin": "2026-01-05T02:15:06.099Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 100,
      "pages": 5
    }
  }
}
```

---

### Update User Role
Change a user's role (Admin only).

**Endpoint:** `PUT /admin/users/:id/role`

**Authentication:** Required (Admin only)

**Request Body:**
```json
{
  "role": "editor"
}
```

**Valid Roles:**
- `viewer`: Can only view videos
- `editor`: Can view and upload videos
- `admin`: Full system access

**Success Response (200):**
```json
{
  "success": true,
  "message": "User role updated successfully",
  "data": {
    "user": {
      "id": "695abcb9e634ea8acb20559c",
      "email": "user@example.com",
      "fullName": "John Doe",
      "oldRole": "viewer",
      "newRole": "editor"
    }
  }
}
```

---

### Update User Status
Activate or deactivate a user account (Admin only).

**Endpoint:** `PUT /admin/users/:id/status`

**Authentication:** Required (Admin only)

**Request Body:**
```json
{
  "isActive": false
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "User status updated successfully",
  "data": {
    "user": {
      "id": "695abcb9e634ea8acb20559c",
      "email": "user@example.com",
      "isActive": false
    }
  }
}
```

---

### Delete User
Permanently delete a user account (Admin only).

**Endpoint:** `DELETE /admin/users/:id`

**Authentication:** Required (Admin only)

**Success Response (200):**
```json
{
  "success": true,
  "message": "User deleted successfully"
}
```

---

### Get System Statistics
Retrieve system-wide statistics (Admin only).

**Endpoint:** `GET /admin/stats`

**Authentication:** Required (Admin only)

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "userStats": {
      "total": 100,
      "active": 85,
      "byRole": {
        "admin": 2,
        "editor": 15,
        "viewer": 83
      }
    },
    "videoStats": {
      "total": 500,
      "byStatus": {
        "completed": 450,
        "processing": 30,
        "failed": 20
      }
    },
    "storageStats": {
      "totalGB": 250.5,
      "usedGB": 125.3,
      "availableGB": 125.2
    }
  }
}
```

---

### Get Audit Logs
Retrieve system audit logs (Admin only).

**Endpoint:** `GET /admin/audit-logs`

**Authentication:** Required (Admin only)

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `action` (string): Filter by action type
- `userId` (string): Filter by user ID
- `startDate` (ISO date): Filter from date
- `endDate` (ISO date): Filter to date

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "logs": [
      {
        "id": "log123",
        "action": "USER_LOGIN",
        "userEmail": "user@example.com",
        "userRole": "viewer",
        "status": "success",
        "ipAddress": "192.168.1.1",
        "createdAt": "2026-01-05T10:30:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 1000,
      "pages": 20
    }
  }
}
```

---

## Streaming APIs

### Stream Video
Stream video content with range request support.

**Endpoint:** `GET /stream/:id`

**Authentication:** Not required (public access)

**Headers:**
```
Range: bytes=0-1023
```

**Response:** Video stream with appropriate `Content-Range` header

**Status Codes:**
- `206 Partial Content`: Successful range request
- `200 OK`: Full video content
- `404 Not Found`: Video not found
- `416 Range Not Satisfiable`: Invalid range

---

### Get Video Thumbnail
Retrieve video thumbnail image.

**Endpoint:** `GET /stream/:id/thumbnail`

**Authentication:** Not required

**Response:** Image file (JPEG)

---

### Download Video
Download the complete video file.

**Endpoint:** `GET /stream/:id/download`

**Authentication:** Required

**Response:** Video file with `Content-Disposition: attachment` header

---

## Error Responses

### Standard Error Format
```json
{
  "success": false,
  "message": "Error message describing what went wrong",
  "errors": [
    {
      "field": "email",
      "message": "Email is required"
    }
  ]
}
```

### HTTP Status Codes

| Code | Meaning | Description |
|------|---------|-------------|
| 200 | OK | Request successful |
| 201 | Created | Resource created successfully |
| 400 | Bad Request | Invalid request data |
| 401 | Unauthorized | Authentication required or failed |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource not found |
| 413 | Payload Too Large | File size exceeds limit |
| 422 | Unprocessable Entity | Validation error |
| 500 | Internal Server Error | Server error |

---

## Rate Limiting

Current rate limits (configurable):
- Authentication endpoints: 5 requests per minute per IP
- Upload endpoints: 10 uploads per hour per user
- General API: 100 requests per minute per user

---

## WebSocket Events

### Connection
```javascript
const socket = io('http://localhost:5001', {
  auth: {
    token: '<access_token>'
  }
});
```

### Events

#### Server → Client

**`video:processing:update`**
```javascript
{
  "videoId": "695abfab175478a6d140d359",
  "status": "processing",
  "progress": 75,
  "currentStep": "Sensitivity Analysis"
}
```

**`video:processing:complete`**
```javascript
{
  "videoId": "695abfab175478a6d140d359",
  "status": "completed",
  "thumbnailPath": "/uploads/videos/thumbnails/video-thumb.jpg"
}
```

**`video:processing:error`**
```javascript
{
  "videoId": "695abfab175478a6d140d359",
  "status": "failed",
  "error": "Processing failed: Invalid video format"
}
```

---

## Authentication Flow

1. **Register** or **Login** to receive `accessToken` and `refreshToken`
2. Include `accessToken` in `Authorization` header for all authenticated requests:
   ```
   Authorization: Bearer <accessToken>
   ```
3. When `accessToken` expires (15 minutes), use `refreshToken` to get a new one
4. If `refreshToken` expires (7 days), user must log in again

---

## Postman Collection

A Postman collection is available in `/docs/postman/` for easy API testing.

---

**API Version:** 1.0  
**Last Updated:** January 5, 2026
