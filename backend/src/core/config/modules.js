/**
 * Module Registry - Centralized configuration for all platform modules
 * To add a new module, add it to the modules array and register in src/modules/.
 */

export const modules = [
  {
    id: 'meter-readings',
    name: 'Meter Readings',
    description: 'Capture and manage copier meter readings',
    route: '/meter-readings',
    icon: '📊',
    enabled: true,
    permissions: 'all',
    apiRoutes: ['/api/machines', '/api/readings'],
    category: 'Operations',
  },
  {
    id: 'consumables',
    name: 'Consumables',
    description: 'Track consumable parts, validate yield, calculate charges in Rand',
    route: '/consumables',
    icon: '🖨️',
    enabled: true,
    permissions: 'all',
    apiRoutes: ['/api/consumables', '/api/machines'],
    category: 'Operations',
  },
];

export function getAccessibleModules(userRole) {
  return modules.filter(module => {
    if (!module.enabled) return false;
    if (userRole === 'meter_user') {
      return ['meter-readings', 'consumables'].includes(module.id);
    }
    if (userRole === 'admin') return true;
    if (module.permissions === 'all') return true;
    if (module.permissions === 'admin' && userRole === 'admin') return true;
    if (typeof module.permissions === 'function') {
      return module.permissions(userRole);
    }
    return false;
  });
}

export function getModuleById(moduleId) {
  return modules.find(m => m.id === moduleId && m.enabled) || null;
}

export function getModulesByCategory(userRole) {
  const accessibleModules = getAccessibleModules(userRole);
  const grouped = {};
  accessibleModules.forEach(module => {
    const category = module.category || 'Other';
    if (!grouped[category]) grouped[category] = [];
    grouped[category].push(module);
  });
  return grouped;
}
