import express from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB, localDbPath } from './config/db.js';
import { uploadsPath } from './config/multer.js';
import authRoutes from './routes/auth.js';
import profileRoutes from './routes/profile.js';
import documentRoutes from './routes/documents.js';
import adminRoutes from './routes/admin.js';

dotenv.config({ quiet: true });

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from uploads directory
app.use('/uploads', express.static(uploadsPath));

// Health check endpoint
app.get('/api/health', (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.json({
    status: 'OK',
    api: 'running',
    database: dbConnected ? 'mongodb' : 'local-json',
    localDbPath: dbConnected ? undefined : localDbPath
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/admin', adminRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

function startServer(port) {
  const server = app.listen(port, () => {
    console.log(`Backend server running on http://localhost:${port}`);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE' && !process.env.PORT) {
      const nextPort = port + 1;
      console.log(`Port ${port} is busy, trying http://localhost:${nextPort}`);
      startServer(nextPort);
      return;
    }

    console.error('Unable to start backend server:', error.message);
    process.exit(1);
  });
}

startServer(PORT);

connectDB();

export default app;
