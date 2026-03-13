import machineRoutes from '../../routes/machine.routes.js';

export default {
  id: 'machines',
  name: 'Machines',
  routePrefix: '/machines',
  routes: machineRoutes,
  permissions: ['copiers'],
};
