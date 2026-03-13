import { Router } from 'express';
import { getAuditHistory } from '../controllers/audit.controller.js';
import { authenticate, requirePermission } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/', requirePermission('audit', 'read'), getAuditHistory);

export default router;
