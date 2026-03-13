import roleRoutes from '../../routes/role.routes.js';

export default {
  id: 'roles',
  name: 'Roles',
  routePrefix: '/roles',
  routes: roleRoutes,
  permissions: ['users'],
};
