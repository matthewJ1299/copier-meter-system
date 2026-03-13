import userRoutes from '../../routes/user.routes.js';

export default {
  id: 'users',
  name: 'Users',
  routePrefix: '/users',
  routes: userRoutes,
  permissions: ['users'],
};
