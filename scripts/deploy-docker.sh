#!/bin/bash

# =============================================================================
# Docker Deployment Script
# =============================================================================
# This script deploys the application using Docker and Docker Compose
#
# Usage: ./deploy-docker.sh [environment]
# Example: ./deploy-docker.sh production
# =============================================================================

set -e

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

ENVIRONMENT=${1:-"production"}

print_header() {
    echo ""
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}========================================${NC}"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ $1${NC}"
}

print_header "Docker Deployment - $ENVIRONMENT"

# =============================================================================
# STEP 1: Build Images
# =============================================================================

print_header "STEP 1: Building Docker Images"

print_info "Building backend image..."
docker build -t video-streaming-backend:latest ./backend
print_success "Backend image built"

print_info "Building frontend..."
cd frontend
npm run build
cd ..
print_success "Frontend built"

# =============================================================================
# STEP 2: Start Services
# =============================================================================

print_header "STEP 2: Starting Services"

print_info "Starting Docker Compose services..."
docker-compose -f docker-compose.prod.yml up -d

print_success "Services started"

# =============================================================================
# STEP 3: Health Check
# =============================================================================

print_header "STEP 3: Health Check"

sleep 5

print_info "Checking backend..."
if curl -f http://localhost:5000/api/health &> /dev/null; then
    print_success "Backend is healthy"
else
    echo "Backend health check failed"
fi

print_info "Checking MongoDB..."
if docker exec video-streaming-mongodb mongosh --eval "db.adminCommand('ping')" &> /dev/null; then
    print_success "MongoDB is healthy"
else
    echo "MongoDB health check failed"
fi

# =============================================================================
# COMPLETE
# =============================================================================

print_header "DEPLOYMENT COMPLETE!"

echo ""
echo "Services running:"
docker-compose -f docker-compose.prod.yml ps
echo ""
echo "Access application:"
echo "  - Backend API: http://localhost:5000"
echo "  - Frontend: http://localhost (via Nginx)"
echo ""
echo "Useful commands:"
echo "  - View logs: docker-compose -f docker-compose.prod.yml logs -f"
echo "  - Stop: docker-compose -f docker-compose.prod.yml down"
echo "  - Restart: docker-compose -f docker-compose.prod.yml restart"
echo ""

print_success "Docker deployment completed!"
