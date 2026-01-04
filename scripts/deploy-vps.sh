#!/bin/bash

# =============================================================================
# Automated Deployment Script for VPS (Ubuntu/Debian)
# =============================================================================
# This script automates the deployment of the Video Streaming Application
# to a VPS server running Ubuntu or Debian
#
# Usage: ./deploy-vps.sh <server-ip> <ssh-user>
# Example: ./deploy-vps.sh 192.168.1.100 root
# =============================================================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SERVER_IP=${1:-""}
SSH_USER=${2:-"root"}
APP_NAME="video-streaming"
DEPLOY_DIR="/var/www/${APP_NAME}"
DOMAIN=${3:-""}

# Functions
print_header() {
    echo ""
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}========================================${NC}"
    echo ""
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ $1${NC}"
}

# Validation
if [ -z "$SERVER_IP" ]; then
    print_error "Server IP not provided!"
    echo "Usage: ./deploy-vps.sh <server-ip> <ssh-user> [domain]"
    echo "Example: ./deploy-vps.sh 192.168.1.100 root example.com"
    exit 1
fi

print_header "Video Streaming Application - VPS Deployment"

echo "Configuration:"
echo "  Server IP: $SERVER_IP"
echo "  SSH User: $SSH_USER"
echo "  Domain: ${DOMAIN:-"Not configured (will use IP)"}"
echo ""

read -p "Proceed with deployment? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    print_warning "Deployment cancelled."
    exit 0
fi

# =============================================================================
# STEP 1: Build Application Locally
# =============================================================================

print_header "STEP 1: Building Application Locally"

print_info "Installing backend dependencies..."
cd backend
npm ci --production
print_success "Backend dependencies installed"

print_info "Building frontend..."
cd ../frontend
npm ci
npm run build
print_success "Frontend built"

cd ..

print_info "Creating deployment package..."
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
PACKAGE_NAME="${APP_NAME}-${TIMESTAMP}.tar.gz"

tar -czf "$PACKAGE_NAME" \
    --exclude='node_modules' \
    --exclude='.git' \
    --exclude='*.log' \
    --exclude='.env' \
    --exclude='uploads' \
    --exclude='tests' \
    backend/ \
    frontend/dist/ \
    scripts/ \
    package.json \
    README.md \
    LICENSE

print_success "Package created: $PACKAGE_NAME"

# =============================================================================
# STEP 2: Prepare Server
# =============================================================================

print_header "STEP 2: Preparing Server"

print_info "Connecting to server..."

ssh ${SSH_USER}@${SERVER_IP} << 'ENDSSH'
set -e

echo "Updating system packages..."
sudo apt update
sudo apt upgrade -y

echo "Installing Node.js 18..."
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt install -y nodejs
fi

echo "Installing FFmpeg..."
if ! command -v ffmpeg &> /dev/null; then
    sudo apt install -y ffmpeg
fi

echo "Installing Nginx..."
if ! command -v nginx &> /dev/null; then
    sudo apt install -y nginx
fi

echo "Installing PM2..."
if ! command -v pm2 &> /dev/null; then
    sudo npm install -g pm2
fi

echo "Installing MongoDB (optional - skip if using MongoDB Atlas)..."
# sudo apt install -y mongodb-org

echo "Creating application directories..."
sudo mkdir -p /var/www/video-streaming
sudo mkdir -p /var/www/uploads/{videos,thumbnails,temp}
sudo mkdir -p /var/log/video-app

echo "Setting permissions..."
sudo chown -R $USER:$USER /var/www/video-streaming
sudo chown -R $USER:$USER /var/www/uploads
sudo chown -R $USER:$USER /var/log/video-app

ENDSSH

print_success "Server prepared"

# =============================================================================
# STEP 3: Transfer Files
# =============================================================================

print_header "STEP 3: Transferring Files"

print_info "Uploading package to server..."
scp "$PACKAGE_NAME" ${SSH_USER}@${SERVER_IP}:/tmp/

print_info "Extracting package on server..."
ssh ${SSH_USER}@${SERVER_IP} << ENDSSH
cd /var/www/video-streaming
tar -xzf /tmp/$PACKAGE_NAME
rm /tmp/$PACKAGE_NAME
ENDSSH

print_success "Files transferred"

# =============================================================================
# STEP 4: Configure Environment
# =============================================================================

print_header "STEP 4: Configuring Environment"

