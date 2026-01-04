#!/bin/bash

# Development Setup Script
# This script sets up the development environment for the video streaming application

set -e

echo "🚀 Setting up Video Streaming Application Development Environment..."
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Function to print colored output
print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

# Check Node.js installation
echo "Checking Node.js installation..."
if command -v node &> /dev/null; then
    NODE_VERSION=$(node -v)
    print_success "Node.js is installed: $NODE_VERSION"
else
    print_error "Node.js is not installed. Please install Node.js 18 or higher."
    exit 1
fi

# Check npm installation
echo "Checking npm installation..."
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm -v)
    print_success "npm is installed: $NPM_VERSION"
else
    print_error "npm is not installed."
    exit 1
fi

# Check MongoDB installation
echo "Checking MongoDB installation..."
if command -v mongod &> /dev/null; then
    MONGO_VERSION=$(mongod --version | head -n 1)
    print_success "MongoDB is installed: $MONGO_VERSION"
else
    print_warning "MongoDB is not installed locally. You'll need to use MongoDB Atlas or install MongoDB."
fi

# Check FFmpeg installation
echo "Checking FFmpeg installation..."
if command -v ffmpeg &> /dev/null; then
    FFMPEG_VERSION=$(ffmpeg -version | head -n 1)
    print_success "FFmpeg is installed: $FFMPEG_VERSION"
else
    print_warning "FFmpeg is not installed. Installing FFmpeg is required for video processing."
    
    # Offer to install FFmpeg
    if [[ "$OSTYPE" == "darwin"* ]]; then
        echo "Would you like to install FFmpeg using Homebrew? (y/n)"
        read -r install_ffmpeg
        if [[ "$install_ffmpeg" == "y" ]]; then
            if command -v brew &> /dev/null; then
                brew install ffmpeg
                print_success "FFmpeg installed successfully"
            else
                print_error "Homebrew not found. Please install Homebrew first."
            fi
        fi
    elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
        echo "Would you like to install FFmpeg? (y/n)"
        read -r install_ffmpeg
        if [[ "$install_ffmpeg" == "y" ]]; then
            sudo apt update
            sudo apt install -y ffmpeg
            print_success "FFmpeg installed successfully"
        fi
    fi
fi

echo ""
echo "📦 Installing Backend Dependencies..."
cd backend
if [ -f "package.json" ]; then
    npm install
    print_success "Backend dependencies installed"
else
    print_error "backend/package.json not found"
    exit 1
fi

echo ""
echo "📦 Installing Frontend Dependencies..."
cd ../frontend
if [ -f "package.json" ]; then
    npm install
    print_success "Frontend dependencies installed"
else
    print_error "frontend/package.json not found"
    exit 1
fi

echo ""
echo "⚙️  Setting up environment variables..."

# Setup backend .env
cd ../backend
if [ ! -f ".env" ]; then
    if [ -f ".env.example" ]; then
        cp .env.example .env
        print_success "Created backend/.env from .env.example"
        print_warning "Please update backend/.env with your configuration"
    else
        print_error "backend/.env.example not found"
    fi
else
    print_warning "backend/.env already exists"
fi

# Setup frontend .env
cd ../frontend
if [ ! -f ".env" ]; then
    if [ -f ".env.example" ]; then
        cp .env.example .env
        print_success "Created frontend/.env from .env.example"
        print_warning "Please update frontend/.env with your configuration"
    else
        print_error "frontend/.env.example not found"
    fi
else
    print_warning "frontend/.env already exists"
fi

echo ""
echo "📁 Creating upload directories..."
cd ../backend
mkdir -p uploads/videos uploads/thumbnails uploads/temp
print_success "Upload directories created"

echo ""
echo "✅ Development environment setup complete!"
echo ""
echo "Next steps:"
echo "  1. Update backend/.env with your MongoDB connection string and JWT secret"
echo "  2. Update frontend/.env with your API URL"
echo "  3. Start MongoDB (if running locally): mongod"
echo "  4. Start backend: cd backend && npm run dev"
echo "  5. Start frontend: cd frontend && npm run dev"
echo ""
echo "For more information, see README.md and QUICK_START.md"
