/**
 * Script to Update User Role
 * Usage: node scripts/updateUserRole.js <email> <newRole>
 * Example: node scripts/updateUserRole.js user@example.com editor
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

const validRoles = ['viewer', 'editor', 'admin'];

async function updateUserRole(email, newRole) {
  try {
    // Validate role
    if (!validRoles.includes(newRole)) {
      console.error(`❌ Invalid role: ${newRole}`);
      console.log(`Valid roles are: ${validRoles.join(', ')}`);
      process.exit(1);
    }

    // Connect to MongoDB
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find user
    const user = await User.findOne({ email: email.toLowerCase() });
    
    if (!user) {
      console.error(`❌ User not found: ${email}`);
      process.exit(1);
    }

    const oldRole = user.role;
    
    // Update role
    user.role = newRole;
    await user.save();

    console.log('✅ User role updated successfully!');
    console.log(`\n📋 User Details:`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Name: ${user.firstName} ${user.lastName}`);
    console.log(`   Old Role: ${oldRole}`);
    console.log(`   New Role: ${user.role}`);
    console.log(`\n💡 Note: User must logout and login again for changes to take effect.`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error updating user role:', error.message);
    process.exit(1);
  }
}

// Parse command line arguments
const args = process.argv.slice(2);

if (args.length !== 2) {
  console.log('Usage: node scripts/updateUserRole.js <email> <newRole>');
  console.log('Example: node scripts/updateUserRole.js user@example.com editor');
  console.log(`Valid roles: ${validRoles.join(', ')}`);
  process.exit(1);
}

const [email, newRole] = args;

updateUserRole(email, newRole);
