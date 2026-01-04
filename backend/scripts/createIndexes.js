#!/usr/bin/env node
/**
 * Create Database Indexes Script
 * Creates all necessary indexes for optimal performance
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../src/models/User.js';
import AuditLog from '../src/models/AuditLog.js';

dotenv.config();

async function createIndexes() {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✓ Connected to database\n');

    console.log('Creating indexes...\n');

    // User indexes
    console.log('Creating User indexes...');
    await User.collection.createIndex({ email: 1 }, { unique: true });
    await User.collection.createIndex({ tenantId: 1 });
    await User.collection.createIndex({ role: 1 });
    await User.collection.createIndex({ isActive: 1 });
    await User.collection.createIndex({ createdAt: -1 });
    await User.collection.createIndex({ lastLogin: -1 });
    await User.collection.createIndex({ email: 'text', firstName: 'text', lastName: 'text' });
    console.log('✓ User indexes created');

    // AuditLog indexes
    console.log('Creating AuditLog indexes...');
    await AuditLog.collection.createIndex({ userId: 1, timestamp: -1 });
    await AuditLog.collection.createIndex({ action: 1, timestamp: -1 });
    await AuditLog.collection.createIndex({ status: 1, timestamp: -1 });
    await AuditLog.collection.createIndex({ timestamp: -1 });
    await AuditLog.collection.createIndex({ 
      timestamp: 1 
    }, { 
      expireAfterSeconds: parseInt(process.env.AUDIT_RETENTION_DAYS || 90) * 24 * 60 * 60 
    });
    console.log('✓ AuditLog indexes created');

    // Verify indexes
    console.log('\nVerifying indexes...');
    const userIndexes = await User.collection.getIndexes();
    const auditLogIndexes = await AuditLog.collection.getIndexes();

    console.log('\nUser Indexes:');
    Object.keys(userIndexes).forEach(indexName => {
      console.log(`  - ${indexName}`);
    });

    console.log('\nAuditLog Indexes:');
    Object.keys(auditLogIndexes).forEach(indexName => {
      console.log(`  - ${indexName}`);
    });

    console.log('\n✓ All indexes created successfully!');

  } catch (error) {
    console.error('❌ Error creating indexes:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
}

createIndexes();
