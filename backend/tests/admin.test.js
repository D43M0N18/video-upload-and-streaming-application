/**
 * Admin Controller Tests
 * Integration tests for admin functionality
 */

import request from 'supertest';
import { expect } from 'chai';
import app from '../src/app.js';
import User from '../src/models/User.js';
import AuditLog from '../src/models/AuditLog.js';
import { generateAccessToken } from '../src/config/jwt.js';
import mongoose from 'mongoose';

describe('Admin API Tests', () => {
  let adminToken;
  let editorToken;
  let viewerToken;
  let adminUser;
  let testUser;

  before(async () => {
    // Connect to test database
    await mongoose.connect(process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/video-platform-test');
    
    // Clear test data
    await User.deleteMany({});
    await AuditLog.deleteMany({});

    // Create test users
    adminUser = await User.create({
      email: 'admin@test.com',
      password: 'Admin123!@#',
      firstName: 'Admin',
      lastName: 'User',
      role: 'admin',
      tenantId: 'test-tenant',
      isActive: true
    });

    const editorUser = await User.create({
      email: 'editor@test.com',
      password: 'Editor123!@#',
      firstName: 'Editor',
      lastName: 'User',
      role: 'editor',
      tenantId: 'test-tenant',
      isActive: true
    });

    const viewerUser = await User.create({
      email: 'viewer@test.com',
      password: 'Viewer123!@#',
      firstName: 'Viewer',
      lastName: 'User',
      role: 'viewer',
      tenantId: 'test-tenant',
      isActive: true
    });

    testUser = await User.create({
      email: 'test@test.com',
      password: 'Test123!@#',
      firstName: 'Test',
      lastName: 'User',
      role: 'viewer',
      tenantId: 'test-tenant',
      isActive: true
    });

    // Generate tokens
    adminToken = generateAccessToken({
      userId: adminUser._id,
      email: adminUser.email,
      role: adminUser.role,
      tenantId: adminUser.tenantId
    });

    editorToken = generateAccessToken({
      userId: editorUser._id,
      email: editorUser.email,
      role: editorUser.role,
      tenantId: editorUser.tenantId
    });

    viewerToken = generateAccessToken({
      userId: viewerUser._id,
      email: viewerUser.email,
      role: viewerUser.role,
      tenantId: viewerUser.tenantId
    });
  });

  after(async () => {
    // Cleanup
    await User.deleteMany({});
    await AuditLog.deleteMany({});
    await mongoose.connection.close();
  });

  describe('GET /api/admin/users', () => {
    it('should get all users as admin', async () => {
      const res = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).to.be.true;
      expect(res.body.data.users).to.be.an('array');
      expect(res.body.data.users.length).to.be.at.least(4);
      expect(res.body.data.pagination).to.exist;
    });

    it('should deny access to non-admin users', async () => {
      await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${editorToken}`)
        .expect(403);
    });

    it('should filter users by role', async () => {
      const res = await request(app)
        .get('/api/admin/users?role=admin')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.data.users).to.be.an('array');
      res.body.data.users.forEach(user => {
        expect(user.role).to.equal('admin');
      });
    });

    it('should search users by email', async () => {
      const res = await request(app)
        .get('/api/admin/users?search=admin@test.com')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.data.users).to.be.an('array');
      expect(res.body.data.users.length).to.be.at.least(1);
      expect(res.body.data.users[0].email).to.include('admin');
    });

    it('should paginate users', async () => {
      const res = await request(app)
        .get('/api/admin/users?page=1&limit=2')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.data.users.length).to.be.at.most(2);
      expect(res.body.data.pagination.currentPage).to.equal(1);
      expect(res.body.data.pagination.pageSize).to.equal(2);
    });
  });

  describe('GET /api/admin/users/:id', () => {
    it('should get user by ID', async () => {
      const res = await request(app)
        .get(`/api/admin/users/${testUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).to.be.true;
      expect(res.body.data.user.email).to.equal('test@test.com');
    });

    it('should return 404 for non-existent user', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request(app)
        .get(`/api/admin/users/${fakeId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });

    it('should return 400 for invalid ID format', async () => {
      await request(app)
        .get('/api/admin/users/invalid-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400);
    });
  });

  describe('PUT /api/admin/users/:id/role', () => {
    it('should update user role', async () => {
      const res = await request(app)
        .put(`/api/admin/users/${testUser._id}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'editor' })
        .expect(200);

      expect(res.body.success).to.be.true;
      expect(res.body.data.user.role).to.equal('editor');

      // Verify audit log was created
      const auditLog = await AuditLog.findOne({
        userId: adminUser._id,
        action: 'user_role_change',
        'details.targetUserId': testUser._id.toString()
      });
      expect(auditLog).to.exist;
    });

    it('should not allow invalid role', async () => {
      await request(app)
        .put(`/api/admin/users/${testUser._id}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'superadmin' })
        .expect(400);
    });

    it('should not allow users to change their own role', async () => {
      const res = await request(app)
        .put(`/api/admin/users/${adminUser._id}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'viewer' })
        .expect(400);

      expect(res.body.message).to.include('own role');
    });
  });

  describe('PUT /api/admin/users/:id/status', () => {
    it('should deactivate user', async () => {
      const res = await request(app)
        .put(`/api/admin/users/${testUser._id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false })
        .expect(200);

      expect(res.body.success).to.be.true;
      expect(res.body.data.user.isActive).to.be.false;
    });

    it('should activate user', async () => {
      const res = await request(app)
        .put(`/api/admin/users/${testUser._id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: true })
        .expect(200);

      expect(res.body.success).to.be.true;
      expect(res.body.data.user.isActive).to.be.true;
    });

    it('should not allow non-boolean status', async () => {
      await request(app)
        .put(`/api/admin/users/${testUser._id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: 'yes' })
        .expect(400);
    });
  });

  describe('DELETE /api/admin/users/:id', () => {
    let userToDelete;

    beforeEach(async () => {
      userToDelete = await User.create({
        email: 'delete@test.com',
        password: 'Delete123!@#',
        firstName: 'Delete',
        lastName: 'Me',
        role: 'viewer',
        tenantId: 'test-tenant'
      });
    });

    it('should delete user', async () => {
      const res = await request(app)
        .delete(`/api/admin/users/${userToDelete._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).to.be.true;
      expect(res.body.message).to.include('deleted');

      // Verify user is deleted
      const deletedUser = await User.findById(userToDelete._id);
      expect(deletedUser).to.be.null;
    });

    it('should not allow users to delete themselves', async () => {
      await request(app)
        .delete(`/api/admin/users/${adminUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400);
    });
  });

  describe('GET /api/admin/dashboard', () => {
    it('should get dashboard metrics', async () => {
      const res = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).to.be.true;
      expect(res.body.data.metrics).to.exist;
      expect(res.body.data.metrics.totalUsers).to.be.a('number');
      expect(res.body.data.metrics.activeUsers).to.be.a('number');
      expect(res.body.data.metrics.usersByRole).to.be.an('object');
    });
  });

  describe('GET /api/admin/audit-logs', () => {
    it('should get audit logs', async () => {
      const res = await request(app)
        .get('/api/admin/audit-logs')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).to.be.true;
      expect(res.body.data.logs).to.be.an('array');
      expect(res.body.data.pagination).to.exist;
    });

    it('should filter audit logs by action', async () => {
      const res = await request(app)
        .get('/api/admin/audit-logs?action=user_role_change')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      res.body.data.logs.forEach(log => {
        expect(log.action).to.equal('user_role_change');
      });
    });

    it('should filter audit logs by user', async () => {
      const res = await request(app)
        .get(`/api/admin/audit-logs?userId=${adminUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      res.body.data.logs.forEach(log => {
        expect(log.userId.toString()).to.equal(adminUser._id.toString());
      });
    });
  });

  describe('PUT /api/admin/users/bulk', () => {
    let bulkUsers;

    before(async () => {
      bulkUsers = await User.insertMany([
        {
          email: 'bulk1@test.com',
          password: 'Bulk123!@#',
          firstName: 'Bulk',
          lastName: 'User1',
          role: 'viewer',
          tenantId: 'test-tenant'
        },
        {
          email: 'bulk2@test.com',
          password: 'Bulk123!@#',
          firstName: 'Bulk',
          lastName: 'User2',
          role: 'viewer',
          tenantId: 'test-tenant'
        }
      ]);
    });

    it('should bulk update users', async () => {
      const userIds = bulkUsers.map(u => u._id);
      const res = await request(app)
        .put('/api/admin/users/bulk')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          userIds,
          updates: { role: 'editor' }
        })
        .expect(200);

      expect(res.body.success).to.be.true;
      expect(res.body.data.modifiedCount).to.equal(2);

      // Verify updates
      const updatedUsers = await User.find({ _id: { $in: userIds } });
      updatedUsers.forEach(user => {
        expect(user.role).to.equal('editor');
      });
    });

    it('should validate userIds array', async () => {
      await request(app)
        .put('/api/admin/users/bulk')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          userIds: 'not-an-array',
          updates: { role: 'editor' }
        })
        .expect(400);
    });

    it('should validate updates object', async () => {
      await request(app)
        .put('/api/admin/users/bulk')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          userIds: bulkUsers.map(u => u._id),
          updates: 'not-an-object'
        })
        .expect(400);
    });
  });

  describe('GET /api/admin/users/:id/activity', () => {
    it('should get user activity', async () => {
      const res = await request(app)
        .get(`/api/admin/users/${adminUser._id}/activity`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).to.be.true;
      expect(res.body.data.activity).to.be.an('array');
    });
  });

  describe('GET /api/admin/stats', () => {
    it('should get system statistics', async () => {
      const res = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).to.be.true;
      expect(res.body.data.stats).to.exist;
      expect(res.body.data.stats.totalUsers).to.be.a('number');
    });
  });
});
