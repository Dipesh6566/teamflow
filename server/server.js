import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import morgan from 'morgan';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import http from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

import connectDB from './config/db.js';
import errorHandler from './middleware/errorHandler.js';
import User from './models/User.js';

import authRoutes from './routes/auth.js';
import workspaceRoutes from './routes/workspaces.js';
import projectRoutes from './routes/projects.js';
import taskRoutes from './routes/tasks.js';
import billingRoutes from './routes/billing.js';
import { stripeWebhook } from './controllers/billingController.js';

// Load environment variables
dotenv.config();

// Connect to database
connectDB();

// Startup Checks
if (!process.env.STRIPE_WEBHOOK_SECRET && process.env.NODE_ENV !== 'test') {
  throw new Error('FATAL: STRIPE_WEBHOOK_SECRET is not defined in environment variables. Webhooks will fail.');
}

const app = express();
const server = http.createServer(app);

// Configure Socket.io
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:5173',
    credentials: true,
  },
});

// Socket Authentication Middleware
io.use(async (socket, next) => {
  try {
    // Parse cookies from the handshake headers
    const cookieString = socket.handshake.headers.cookie;
    if (!cookieString) return next(new Error('Authentication error'));

    // Extract token
    const tokenCookie = cookieString.split('; ').find(row => row.startsWith('token='));
    if (!tokenCookie) return next(new Error('Authentication error'));

    const token = tokenCookie.split('=')[1];
    
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('name email avatar');
    
    if (!user) return next(new Error('User not found'));

    // Attach user to socket
    socket.user = user;
    next();
  } catch (err) {
    next(new Error('Authentication error'));
  }
});

// Socket Connection & Rooms
io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.user.name} (${socket.id})`);

  // Periodic JWT Re-validation
  const authCheckInterval = setInterval(() => {
    try {
      const cookieString = socket.handshake.headers.cookie;
      if (!cookieString) throw new Error('No cookie');

      const tokenCookie = cookieString.split('; ').find(row => row.startsWith('token='));
      if (!tokenCookie) throw new Error('No token');

      const token = tokenCookie.split('=')[1];
      jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      console.log(`Socket ${socket.id} auth expired. Disconnecting.`);
      socket.emit('auth:expired');
      socket.disconnect(true);
      clearInterval(authCheckInterval);
    }
  }, 5 * 60 * 1000); // 5 minutes

  socket.on('joinProject', (projectId) => {
    const room = `project:${projectId}`;
    socket.join(room);
    console.log(`${socket.user.name} joined room: ${room}`);

    // Emit presence event to others in the room
    socket.to(room).emit('user:joined', {
      user: socket.user,
      socketId: socket.id
    });
  });

  socket.on('leaveProject', (projectId) => {
    const room = `project:${projectId}`;
    socket.leave(room);
    console.log(`${socket.user.name} left room: ${room}`);

    socket.to(room).emit('user:left', {
      userId: socket.user._id,
      socketId: socket.id
    });
  });

  socket.on('disconnect', () => {
    // Rooms are automatically left on disconnect, but we can't easily broadcast "user left" to specific rooms 
    // without tracking their rooms manually. For simplicity in this implementation, we rely on leaveProject.
    console.log(`Socket disconnected: ${socket.user.name}`);
    clearInterval(authCheckInterval);
  });
});

// Make io accessible in controllers
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Middleware
app.use(helmet()); // Security headers

// Secure CORS for production
const corsOptions = {
  origin: process.env.NODE_ENV === 'production' 
    ? process.env.CLIENT_URL // Ensure this is set to the Vercel URL in production
    : 'http://localhost:5173',
  credentials: true,
};
app.use(cors(corsOptions));

// ==========================================
// IMPORTANT: Stripe Webhook
// We must parse the raw body BEFORE express.json() takes over and turns it into an object.
// Stripe mathematically hashes this raw string to verify the signature.
// ==========================================
app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), stripeWebhook);

app.use(express.json()); // Parse JSON bodies
app.use(cookieParser()); // Parse cookies
app.use(morgan('dev')); // Request logging

// Basic Health Check Route
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/workspaces', workspaceRoutes);
// Mount billing on specific workspace
app.use('/api/workspaces/:workspaceId/billing', billingRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);

// Example route that throws an error to test the error handler
app.get('/api/test-error', (req, res, next) => {
  const error = new Error('This is a test error!');
  res.status(400);
  next(error);
});

// Centralized error handling middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Use server.listen instead of app.listen to start both Express and Socket.io
server.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
