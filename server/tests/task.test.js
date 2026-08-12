import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import cookieParser from 'cookie-parser';
import taskRoutes from '../routes/tasks.js';
import User from '../models/User.js';
import Workspace from '../models/Workspace.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';

const app = express();
app.use(express.json());
app.use(cookieParser());
// Add a mock io object to req for the socket events
app.use((req, res, next) => {
  req.io = { to: () => ({ emit: jest.fn() }) };
  next();
});

// Since taskRoutes is a nested router, we mount it pretending projectId is available
app.use('/api/projects/:projectId/tasks', taskRoutes);

// Error handler
app.use((err, req, res, next) => res.status(500).json({ success: false, message: err.message }));

process.env.JWT_SECRET = 'testsecret123';

describe('Task API', () => {
  let user, token, workspace, project;

  beforeEach(async () => {
    // Seed DB
    user = await User.create({ name: 'Admin', email: 'admin@test.com', password: 'password123' });
    token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
    
    workspace = await Workspace.create({ 
      name: 'Test WS', 
      owner: user._id, 
      members: [{ user: user._id, role: 'admin' }],
      plan: 'pro' 
    });

    project = await Project.create({ 
      name: 'Test Proj', 
      workspace: workspace._id, 
      createdBy: user._id 
    });
  });

  it('should create a task', async () => {
    const res = await request(app)
      .post(`/api/projects/${project._id}/tasks`)
      .set('Cookie', [`token=${token}`])
      .send({ title: 'New Task', status: 'todo' });

    expect(res.statusCode).toEqual(201);
    expect(res.body.data.title).toEqual('New Task');
    expect(res.body.data.position).toBeGreaterThan(0);
  });

  it('should get tasks for a project', async () => {
    await Task.create({ title: 'Task 1', project: project._id, position: 1024 });

    const res = await request(app)
      .get(`/api/projects/${project._id}/tasks`)
      .set('Cookie', [`token=${token}`]);

    expect(res.statusCode).toEqual(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toEqual('Task 1');
  });
});