print_warning "Please configure the following environment variables on the server:"
echo ""
echo "1. SSH into the server: ssh ${SSH_USER}@${SERVER_IP}"
echo "2. Create .env file: nano /var/www/video-streaming/backend/.env"
echo "3. Add the following variables:"
echo ""
cat << 'EOF'
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb://localhost:27017/videostreaming
JWT_SECRET=<generate-random-secret>
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://your-domain.com
MAX_FILE_SIZE=524288000
UPLOAD_PATH=/var/www/uploads
ALLOWED_VIDEO_TYPES=video/mp4,video/mpeg,video/quicktime
FFMPEG_PATH=/usr/bin/ffmpeg
LOG_LEVEL=info
LOG_FILE=/var/log/video-app/app.log
EOF
echo ""

read -p "Press Enter when environment is configured..."

# =============================================================================
# STEP 5: Install Dependencies & Start Application
# =============================================================================

print_header "STEP 5: Starting Application"

ssh ${SSH_USER}@${SERVER_IP} << 'ENDSSH'
cd /var/www/video-streaming/backend

echo "Installing production dependencies..."
npm ci --production

echo "Stopping existing PM2 processes..."
pm2 delete video-streaming-api || true

echo "Starting application with PM2..."
pm2 start server.js --name video-streaming-api --env production

echo "Saving PM2 configuration..."
pm2 save

echo "Setting up PM2 startup script..."
pm2 startup | tail -n 1 | bash || true

ENDSSH

print_success "Application started"

# =============================================================================
# STEP 6: Configure Nginx
# =============================================================================

print_header "STEP 6: Configuring Nginx"

if [ -n "$DOMAIN" ]; then
    NGINX_CONFIG="server {
    listen 80;
    server_name ${DOMAIN} www.${DOMAIN};
    
    # API Backend
    location /api/ {
        proxy_pass http://localhost:5000/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        client_max_body_size 500M;
    }
    
    # Socket.io
    location /socket.io/ {
        proxy_pass http://localhost:5000/socket.io/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
    }
    
    # Frontend
    location / {
        root /var/www/video-streaming/frontend/dist;
        try_files \$uri \$uri/ /index.html;
    }
    
    # Static files
    location /uploads/ {
        alias /var/www/uploads/;
        expires 30d;
        add_header Cache-Control \"public, immutable\";
    }
}"

    echo "$NGINX_CONFIG" > /tmp/nginx-config

    print_info "Uploading Nginx configuration..."
    scp /tmp/nginx-config ${SSH_USER}@${SERVER_IP}:/tmp/

    ssh ${SSH_USER}@${SERVER_IP} << ENDSSH
sudo mv /tmp/nginx-config /etc/nginx/sites-available/video-streaming
sudo ln -sf /etc/nginx/sites-available/video-streaming /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
ENDSSH

    print_success "Nginx configured for domain: $DOMAIN"
    
    print_info "To enable SSL, run: sudo certbot --nginx -d ${DOMAIN}"
else
    print_warning "No domain provided. Configure Nginx manually for IP-based access."
fi

# =============================================================================
# STEP 7: Configure Firewall
# =============================================================================

print_header "STEP 7: Configuring Firewall"

ssh ${SSH_USER}@${SERVER_IP} << 'ENDSSH'
if command -v ufw &> /dev/null; then
    echo "Configuring UFW firewall..."
    sudo ufw allow 22/tcp
    sudo ufw allow 80/tcp
    sudo ufw allow 443/tcp
    sudo ufw --force enable
    echo "Firewall configured"
else
    echo "UFW not installed, skipping firewall configuration"
fi
ENDSSH

print_success "Firewall configured"

# =============================================================================
# DEPLOYMENT COMPLETE
# =============================================================================

print_header "DEPLOYMENT COMPLETE!"

echo ""
print_success "Application deployed successfully!"
echo ""
echo "Next steps:"
echo "  1. Configure your domain DNS to point to: $SERVER_IP"
if [ -n "$DOMAIN" ]; then
    echo "  2. Install SSL certificate: ssh ${SSH_USER}@${SERVER_IP} 'sudo certbot --nginx -d ${DOMAIN}'"
    echo "  3. Access your application: http://${DOMAIN}"
else
    echo "  2. Access your application: http://${SERVER_IP}"
fi
echo "  4. Monitor logs: ssh ${SSH_USER}@${SERVER_IP} 'pm2 logs video-streaming-api'"
echo "  5. Update frontend .env with API URL"
echo ""

print_info "Useful commands:"
echo "  - Check status: ssh ${SSH_USER}@${SERVER_IP} 'pm2 status'"
echo "  - View logs: ssh ${SSH_USER}@${SERVER_IP} 'pm2 logs'"
echo "  - Restart app: ssh ${SSH_USER}@${SERVER_IP} 'pm2 restart video-streaming-api'"
echo "  - Monitor: ssh ${SSH_USER}@${SERVER_IP} 'pm2 monit'"
echo ""

# Cleanup
rm -f "$PACKAGE_NAME" /tmp/nginx-config

print_success "Deployment script completed!"
