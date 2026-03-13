import customerRoutes from '../../routes/customer.routes.js';

export default {
  id: 'customers',
  name: 'Customers',
  routePrefix: '/customers',
  routes: customerRoutes,
  permissions: ['customers'],
};
