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

router
  .route('/:taskId')
  .get(resolveTaskWorkspace, requireWorkspaceRole('member'), getTask)
  .patch(resolveTaskWorkspace, requireWorkspaceRole('member'), updateTask)
  .delete(resolveTaskWorkspace, requireWorkspaceRole('member'), deleteTask);

router
  .route('/:taskId/reorder')
  .patch(resolveTaskWorkspace, requireWorkspaceRole('member'), reorderTask);

export default router;
