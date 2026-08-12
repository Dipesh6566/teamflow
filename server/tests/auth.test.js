import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import authRoutes from '../routes/auth.js';
import User from '../models/User.js';

// Setup isolated express app for auth tests
const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/auth', authRoutes);

// Error handler to prevent unhandled rejection noise in tests
app.use((err, req, res, next) => res.status(500).json({ success: false, message: err.message }));

process.env.JWT_SECRET = 'testsecret123';

describe('Auth API', () => {
  it('should register a new user and set a cookie', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@test.com', password: 'password123' });

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBeTruthy();
    expect(res.body.user).toHaveProperty('email', 'test@test.com');
    // Check if set-cookie header exists and contains token
    expect(res.headers['set-cookie']).toBeDefined();
    expect(res.headers['set-cookie'][0]).toMatch(/token=/);
  });

  it('should login an existing user', async () => {
    // Create user first
    const user = new User({ name: 'Test', email: 'test2@test.com', password: 'password123' });
    await user.save(); // pre-save hook will hash it

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test2@test.com', password: 'password123' });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBeTruthy();
    expect(res.headers['set-cookie'][0]).toMatch(/token=/);
  });

  it('should protect the /me route', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.statusCode).toEqual(401);
    expect(res.body.message).toMatch(/Not authorized/);
  });
});
