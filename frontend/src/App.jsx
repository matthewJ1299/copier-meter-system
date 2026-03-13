import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './core/context/AuthContext';
import ProtectedRoute from './core/components/ProtectedRoute';
import CapturerRestrict from './core/components/CapturerRestrict';
import Layout from './core/components/Layout';
import Login from './modules/auth/pages/Login';
import HomeDashboard from './modules/dashboard/pages/HomeDashboard';
import Dashboard from './modules/meter-readings/pages/Dashboard';
import Capture from './modules/meter-readings/pages/Capture';
import History from './modules/meter-readings/pages/History';
import Machines from './modules/machines/pages/Machines';
import Users from './modules/users/pages/Users';
import ImportReadings from './modules/meter-readings/pages/ImportReadings';
import TransactionHistory from './modules/audit/pages/TransactionHistory';
import ConsumablesSummary from './modules/consumables/pages/ConsumablesSummary';
import ConsumableMachineDetail from './modules/consumables/pages/ConsumableMachineDetail';
import MachineReadingsHistory from './pages/MachineReadingsHistory';
import MachineConfiguration from './modules/machines/pages/MachineConfiguration';
import PartsPricing from './modules/consumables/pages/PartsPricing';
import Customers from './modules/customers/pages/Customers';
import CustomerDetail from './modules/customers/pages/CustomerDetail';
import CopierServiceDashboard from './modules/customers/pages/CopierServiceDashboard';
import Roles from './modules/users/pages/Roles';
import Notifications from './pages/Notifications';
import SecuritySettings from './pages/SecuritySettings';

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      
      {/* Main Dashboard - Shows available modules */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout>
              <HomeDashboard />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/meter-readings"
        element={
          <ProtectedRoute requiredPermission="meters">
            <Layout>
              <Dashboard />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/capture"
        element={
          <ProtectedRoute requiredPermission="meters">
            <Layout>
              <Capture />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/history"
        element={
          <ProtectedRoute requiredPermission="meters">
            <Layout>
              <History />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/machines"
        element={
          <ProtectedRoute requiredPermission="copiers">
            <Layout>
              <Machines />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/copier-service"
        element={
          <ProtectedRoute requiredPermission="customers">
            <Layout>
              <CopierServiceDashboard />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/consumables"
        element={<Navigate to="/consumables/summary" replace />}
      />
      <Route
        path="/consumables/orders"
        element={<Navigate to="/customers" replace />}
      />
      <Route
        path="/consumables/summary"
        element={
          <ProtectedRoute requiredPermission="consumables">
            <Layout>
              <ConsumablesSummary />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/consumables/machines/:machineId"
        element={
          <ProtectedRoute requiredPermission="consumables">
            <Layout>
              <ConsumableMachineDetail />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/consumables/machines/:machineId/readings"
        element={
          <ProtectedRoute>
            <CapturerRestrict>
              <Layout>
                <MachineReadingsHistory />
              </Layout>
            </CapturerRestrict>
          </ProtectedRoute>
        }
      />
      <Route
        path="/consumables/model-parts"
        element={<Navigate to="/admin/machine-configuration" replace />}
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute requiredPermission="machine_config">
            <Layout>
              <MachineConfiguration />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/parts-pricing"
        element={
          <ProtectedRoute requiredPermission="consumables_config">
            <Layout>
              <PartsPricing />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/machine-configuration"
        element={
          <ProtectedRoute requiredPermission="machine_config">
            <Layout>
              <MachineConfiguration />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/import-readings"
        element={
          <ProtectedRoute requiredPermission="meters.write">
            <Layout>
              <ImportReadings />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/customers"
        element={
          <ProtectedRoute requiredPermission="customers">
            <Layout>
              <Customers />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/customers/:customerId"
        element={
          <ProtectedRoute requiredPermission="customers">
            <Layout>
              <CustomerDetail />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/users"
        element={
          <ProtectedRoute requiredPermission="users">
            <Layout>
              <Users />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/roles"
        element={
          <ProtectedRoute requiredPermission="users">
            <Layout>
              <Roles />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/transaction-history"
        element={
          <ProtectedRoute requiredPermission="audit">
            <Layout>
              <TransactionHistory />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/notifications"
        element={
          <ProtectedRoute adminOnly>
            <Layout>
              <Notifications />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/security"
        element={
          <ProtectedRoute>
            <Layout>
              <SecuritySettings />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
