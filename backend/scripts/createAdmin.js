#!/usr/bin/env node
/**
 * Create Admin User Script
 * Creates a new admin user in the database
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import readline from 'readline';
import User from '../src/models/User.js';

dotenv.config();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const question = (query) => new Promise((resolve) => rl.question(query, resolve));

async function createAdmin() {
  try {
    // Connect to database
    console.log('Connecting to database...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✓ Connected to database\n');

    // Get admin details
    console.log('=== Create Admin User ===\n');
    
    const email = await question('Email: ');
    const firstName = await question('First Name: ');
    const lastName = await question('Last Name: ');
    const password = await question('Password (min 8 chars): ');
    const tenantId = await question('Tenant ID (default: default): ') || 'default';

    // Validate inputs
    if (!email || !firstName || !lastName || !password) {
      console.error('❌ All fields are required!');
      process.exit(1);
    }

    if (password.length < 8) {
      console.error('❌ Password must be at least 8 characters!');
      process.exit(1);
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      console.error('❌ User with this email already exists!');
      process.exit(1);
    }

    // Create admin user
    const admin = await User.create({
      email,
      firstName,
      lastName,
      password,
      role: 'admin',
      tenantId,
      isActive: true
    });

    console.log('\n✓ Admin user created successfully!');
    console.log('\nAdmin Details:');
    console.log('================');
    console.log(`ID: ${admin._id}`);
    console.log(`Email: ${admin.email}`);
    console.log(`Name: ${admin.fullName}`);
    console.log(`Role: ${admin.role}`);
    console.log(`Tenant: ${admin.tenantId}`);
    console.log('================\n');

  } catch (error) {
    console.error('❌ Error creating admin:', error.message);
    process.exit(1);
  } finally {
    rl.close();
    await mongoose.connection.close();
    process.exit(0);
  }
}

createAdmin();
