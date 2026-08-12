import express from 'express';
import {
  createWorkspace,
  getWorkspaces,
  getWorkspaceById,
  inviteMember,
  removeMember,
  updateMemberRole,
  getWorkspaceAnalytics
} from '../controllers/workspaceController.js';
import { protect } from '../middleware/auth.js';
import { requireWorkspaceRole } from '../middleware/roles.js';

// Project Router mapping (we will mount projects router under workspaces)
import projectRouter from './projects.js';

const router = express.Router();

// All workspace routes are protected
router.use(protect);

// Re-route into other resource routers
// This allows paths like /api/workspaces/:workspaceId/projects
router.use('/:workspaceId/projects', projectRouter);

router
  .route('/')
  .post(createWorkspace)
  .get(getWorkspaces);

router
  .route('/:workspaceId')
  .get(requireWorkspaceRole('member'), getWorkspaceById);

router
  .route('/:workspaceId/invite')
  .post(requireWorkspaceRole('admin'), inviteMember);

router.delete('/:workspaceId/members/:userId', protect, requireWorkspaceRole('admin'), removeMember);
router.patch('/:workspaceId/members/:userId/role', protect, requireWorkspaceRole('admin'), updateMemberRole);
router.get('/:workspaceId/analytics', protect, requireWorkspaceRole('admin'), getWorkspaceAnalytics);

export default router;
