/**
 * Script to List All Users
 * Usage: node scripts/listUsers.js
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../src/models/User.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '../.env') });

async function listUsers() {
  try {
    // Connect to MongoDB
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Find all users
    const users = await User.find({}).sort({ createdAt: -1 });

    if (users.length === 0) {
      console.log('📋 No users found in the database.');
      process.exit(0);
    }

    console.log(`📋 Total Users: ${users.length}\n`);
    console.log('─'.repeat(100));

    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.fullName} (${user.email})`);
      console.log(`   Role: ${user.role}`);
      console.log(`   Status: ${user.isActive ? 'Active' : 'Inactive'}`);
      console.log(`   Tenant: ${user.tenantId}`);
      console.log(`   Created: ${user.createdAt.toLocaleString()}`);
      if (user.lastLogin) {
        console.log(`   Last Login: ${user.lastLogin.toLocaleString()}`);
      }
      console.log('─'.repeat(100));
    });

    process.exit(0);
  } catch (error) {
    console.error('❌ Error listing users:', error.message);
    process.exit(1);
  }
}

listUsers();
