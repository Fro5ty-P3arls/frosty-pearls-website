import { Router } from 'express';
import {
  fetchPublicSnapshot,
  fetchSnapshotStatus,
  triggerSnapshotPublish,
  retrySnapshotOutbox,
} from '../controllers/snapshot.controller.js';
import {
  requireAuth,
  requireActiveAdmin,
  requireAdmin,
} from '../middleware/auth.middleware.js';
import { publicApiLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.get('/public', publicApiLimiter, fetchPublicSnapshot);
router.get('/admin/status', requireAuth, requireActiveAdmin, requireAdmin, fetchSnapshotStatus);
router.post('/admin/publish', requireAuth, requireActiveAdmin, requireAdmin, triggerSnapshotPublish);
router.post('/admin/retry', requireAuth, requireActiveAdmin, requireAdmin, retrySnapshotOutbox);

export default router;
