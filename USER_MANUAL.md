# User Manual

## Table of Contents
1. [Getting Started](#getting-started)
2. [User Roles and Permissions](#user-roles-and-permissions)
3. [Authentication](#authentication)
4. [Dashboard](#dashboard)
5. [Uploading Videos](#uploading-videos)
6. [Viewing Videos](#viewing-videos)
7. [Managing Videos](#managing-videos)
8. [Admin Panel](#admin-panel)
9. [Troubleshooting](#troubleshooting)

---

## Getting Started

### Accessing the Application

1. Open your web browser
2. Navigate to: `http://localhost:5173` (or your configured URL)
3. You'll see the login page

### First Time Login

If you're the system administrator:
- Use the admin credentials created during installation
- Default admin email and password were set when running `createAdmin.js`

If you're a new user:
- Click "Register" to create an account
- Fill in your details
- You'll start with "Viewer" role

---

## User Roles and Permissions

The application has three user roles with different permissions:

### Viewer 👁️
**Can:**
- View all videos in the library
- Play videos
- View video details
- Search and filter videos

**Cannot:**
- Upload new videos
- Delete videos
- Modify other users' content
- Access admin panel

### Editor ✏️
**Can do everything Viewer can, plus:**
- Upload new videos
- Edit own video metadata (title, description)
- Delete own videos
- View upload progress

**Cannot:**
- Delete other users' videos
- Access admin panel
- Manage users

### Admin 👑
**Can do everything Editor can, plus:**
- Access Admin Panel
- View all system users
- Change user roles
- Activate/deactivate user accounts
- Delete any user
- Delete any video
- View system statistics
- View audit logs

---

## Authentication

### Registration

1. Click **"Register"** on the login page
2. Fill in the registration form:
   - **Email**: Must be a valid, unique email address
   - **Password**: Minimum 8 characters, must include:
     - At least one uppercase letter
     - At least one lowercase letter
     - At least one number
     - At least one special character (!@#$%^&*)
   - **First Name**: Your first name
   - **Last Name**: Your last name
3. Click **"Register"**
4. Upon success, you'll be automatically logged in

### Login

1. Enter your **email address**
2. Enter your **password**
3. Click **"Login"**
4. You'll be redirected to the Dashboard

### Logout

1. Click your username in the top-right corner
2. Click **"Logout"**
3. You'll be redirected to the login page

### Password Requirements

Passwords must contain:
- ✅ At least 8 characters
- ✅ One uppercase letter (A-Z)
- ✅ One lowercase letter (a-z)
- ✅ One number (0-9)
- ✅ One special character (!@#$%^&*)

**Example valid passwords:**
- `SecurePass123!`
- `MyVideo@2026`
- `Admin#Password1`

---

## Dashboard

The Dashboard is your home page after login.

### Dashboard Components

#### 1. Navigation Bar
- **Logo**: Click to return to dashboard
- **Dashboard**: Current page
- **Upload**: (Editor/Admin only) Upload new videos
- **Admin Panel**: (Admin only) Manage users and system
- **User Profile**: Shows your name and role
- **Logout**: Sign out of the application

#### 2. Video Statistics (Top Cards)
- **Total Videos**: Number of videos in the system
- **My Videos**: Number of videos you've uploaded
- **Processing**: Videos currently being processed
- **Storage Used**: Total storage used by your videos

#### 3. Search and Filter
- **Search Bar**: Search videos by title or description
- **Status Filter**: Filter by processing status
  - All
  - Completed
  - Processing
  - Failed
- **Sort Options**: Sort by date, title, or size

#### 4. Video Grid
Displays all videos as cards with:
- Thumbnail image
- Video title
- Upload date
- File size
- Duration
- Processing status badge
- Action buttons

---

## Uploading Videos

**Required Role:** Editor or Admin

### Upload Process

1. Click **"Upload"** in the navigation bar
2. You'll see the upload page with drag-and-drop area

### Step-by-Step Upload

#### 1. Select Video File

**Method A: Drag and Drop**
- Drag a video file from your computer
- Drop it onto the upload area

**Method B: Click to Browse**
- Click "Choose file" or the upload area
- Browse your computer
- Select a video file
- Click "Open"

#### 2. Fill in Video Details

- **Title** (Required): Give your video a descriptive title
- **Description** (Optional): Add details about the video

#### 3. Upload Requirements

**Supported Formats:**
- MP4 (.mp4)
- WebM (.webm)
- MOV (.mov)
- MKV (.mkv)

**File Size Limit:** 500MB per video

**Tips:**
- Use descriptive titles for easy searching
- Add relevant descriptions
- Compress large videos before uploading

#### 4. Click Upload

- Click the **"Upload"** button
- Wait for upload to complete
- Don't close the browser during upload

### Upload Progress

You'll see real-time progress indicators:

1. **Upload Progress Bar** (0-100%)
   - Shows file transfer progress

2. **Processing Stages:**
   - ✅ **Uploaded**: File received by server
   - 🔄 **Generating Thumbnail**: Creating video preview
   - 🔄 **Analyzing Content**: Sensitivity analysis in progress
   - ✅ **Complete**: Video ready to view

### Processing Notifications

- Real-time updates via WebSocket connection
- Status changes appear instantly
- Desktop notifications (if permitted)

### After Upload

- Video appears in your Dashboard
- Processing begins automatically
- You can upload more videos while others process
- Receive notification when processing completes

---

## Viewing Videos

### Browse Videos

1. Go to **Dashboard**
2. Browse the video grid
3. Use search/filter to find specific videos

### Play a Video

1. Click on a video card
2. Video player opens
3. Player controls:
   - ▶️ Play/Pause
   - ⏩ Skip forward
   - ⏪ Skip backward
   - 🔊 Volume control
   - ⛶ Fullscreen mode
   - ⚙️ Quality settings (if available)

### Video Information Panel

While watching, you'll see:
- **Title**: Video name
- **Description**: Video details
- **Uploaded by**: Creator name
- **Upload date**: When it was uploaded
- **File size**: Video file size
- **Duration**: Total playback time
- **Status**: Processing status
- **Sensitivity Level**: Content rating (if analyzed)

### Sensitivity Ratings

Videos are automatically analyzed for content:

- 🟢 **Low**: General audience content
- 🟡 **Medium**: May contain mild sensitive content
- 🔴 **High**: Contains sensitive content

---

## Managing Videos

### Edit Video Details

**Required:** Must be the video owner, Editor, or Admin

1. Click on your video
2. Click **"Edit"** button
3. Modify:
   - Title
   - Description
4. Click **"Save Changes"**

### Delete a Video

**Required:** Must be the video owner or Admin

1. Find your video in the Dashboard
2. Click **"Delete"** button (trash icon)
3. Confirm deletion in the dialog
4. Video and all associated files are permanently removed

**⚠️ Warning:** Deletion is permanent and cannot be undone!

---

## Admin Panel

**Required Role:** Admin only

### Accessing Admin Panel

1. Log in as Admin
2. Click **"Admin Panel"** in the navigation bar

### Admin Dashboard

#### System Statistics

View at-a-glance metrics:
- **Total Users**: Number of registered users
- **Active Users**: Currently active accounts
- **Total Videos**: All videos in the system
- **Storage Used**: Total disk space used

### User Management

#### View All Users

The user table shows:
- Email address
- Full name
- Role (Viewer, Editor, Admin)
- Status (Active/Inactive)
- Account creation date
- Action buttons

#### Change User Role

1. Find the user in the table
2. Click **"Change Role"** button
3. A modal opens showing current role
4. Click the desired new role:
   - **Viewer**: Basic access
   - **Editor**: Can upload videos
   - **Admin**: Full system access
5. Confirm the change
6. Role updates immediately

**Note:** You cannot change your own role

#### Activate/Deactivate User

1. Find the user in the table
2. Click **"Deactivate"** (for active users) or **"Activate"** (for inactive users)
3. Confirm the action
4. User status updates immediately

**Deactivated users:**
- Cannot log in
- Cannot access the system
- Data is preserved
- Can be reactivated later

**Note:** You cannot deactivate your own account

#### Delete User

1. Find the user in the table
2. Click **"Delete"** button
3. Confirm deletion (this is permanent!)
4. User account and associated data are removed

**⚠️ Warning:** 
- Deletion is permanent
- User videos may be deleted (configurable)
- You cannot delete your own account

### Search and Filter Users

- **Search box**: Find users by email or name
- **Role filter**: Show only Admins, Editors, or Viewers
- **Status filter**: Show active or inactive users
- **Sort options**: Sort by name, email, or creation date

---

## Troubleshooting

### Common Issues

#### Cannot Login

**Problem:** "Invalid credentials" error

**Solutions:**
1. Double-check your email and password
2. Ensure Caps Lock is OFF
3. Try resetting your password (if feature available)
4. Contact system administrator

---

#### Video Upload Fails

**Problem:** Upload doesn't start or fails

**Solutions:**
1. **Check file format**: Must be MP4, WebM, MOV, or MKV
2. **Check file size**: Must be under 500MB
3. **Check internet connection**: Ensure stable connection
4. **Clear browser cache**: Hard refresh (Ctrl+Shift+R or Cmd+Shift+R)
5. **Try different browser**: Use Chrome, Firefox, or Edge

---

#### Video Stuck in "Processing"

**Problem:** Video stays in processing status

**Solutions:**
1. **Wait**: Large videos may take time (up to 10-15 minutes)
2. **Refresh page**: Check if status updates
3. **Check video format**: Some formats may not be supported
4. **Contact admin**: If stuck for over 30 minutes

---

#### Cannot See Upload Button

**Problem:** Upload option not available

**Solution:**
- Check your user role (top-right corner)
- Only **Editors** and **Admins** can upload
- Contact admin to change your role

---

#### Cannot Access Admin Panel

**Problem:** No Admin Panel link visible

**Solution:**
- Admin Panel is only for users with **Admin** role
- Check your role badge next to your name
- Contact existing admin to promote you

---

#### Video Won't Play

**Problem:** Video player shows error

**Solutions:**
1. **Wait for processing**: Ensure status is "Completed"
2. **Check browser**: Update to latest version
3. **Try different browser**: Some formats work better in specific browsers
4. **Clear cache**: Hard refresh the page
5. **Check file**: Video may be corrupted

---

#### Lost Connection / "Socket disconnected"

**Problem:** Real-time updates stop working

**Solutions:**
1. **Check internet**: Ensure connection is stable
2. **Refresh page**: Reload the application
3. **Check backend**: Ensure server is running
4. **Wait and retry**: Connection may be temporarily down

---

### Getting Help

If you encounter persistent issues:

1. **Check browser console**: Press F12 → Console tab → Screenshot any errors
2. **Check internet connection**: Ensure stable connection
3. **Try incognito mode**: Rules out extension conflicts
4. **Contact support**: Provide:
   - What you were trying to do
   - Error messages
   - Browser and OS version
   - Screenshots (if applicable)

---

## Best Practices

### For All Users

✅ **Do:**
- Use strong, unique passwords
- Log out when done
- Keep video titles descriptive
- Add meaningful descriptions
- Check sensitivity ratings

❌ **Don't:**
- Share your password
- Upload copyrighted content
- Upload inappropriate content
- Leave sessions open on shared computers

### For Editors

✅ **Do:**
- Compress large videos before upload
- Use supported formats
- Add complete metadata
- Wait for processing to complete
- Check video quality after upload

❌ **Don't:**
- Upload multiple large videos simultaneously
- Close browser during upload
- Upload corrupted files

### For Admins

✅ **Do:**
- Regularly review user access
- Monitor system statistics
- Check audit logs periodically
- Deactivate unused accounts
- Document role changes

❌ **Don't:**
- Delete users without backup
- Give admin access unnecessarily
- Ignore failed processing jobs
- Modify your own role

---

## Keyboard Shortcuts

### Video Player

- `Space`: Play/Pause
- `M`: Mute/Unmute
- `F`: Toggle fullscreen
- `←`: Rewind 5 seconds
- `→`: Forward 5 seconds
- `↑`: Increase volume
- `↓`: Decrease volume

### General

- `Ctrl/Cmd + K`: Focus search
- `Esc`: Close modals/dialogs

---

## FAQ

**Q: How long does video processing take?**  
A: Usually 2-10 minutes depending on video size and format. Large videos (>100MB) may take longer.

**Q: Can I edit a video after uploading?**  
A: You can edit title and description, but not the video file itself. Delete and re-upload for changes.

**Q: What happens to my videos if my account is deactivated?**  
A: Videos remain in the system but you cannot access them. Admins can still manage them.

**Q: Can I download videos?**  
A: Yes, using the download button on the video player (if enabled for your role).

**Q: Is there a limit on number of videos I can upload?**  
A: No upload limit per user, but storage space is shared. Check with admin for quotas.

**Q: What is sensitivity analysis?**  
A: Automated content analysis that rates videos based on potentially sensitive content using AI/ML algorithms.

---

**Need more help?** Contact your system administrator.

---

**User Manual Version:** 1.0  
**Last Updated:** January 5, 2026
