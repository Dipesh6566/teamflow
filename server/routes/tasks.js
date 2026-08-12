import express from 'express';
import {
  getTask,
  updateTask,
  reorderTask,
  deleteTask
} from '../controllers/taskController.js';
import { protect } from '../middleware/auth.js';
import { requireWorkspaceRole } from '../middleware/roles.js';
import { resolveTaskWorkspace } from '../middleware/resolveTaskWorkspace.js';

const router = express.Router();

// Protect all routes
router.use(protect);

// Resolve workspaceId from taskId for all routes below
router.use(resolveTaskWorkspace);

router
  .route('/:taskId')
  .get(requireWorkspaceRole('member'), getTask)
  .patch(requireWorkspaceRole('member'), updateTask)
  .delete(requireWorkspaceRole('member'), deleteTask);

router
  .route('/:taskId/reorder')
  .patch(requireWorkspaceRole('member'), reorderTask);

export default router;
