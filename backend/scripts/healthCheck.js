#!/usr/bin/env node
/**
 * Health Check Script
 * Verifies that the application and its dependencies are healthy
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import http from 'http';
import fs from 'fs';

dotenv.config();

const checks = {
  database: false,
  application: false,
  filesystem: false,
  environment: false
};

async function checkDatabase() {
  console.log('Checking database connection...');
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000
    });
    console.log('✓ Database connection successful');
    checks.database = true;
    await mongoose.connection.close();
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    checks.database = false;
  }
}

async function checkApplication() {
  console.log('Checking application server...');
  
  return new Promise((resolve) => {
    const port = process.env.PORT || 5000;
    const options = {
      hostname: 'localhost',
      port: port,
      path: '/health',
      method: 'GET',
      timeout: 5000
    };

    const req = http.request(options, (res) => {
      if (res.statusCode === 200) {
        console.log('✓ Application server is running');
        checks.application = true;
      } else {
        console.error(`❌ Application server returned status ${res.statusCode}`);
        checks.application = false;
      }
      resolve();
    });

    req.on('error', (error) => {
      console.error('❌ Application server is not responding:', error.message);
      checks.application = false;
      resolve();
    });

    req.on('timeout', () => {
      console.error('❌ Application server request timed out');
      checks.application = false;
      req.destroy();
      resolve();
    });

    req.end();
  });
}

async function checkFileSystem() {
  console.log('Checking filesystem access...');
  try {
    const uploadPath = process.env.UPLOAD_PATH || './uploads';
    const tempPath = process.env.TEMP_PATH || './temp';

    // Check if directories exist and are writable
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    if (!fs.existsSync(tempPath)) {
      fs.mkdirSync(tempPath, { recursive: true });
    }

    // Test write permissions
    const testFile = `${tempPath}/health-check-${Date.now()}.txt`;
    fs.writeFileSync(testFile, 'health check');
    fs.unlinkSync(testFile);

    console.log('✓ Filesystem access successful');
    checks.filesystem = true;
  } catch (error) {
    console.error('❌ Filesystem access failed:', error.message);
    checks.filesystem = false;
  }
}

function checkEnvironment() {
  console.log('Checking environment variables...');
  
  const requiredVars = [
    'NODE_ENV',
    'PORT',
    'MONGODB_URI',
    'JWT_SECRET'
  ];

  const missingVars = requiredVars.filter(varName => !process.env[varName]);

  if (missingVars.length > 0) {
    console.error('❌ Missing environment variables:', missingVars.join(', '));
    checks.environment = false;
  } else {
    console.log('✓ All required environment variables are set');
    checks.environment = true;
  }
}

async function runHealthChecks() {
  console.log('=== System Health Check ===\n');

  // Run all checks
  checkEnvironment();
  await checkDatabase();
  await checkFileSystem();
  await checkApplication();

  // Summary
  console.log('\n=== Health Check Summary ===');
  console.log(`Database:     ${checks.database ? '✓ PASS' : '❌ FAIL'}`);
  console.log(`Application:  ${checks.application ? '✓ PASS' : '❌ FAIL'}`);
  console.log(`Filesystem:   ${checks.filesystem ? '✓ PASS' : '❌ FAIL'}`);
  console.log(`Environment:  ${checks.environment ? '✓ PASS' : '❌ FAIL'}`);

  const allHealthy = Object.values(checks).every(check => check === true);

  if (allHealthy) {
    console.log('\n✓ All systems healthy!');
    process.exit(0);
  } else {
    console.log('\n❌ Some systems are unhealthy!');
    process.exit(1);
  }
}

runHealthChecks();
