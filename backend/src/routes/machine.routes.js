import { Router } from 'express';
import {
  getMachines,
  getMachine,
  createMachine,
  updateMachine,
  deleteMachine,
  decommissionMachine,
  recommissionMachine,
} from '../controllers/machine.controller.js';
import { importMachines } from '../controllers/import.controller.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { validate, validateQuery } from '../middleware/validate.js';
import { createMachineSchema, updateMachineSchema, machineQuerySchema } from '../schemas/machine.schema.js';

const router = Router();

router.use(authenticate);

router.get('/', requirePermission('copiers', 'read'), validateQuery(machineQuerySchema), getMachines);
router.get('/:id', requirePermission('copiers', 'read'), getMachine);
router.post('/', requirePermission('copiers', 'write'), validate(createMachineSchema), createMachine);
router.put('/:id', requirePermission('copiers', 'write'), validate(updateMachineSchema), updateMachine);
router.post('/:id/decommission', requirePermission('copiers', 'write'), decommissionMachine);
router.post('/import', requirePermission('copiers', 'write'), importMachines);
router.post('/:id/recommission', requirePermission('copiers', 'write'), recommissionMachine);
router.delete('/:id', requirePermission('copiers', 'write'), deleteMachine);

export default router;
