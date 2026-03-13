import auditRoutes from '../../routes/audit.routes.js';

export default {
  id: 'audit',
  name: 'Audit',
  routePrefix: '/audit',
  routes: auditRoutes,
  permissions: ['audit'],
};
