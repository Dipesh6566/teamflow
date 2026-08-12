import express from 'express';
import { createCheckoutSession } from '../controllers/billingController.js';
import { protect } from '../middleware/auth.js';
import { requireWorkspaceRole } from '../middleware/roles.js';

const router = express.Router({ mergeParams: true });

// Note: /api/webhooks/stripe is handled directly in server.js because it needs raw body parsing

// /api/workspaces/:workspaceId/billing
router.post('/checkout', protect, requireWorkspaceRole('admin'), createCheckoutSession);

export default router;
