# Contributing Guide

Thank you for your interest in contributing to the Video Upload and Streaming Application! This document provides guidelines and instructions for contributing.

## Table of Contents
- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [How to Contribute](#how-to-contribute)
- [Coding Standards](#coding-standards)
- [Testing Guidelines](#testing-guidelines)
- [Commit Messages](#commit-messages)
- [Pull Request Process](#pull-request-process)

## Code of Conduct

### Our Pledge
We are committed to providing a welcoming and inclusive environment for everyone.

### Expected Behavior
- Be respectful and considerate
- Welcome diverse perspectives
- Focus on constructive feedback
- Support fellow contributors

### Unacceptable Behavior
- Harassment or discrimination
- Trolling or insulting comments
- Personal or political attacks
- Publishing private information

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB 6+
- FFmpeg
- Git
- Code editor (VS Code recommended)

### Fork and Clone

```bash
# Fork the repository on GitHub
# Then clone your fork
git clone https://github.com/YOUR-USERNAME/video-streaming.git
cd video-streaming

# Add upstream remote
git remote add upstream https://github.com/D43M0N18/video-streaming.git
```

## Development Setup

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your local configuration
npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
# Edit .env with your local configuration
npm run dev
```

### Database Setup

```bash
# Start MongoDB locally
mongod --dbpath /path/to/data

# Or use Docker
docker run -d -p 27017:27017 --name mongodb mongo:6
```

## How to Contribute

### Reporting Bugs

Before submitting a bug report:
1. Check existing issues to avoid duplicates
2. Use the latest version
3. Verify it's actually a bug

**Bug Report Template:**

```markdown
**Describe the bug**
A clear description of the bug.

**To Reproduce**
Steps to reproduce:
1. Go to '...'
2. Click on '...'
3. See error

**Expected behavior**
What you expected to happen.

**Screenshots**
If applicable, add screenshots.

**Environment:**
- OS: [e.g., macOS, Windows, Ubuntu]
- Node Version: [e.g., 18.16.0]
- Browser: [e.g., Chrome 120]

**Additional context**
Any other relevant information.
```

### Suggesting Features

**Feature Request Template:**

```markdown
**Problem Statement**
Describe the problem this feature would solve.

**Proposed Solution**
Describe your proposed solution.

**Alternatives Considered**
Other solutions you've considered.

**Additional Context**
Any other relevant information.
```

### Contributing Code

#### 1. Find an Issue
- Look for issues labeled `good first issue` or `help wanted`
- Or create a new issue to discuss your idea

#### 2. Create a Branch

```bash
# Update your fork
git checkout main
git pull upstream main

# Create a feature branch
git checkout -b feature/your-feature-name

# Or for bug fixes
git checkout -b fix/bug-description
```

#### 3. Make Changes
- Write clean, maintainable code
- Follow coding standards (see below)
- Add tests for new features
- Update documentation

#### 4. Test Your Changes

```bash
# Backend tests
cd backend
npm test

# Frontend tests (when implemented)
cd frontend
npm test

# Manual testing
npm run dev
```

#### 5. Commit Your Changes

```bash
git add .
git commit -m "feat: add video thumbnail generation"
```

#### 6. Push to Your Fork

```bash
git push origin feature/your-feature-name
```

#### 7. Create a Pull Request
- Go to your fork on GitHub
- Click "New Pull Request"
- Fill out the PR template
- Link related issues

## Coding Standards

### JavaScript/Node.js

#### General Principles
- Use ES6+ features
- Prefer `const` over `let`, avoid `var`
- Use meaningful variable names
- Keep functions small and focused
- Write self-documenting code

#### Example Code Style

```javascript
// Good ✅
const getActiveUsers = async (organizationId) => {
  try {
    const users = await User.find({ 
      organizationId, 
      isActive: true 
    });
    return users;
  } catch (error) {
    logger.error('Failed to fetch active users', error);
    throw error;
  }
};

// Bad ❌
const getUsers = async (id) => {
  var u = await User.find({ organizationId: id, isActive: true });
  return u;
};
```

### React/JSX

#### Component Structure

```jsx
// Good ✅
import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';

const VideoCard = ({ video, onDelete }) => {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete(video.id);
    } catch (error) {
      console.error('Delete failed:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="video-card">
      <h3>{video.title}</h3>
      <button onClick={handleDelete} disabled={isDeleting}>
        {isDeleting ? 'Deleting...' : 'Delete'}
      </button>
    </div>
  );
};

VideoCard.propTypes = {
  video: PropTypes.shape({
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
  }).isRequired,
  onDelete: PropTypes.func.isRequired,
};

export default VideoCard;
```

### File Naming Conventions

```
Backend:
- Files: camelCase (e.g., userController.js)
- Classes: PascalCase (e.g., User.js for models)
- Routes: kebab-case (e.g., auth.routes.js)

Frontend:
- Components: PascalCase (e.g., VideoCard.jsx)
- Utilities: camelCase (e.g., formatDate.js)
- Hooks: camelCase with 'use' prefix (e.g., useAuth.js)
```

### Comments and Documentation

```javascript
/**
 * Processes a video file and generates thumbnails
 * 
 * @param {string} videoId - The ID of the video to process
 * @param {Object} options - Processing options
 * @param {boolean} options.generateThumbnail - Whether to generate thumbnail
 * @param {string} options.quality - Output quality (low, medium, high)
 * @returns {Promise<Object>} Processing result
 * @throws {ProcessingError} If video processing fails
 */
const processVideo = async (videoId, options = {}) => {
  // Implementation
};
```

### Error Handling

```javascript
// Always use try-catch for async operations
const uploadVideo = async (req, res, next) => {
  try {
    const video = await videoService.upload(req.file);
    res.json({ success: true, video });
  } catch (error) {
    // Log the error
    logger.error('Video upload failed:', error);
    
    // Pass to error handler
    next(error);
  }
};
```

## Testing Guidelines

### Backend Testing with Jest

```javascript
// tests/controllers/videoController.test.js
describe('VideoController', () => {
  describe('uploadVideo', () => {
    it('should upload video successfully', async () => {
      const mockFile = {
        filename: 'test.mp4',
        size: 1024,
        mimetype: 'video/mp4'
      };
      
      const result = await videoController.upload(mockFile);
      
      expect(result).toHaveProperty('videoId');
      expect(result.status).toBe('uploaded');
    });

    it('should reject invalid file type', async () => {
      const mockFile = {
        filename: 'test.txt',
        mimetype: 'text/plain'
      };
      
      await expect(
        videoController.upload(mockFile)
      ).rejects.toThrow('Invalid file type');
    });
  });
});
```

### Frontend Testing (Example)

```javascript
// tests/components/VideoCard.test.jsx
import { render, screen, fireEvent } from '@testing-library/react';
import VideoCard from '../VideoCard';

describe('VideoCard', () => {
  const mockVideo = {
    id: '123',
    title: 'Test Video',
    duration: 120
  };

  it('renders video title', () => {
    render(<VideoCard video={mockVideo} />);
    expect(screen.getByText('Test Video')).toBeInTheDocument();
  });

  it('calls onDelete when delete button clicked', () => {
    const onDelete = jest.fn();
    render(<VideoCard video={mockVideo} onDelete={onDelete} />);
    
    fireEvent.click(screen.getByText('Delete'));
    expect(onDelete).toHaveBeenCalledWith('123');
  });
});
```

### Test Coverage

- Aim for at least 70% code coverage
- Focus on critical paths
- Test edge cases and error scenarios
- Write integration tests for APIs

## Commit Messages

Follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

### Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- **feat**: New feature
- **fix**: Bug fix
- **docs**: Documentation changes
- **style**: Code style changes (formatting)
- **refactor**: Code refactoring
- **perf**: Performance improvements
- **test**: Adding or updating tests
- **chore**: Maintenance tasks

### Examples

```bash
# Feature
git commit -m "feat(upload): add video thumbnail generation"

# Bug fix
git commit -m "fix(auth): resolve JWT token expiration issue"

# Documentation
git commit -m "docs(api): update authentication endpoints"

# With body
git commit -m "feat(streaming): implement adaptive bitrate

- Add HLS manifest generation
- Support multiple quality levels
- Update video player to handle HLS

Closes #123"
```

## Pull Request Process

### PR Template

When creating a PR, include:

```markdown
## Description
Brief description of changes.

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Related Issues
Closes #123

## Changes Made
- Added video thumbnail generation
- Updated video processing service
- Added tests for thumbnail generation

## Testing
- [ ] Unit tests pass
- [ ] Integration tests pass
- [ ] Manual testing completed

## Screenshots (if applicable)
[Add screenshots here]

## Checklist
- [ ] Code follows project style guidelines
- [ ] Self-review completed
- [ ] Comments added for complex code
- [ ] Documentation updated
- [ ] No new warnings generated
- [ ] Tests added/updated
- [ ] All tests passing
```

### Review Process

1. **Automated Checks**: CI/CD pipeline runs tests
2. **Code Review**: Maintainers review your code
3. **Feedback**: Address any requested changes
4. **Approval**: Once approved, PR will be merged

### After Your PR is Merged

```bash
# Update your local repository
git checkout main
git pull upstream main

# Delete your feature branch
git branch -d feature/your-feature-name
git push origin --delete feature/your-feature-name
```

## Project Structure

```
video-streaming/
├── backend/
│   ├── src/
│   │   ├── config/        # Configuration files
│   │   ├── controllers/   # Request handlers
│   │   ├── middleware/    # Custom middleware
│   │   ├── models/        # Database models
│   │   ├── routes/        # API routes
│   │   ├── services/      # Business logic
│   │   └── utils/         # Utility functions
│   ├── tests/             # Test files
│   └── server.js          # Entry point
├── frontend/
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── context/       # Context providers
│   │   ├── pages/         # Page components
│   │   ├── services/      # API services
│   │   └── utils/         # Utility functions
│   └── tests/             # Test files
└── documentation/         # Project documentation
```

## Areas for Contribution

### High Priority
- [ ] Implement comprehensive test suite
- [ ] Add video transcoding support
- [ ] Implement adaptive bitrate streaming (HLS/DASH)
- [ ] Add thumbnail generation
- [ ] Implement search functionality
- [ ] Add analytics dashboard

### Medium Priority
- [ ] Email notification system
- [ ] Video comments and ratings
- [ ] Playlist functionality
- [ ] Advanced admin dashboard
- [ ] Batch upload support
- [ ] Video embed functionality

### Low Priority
- [ ] Social media integration
- [ ] Video annotations
- [ ] Live streaming support
- [ ] Mobile app (React Native)
- [ ] Internationalization (i18n)
- [ ] Accessibility improvements

## Getting Help

- **Documentation**: Check `/documentation` folder
- **Issues**: Search existing issues or create new one
- **Discussions**: Use GitHub Discussions for questions
- **Email**: [Add maintainer email if available]

## Recognition

Contributors will be:
- Listed in CONTRIBUTORS.md
- Mentioned in release notes
- Given credit in documentation

## License

By contributing, you agree that your contributions will be licensed under the same license as the project (MIT License).

---

**Thank you for contributing!** 🎉

Your efforts help make this project better for everyone.
