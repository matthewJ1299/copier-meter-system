import { Router } from 'express';
import { getCustomers, getCustomer, createCustomer, updateCustomer, deleteCustomer, archiveCustomer } from '../controllers/customer.controller.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createCustomerSchema, updateCustomerSchema } from '../schemas/customer.schema.js';

const router = Router();

router.use(authenticate);

router.get('/', requirePermission('customers', 'read'), getCustomers);
router.get('/:id', requirePermission('customers', 'read'), getCustomer);
router.post('/', requirePermission('customers', 'write'), validate(createCustomerSchema), createCustomer);
router.put('/:id', requirePermission('customers', 'write'), validate(updateCustomerSchema), updateCustomer);
router.patch('/:id/archive', requirePermission('customers', 'write'), archiveCustomer);
router.delete('/:id', requirePermission('customers', 'write'), deleteCustomer);

export default router;
