import { Link } from 'react-router-dom';
import { Printer, LayoutDashboard, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const MODULES_BY_PERMISSION = [
  { permission: 'customers', id: 'copier-service', name: 'Copier Service', description: 'Customers, meter readings, machines and consumables', href: '/copier-service', icon: Printer },
  { permission: 'meters', id: 'meter-readings', name: 'Meter Readings', description: 'Capture and view meter readings', href: '/capture', icon: LayoutDashboard },
  { permission: 'copiers', id: 'machines', name: 'Machines', description: 'Manage machines', href: '/machines', icon: Printer },
  { permission: 'consumables', id: 'consumables', name: 'Consumables', description: 'Orders and summary', href: '/consumables/summary', icon: Printer },
  { permission: 'machine_config', id: 'admin-config', name: 'Machine Configuration', description: 'Makes and models', href: '/admin/machine-configuration', icon: Printer },
  { permission: 'consumables_config', id: 'admin-parts', name: 'Parts and Pricing', description: 'Model parts', href: '/admin/parts-pricing', icon: Printer },
  { permission: 'users', id: 'users', name: 'Users', description: 'Manage users and roles', href: '/users', icon: Printer },
  { permission: 'audit', id: 'audit', name: 'Transaction History', description: 'View audit log', href: '/transaction-history', icon: Printer },
];

const HomeDashboard = () => {
  const { user, canRead, refetchAuth } = useAuth();
  const modules = MODULES_BY_PERMISSION.filter((m) => canRead(m.permission));
  const hasNoAccess = modules.length === 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome, {user?.name || 'User'}!
        </h1>
        <p className="text-gray-500 mt-1">
          Systems – Unified platform for managing internal business processes
        </p>
        {!hasNoAccess && <p className="text-gray-500 mt-1">Select a module to get started</p>}
      </div>

      {hasNoAccess ? (
        <div className="liquid-glass rounded-xl p-6 border border-amber-200 bg-amber-50/50">
          <p className="text-gray-800 font-medium">No module access</p>
          <p className="text-sm text-gray-600 mt-1">
            Your role has no access to any module, or your permissions were updated. Refresh to load the latest permissions, or log out and back in.
          </p>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => refetchAuth()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh permissions
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Reload page
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {modules.map((module) => {
            const Icon = module.icon;
            return (
              <Link
                key={module.id}
                to={module.href}
                data-tour="module-card"
                className="liquid-glass rounded-xl p-6 hover:shadow-lg hover:border-red-200 transition-all group"
              >
                <div className="flex items-start gap-4">
                  <div className="p-4 rounded-xl bg-red-50 group-hover:scale-105 transition-transform">
                    <Icon className="h-8 w-8 text-red-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-lg font-semibold text-gray-900 group-hover:text-red-600 transition-colors">
                      {module.name}
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">{module.description}</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default HomeDashboard;
