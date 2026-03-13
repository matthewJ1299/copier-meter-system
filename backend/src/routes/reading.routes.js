import { Router } from 'express';
import {
  getReadings,
  submitReadings,
  exportReadings,
  getReadingHistory,
  getReadingsSplitByBranch,
  exportReadingsSplitByBranch,
  deleteReading,
  unlockMonth,
} from '../controllers/reading.controller.js';
import { importReadings } from '../controllers/import.controller.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { validate, validateQuery } from '../middleware/validate.js';
import { submitReadingsSchema, readingsQuerySchema, exportQuerySchema, importReadingsSchema } from '../schemas/reading.schema.js';

const router = Router();

router.use(authenticate);

router.get('/', requirePermission('meters', 'read'), validateQuery(readingsQuerySchema), getReadings);
router.post('/', requirePermission('meters', 'write'), validate(submitReadingsSchema), submitReadings);
router.post('/import', requirePermission('meters', 'write'), validate(importReadingsSchema), importReadings);
router.get('/export', requirePermission('meters', 'read'), validateQuery(exportQuerySchema), exportReadings);
router.get('/split-by-branch', requirePermission('meters', 'read'), validateQuery(readingsQuerySchema), getReadingsSplitByBranch);
router.get('/export/split-by-branch', requirePermission('meters', 'read'), validateQuery(exportQuerySchema), exportReadingsSplitByBranch);
router.get('/history/:machineId', requirePermission('meters', 'read'), getReadingHistory);
router.delete('/machine/:machineId', requirePermission('meters', 'write'), deleteReading);
router.post('/unlock', requirePermission('meters', 'write'), unlockMonth);

export default router;
