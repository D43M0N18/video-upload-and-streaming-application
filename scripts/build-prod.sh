#!/bin/bash

# Production Build Script
# This script builds the application for production deployment

set -e

echo "🏗️  Building Video Streaming Application for Production..."
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

# Clean previous builds
echo "🧹 Cleaning previous builds..."
rm -rf backend/dist
rm -rf frontend/dist
print_success "Cleaned previous builds"

# Install backend dependencies
echo ""
echo "📦 Installing backend production dependencies..."
cd backend
npm ci --only=production
print_success "Backend dependencies installed"

# Run backend tests
echo ""
echo "🧪 Running backend tests..."
npm test || {
    print_error "Backend tests failed"
    exit 1
}
print_success "Backend tests passed"

# Build frontend
echo ""
echo "🏗️  Building frontend..."
cd ../frontend
npm ci
npm run build || {
    print_error "Frontend build failed"
    exit 1
}
print_success "Frontend built successfully"

# Create production archive
echo ""
echo "📦 Creating production archive..."
cd ..
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
ARCHIVE_NAME="video-streaming-$TIMESTAMP.tar.gz"

tar -czf "$ARCHIVE_NAME" \
    --exclude='node_modules' \
    --exclude='.git' \
    --exclude='*.log' \
    --exclude='.env' \
    --exclude='uploads' \
    backend/ \
    frontend/dist/ \
    documentation/ \
    README.md \
    LICENSE

print_success "Created production archive: $ARCHIVE_NAME"

echo ""
echo "✅ Production build complete!"
echo ""
echo "Archive: $ARCHIVE_NAME"
echo "Size: $(du -h $ARCHIVE_NAME | cut -f1)"
echo ""
echo "To deploy:"
echo "  1. Transfer $ARCHIVE_NAME to your production server"
echo "  2. Extract: tar -xzf $ARCHIVE_NAME"
echo "  3. Follow deployment guide in documentation/DEPLOYMENT.md"
