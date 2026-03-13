import consumableRoutes from '../../routes/consumable.routes.js';

export default {
  id: 'consumables',
  name: 'Consumables',
  routePrefix: '/consumables',
  routes: consumableRoutes,
  permissions: ['consumables'],
};
