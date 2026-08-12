import express from 'express';
import {
  createTask,
  listTasksForProject,
} from '../controllers/taskController.js';
import { protect } from '../middleware/auth.js';
import { requireWorkspaceRole } from '../middleware/roles.js';
import { resolveProjectWorkspace } from '../middleware/resolveProjectWorkspace.js';
import { enforceLimits } from '../middleware/limits.js';

// mergeParams allows receiving projectId from projects router
const router = express.Router({ mergeParams: true });

// Protect all routes
router.use(protect);

// Resolve workspaceId from projectId for all routes below
router.use(resolveProjectWorkspace);

router
  .route('/')
  .post(requireWorkspaceRole('member'), enforceLimits, createTask)
  .get(requireWorkspaceRole('member'), listTasksForProject);

export default router;
