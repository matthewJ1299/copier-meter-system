import makeModelRoutes from '../../routes/makeModel.routes.js';

export default {
  id: 'make-model',
  name: 'Makes & Models',
  routePrefix: '',
  routes: makeModelRoutes,
  permissions: ['machine_config'],
};
