import { Router } from 'express';
import { getUsers, createUser, updateUser, deleteUser } from '../controllers/auth.controller.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createUserSchema, updateUserSchema } from '../schemas/auth.schema.js';

const router = Router();

router.use(authenticate);

router.get('/', requirePermission('users', 'read'), getUsers);
router.post('/', requirePermission('users', 'write'), validate(createUserSchema), createUser);
router.put('/:id', requirePermission('users', 'write'), validate(updateUserSchema), updateUser);
router.delete('/:id', requirePermission('users', 'write'), deleteUser);

export default router;
