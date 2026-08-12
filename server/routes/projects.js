import express from 'express';
import {
  createProject,
  getWorkspaceProjects,
  deleteProject
} from '../controllers/projectController.js';
import { protect } from '../middleware/auth.js';
import { requireWorkspaceRole } from '../middleware/roles.js';
import { resolveProjectWorkspace } from '../middleware/resolveProjectWorkspace.js';
import { enforceLimits } from '../middleware/limits.js';

// Task Router mapping
import projectTasksRouter from './projectTasks.js';

// mergeParams: true allows us to access the :workspaceId from the parent router (workspaces.js)
const router = express.Router({ mergeParams: true });

// Protect all routes
router.use(protect);

// Re-route to task router for nested task routes (e.g., /api/projects/:projectId/tasks)
router.use('/:projectId/tasks', projectTasksRouter);

// Routes scoped under /api/workspaces/:workspaceId/projects
// Because this router is mounted inside workspaces.js under /:workspaceId/projects,
// req.params.workspaceId is available for the requireWorkspaceRole middleware.
router
  .route('/')
  .post(requireWorkspaceRole('member'), enforceLimits, createProject)
  .get(requireWorkspaceRole('member'), getWorkspaceProjects);

// Routes scoped directly under /api/projects/:projectId
// We map these directly in server.js, so they do NOT use requireWorkspaceRole middleware directly
router
  .route('/:projectId')
  .delete(resolveProjectWorkspace, requireWorkspaceRole('admin'), deleteProject);

export default router;
