/**
 * Express application configuration
 * This file can be used for testing purposes
 */

import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes.js';
import videoRoutes from './routes/video.routes.js';
import streamingRoutes from './routes/streaming.routes.js';
import adminRoutes from './routes/admin.routes.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/stream', streamingRoutes);
app.use('/api/admin', adminRoutes);

// Error handling
app.use(errorHandler);

export default app;
