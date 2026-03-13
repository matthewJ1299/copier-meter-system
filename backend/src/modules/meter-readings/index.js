import readingRoutes from '../../routes/reading.routes.js';

export default {
  id: 'meter-readings',
  name: 'Meter Readings',
  routePrefix: '/readings',
  routes: readingRoutes,
  permissions: ['meters'],
};
