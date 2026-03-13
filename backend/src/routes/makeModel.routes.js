import { Router } from 'express';
import {
  getMakes,
  getModels,
  createMake,
  updateMake,
  deleteMake,
  createModel,
  updateModel,
  deleteModel,
} from '../controllers/makeModel.controller.js';
import { importMakeModelParts } from '../controllers/import.controller.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createMakeSchema, updateMakeSchema, createModelSchema, updateModelSchema } from '../schemas/makeModel.schema.js';

const router = Router();

router.use(authenticate);

router.get('/makes', requirePermission('machine_config', 'read'), getMakes);
router.get('/models', requirePermission('machine_config', 'read'), getModels);

router.post('/makes', requirePermission('machine_config', 'write'), validate(createMakeSchema), createMake);
router.post('/makes/import', requirePermission('machine_config', 'write'), importMakeModelParts);
router.put('/makes/:id', requirePermission('machine_config', 'write'), validate(updateMakeSchema), updateMake);
router.delete('/makes/:id', requirePermission('machine_config', 'write'), deleteMake);

router.post('/models', requirePermission('machine_config', 'write'), validate(createModelSchema), createModel);
router.put('/models/:id', requirePermission('machine_config', 'write'), validate(updateModelSchema), updateModel);
router.delete('/models/:id', requirePermission('machine_config', 'write'), deleteModel);

export default router;
