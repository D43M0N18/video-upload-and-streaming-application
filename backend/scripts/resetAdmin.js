#!/usr/bin/env node
/**
 * Reset Admin User Script
 * Deletes and recreates the admin user with a known password
 */

import mongoose from 'mongoose';
import User from '../src/models/User.js';
import dotenv from 'dotenv';

dotenv.config();

async function resetAdmin() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/video-streaming');
    console.log('✅ Connected to database');

    // Delete existing user
    const deleted = await User.deleteOne({ email: 'xyz@gmail.com' });
    console.log(`🗑️  Deleted ${deleted.deletedCount} existing user(s)`);

    // Create new admin user
    const admin = await User.create({
      email: 'xyz@gmail.com',
      firstName: 'Test',
      lastName: 'Admin',
      password: 'Password123!',
      role: 'admin',
      tenantId: 'default',
      isActive: true
    });

    console.log('✅ Created new admin user:');
    console.log('   Email:', admin.email);
    console.log('   Role:', admin.role);
    console.log('   ID:', admin._id);
    console.log('\n📝 Login credentials:');
    console.log('   Email: xyz@gmail.com');
    console.log('   Password: Password123!');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

resetAdmin();
