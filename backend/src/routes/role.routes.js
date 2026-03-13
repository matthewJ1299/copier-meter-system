import { Router } from 'express';
import { listRoles, getRole, createRole, updateRole, deleteRole } from '../controllers/role.controller.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createRoleSchema, updateRoleSchema } from '../schemas/role.schema.js';

const router = Router();

router.use(authenticate);

router.get('/', requirePermission('users', 'read'), listRoles);
router.get('/:id', requirePermission('users', 'read'), getRole);
router.post('/', requirePermission('users', 'write'), validate(createRoleSchema), createRole);
router.put('/:id', requirePermission('users', 'write'), validate(updateRoleSchema), updateRole);
router.delete('/:id', requirePermission('users', 'write'), deleteRole);

export default router;
