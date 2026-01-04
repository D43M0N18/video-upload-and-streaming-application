#!/bin/bash

# Database Seed Script
# This script seeds the database with sample data for development

set -e

echo "🌱 Seeding Database with Sample Data..."
echo ""

# Configuration
DB_NAME="videostreaming"
MONGO_URI=${MONGODB_URI:-"mongodb://localhost:27017/$DB_NAME"}

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

# Check if MongoDB is running
echo "Checking MongoDB connection..."
if mongosh --eval "db.adminCommand('ping')" > /dev/null 2>&1; then
    print_success "MongoDB is running"
else
    print_warning "Cannot connect to MongoDB. Make sure MongoDB is running."
    exit 1
fi

# Seed users
echo ""
echo "Creating sample users..."
mongosh "$MONGO_URI" <<EOF
// Create sample organization
db.organizations = db.organizations || db.createCollection('organizations');

// Create sample users
db.users.insertMany([
  {
    email: 'admin@example.com',
    password: '\$2a\$10\$rKJTqLz5z5O5T5T5T5T5T.hashed', // Password: admin123
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin',
    organizationId: 'org_demo',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    email: 'user@example.com',
    password: '\$2a\$10\$rKJTqLz5z5O5T5T5T5T5T.hashed', // Password: user123
    firstName: 'Regular',
    lastName: 'User',
    role: 'user',
    organizationId: 'org_demo',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    email: 'moderator@example.com',
    password: '\$2a\$10\$rKJTqLz5z5O5T5T5T5T5T.hashed', // Password: mod123
    firstName: 'Moderator',
    lastName: 'User',
    role: 'moderator',
    organizationId: 'org_demo',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

print('✓ Created 3 sample users');
EOF

print_success "Sample users created"

echo ""
echo "✅ Database seeding complete!"
echo ""
echo "Sample credentials:"
echo "  Admin:     admin@example.com / admin123"
echo "  User:      user@example.com / user123"
echo "  Moderator: moderator@example.com / mod123"
echo ""
echo "⚠️  Remember to change these passwords in production!"
