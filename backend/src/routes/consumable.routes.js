import { Router } from 'express';
import {
  getModelParts,
  recordPartOrder,
  deletePartOrder,
  getMachineHistory,
  getSummary,
  getModelPartsAll,
  getModelPartById,
  createModelPart,
  updateModelPart,
  deleteModelPart,
  getTonerAlerts,
  importPartOrders,
} from '../controllers/consumable.controller.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { validate, validateQuery } from '../middleware/validate.js';
import {
  recordPartOrderSchema,
  createModelPartSchema,
  updateModelPartSchema,
  consumableSummaryQuerySchema,
  importPartOrdersSchema,
} from '../schemas/consumable.schema.js';

const router = Router();

router.use(authenticate);

router.get('/model-parts/all', requirePermission('consumables_config', 'read'), getModelPartsAll);
router.get('/model-parts/:id', requirePermission('consumables_config', 'read'), getModelPartById);
router.post('/model-parts', requirePermission('consumables_config', 'write'), validate(createModelPartSchema), createModelPart);
router.put('/model-parts/:id', requirePermission('consumables_config', 'write'), validate(updateModelPartSchema), updateModelPart);
router.delete('/model-parts/:id', requirePermission('consumables_config', 'write'), deleteModelPart);

router.get('/model-parts', requirePermission('consumables', 'read'), getModelParts);

router.post('/orders', requirePermission('consumables', 'write'), validate(recordPartOrderSchema), recordPartOrder);
router.post('/orders/import', requirePermission('consumables_config', 'write'), validate(importPartOrdersSchema), importPartOrders);
router.delete('/orders/:id', requirePermission('consumables_config', 'write'), deletePartOrder);

router.get('/machines/:machineId/history', requirePermission('consumables', 'read'), getMachineHistory);
router.get('/summary', requirePermission('consumables', 'read'), validateQuery(consumableSummaryQuerySchema), getSummary);
router.get('/toner-alerts', requirePermission('consumables', 'read'), getTonerAlerts);

export default router;
