import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { rolesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, X, Check } from 'lucide-react';
import { PERMISSION_FUNCTIONS } from '../constants/permissions';

const FUNCTION_LABELS = {
  meters: 'Meters',
  copiers: 'Copiers',
  customers: 'Customers',
  consumables: 'Consumables',
  consumables_config: 'Consumables config',
  machine_config: 'Machine config',
  users: 'Users',
  audit: 'Audit',
};

const defaultPermissions = () =>
  Object.fromEntries(
    PERMISSION_FUNCTIONS.map((f) => [
      f,
      f === 'audit' ? { read: true } : { read: false, write: false },
    ])
  );

const Roles = () => {
  const queryClient = useQueryClient();
  const { canWrite } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [editingRole, setEditingRole] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: () => rolesApi.getAll(),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => rolesApi.delete(id),
    onSuccess: () => {
      toast.success('Role deleted');
      queryClient.invalidateQueries(['roles']);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Failed to delete role');
    },
  });

  const roles = data?.roles || [];
  const canEdit = canWrite('users');

  const handleEdit = (role) => {
    setEditingRole(role);
    setShowModal(true);
  };

  const handleDelete = (role) => {
    if (role._count?.users > 0) {
      toast.error('Reassign or remove users from this role first');
      return;
    }
    if (window.confirm(`Delete role "${role.name}"?`)) {
      deleteMutation.mutate(role.id);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingRole(null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Roles</h1>
          <p className="text-gray-500">Configure roles and permissions by function (read/write)</p>
        </div>
        {canEdit && (
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Role
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {roles.map((role) => (
          <div
            key={role.id}
            className="bg-white rounded-lg shadow-sm p-4 border border-gray-200"
          >
            <div className="flex items-start justify-between">
              <h3 className="font-semibold text-gray-900">{role.name}</h3>
              {canEdit && (
                <div className="flex gap-1">
                  <button
                    onClick={() => handleEdit(role)}
                    className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                    title="Edit"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(role)}
                    disabled={role._count?.users > 0}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
            <div className="mt-3 pt-3 border-t text-xs text-gray-600 space-y-1">
              {PERMISSION_FUNCTIONS.map((f) => {
                const p = role.permissions?.[f];
                if (!p) return null;
                const hasWrite = p.write;
                const hasRead = p.read;
                if (!hasRead && !hasWrite) return null;
                return (
                  <div key={f}>
                    {FUNCTION_LABELS[f]}: {hasWrite ? 'R/W' : 'R'}
                  </div>
                );
              })}
            </div>
            {role._count?.users !== undefined && (
              <p className="mt-2 text-xs text-gray-400">{role._count.users} user(s)</p>
            )}
          </div>
        ))}
      </div>

      {showModal && (
        <RoleModal role={editingRole} onClose={handleCloseModal} onSuccess={() => queryClient.invalidateQueries(['roles'])} />
      )}
    </div>
  );
};

const RoleModal = ({ role, onClose, onSuccess }) => {
  const isEditing = !!role;
  const [name, setName] = useState(role?.name ?? '');
  const [permissions, setPermissions] = useState(() => {
    const base = role?.permissions ? { ...defaultPermissions(), ...role.permissions } : defaultPermissions();
    return base;
  });

  const mutation = useMutation({
    mutationFn: (data) => (isEditing ? rolesApi.update(role.id, data) : rolesApi.create(data)),
    onSuccess: () => {
      toast.success(isEditing ? 'Role updated' : 'Role created');
      onSuccess?.();
      onClose();
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Operation failed');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Role name is required');
      return;
    }
    mutation.mutate({ name: name.trim(), permissions });
  };

  const setPerm = (fn, level, value) => {
    setPermissions((prev) => {
      const next = { ...prev };
      const current = next[fn] || (fn === 'audit' ? { read: false } : { read: false, write: false });
      if (fn === 'audit') {
        next[fn] = { read: !!value };
        return next;
      }
      if (level === 'write') {
        next[fn] = { read: value ? true : current.read, write: !!value };
        return next;
      }
      next[fn] = { ...current, read: !!value };
      if (current.write && !value) next[fn].write = false;
      return next;
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full my-8">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">{isEditing ? 'Edit Role' : 'Add Role'}</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="e.g. Branch Manager"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Permissions (check Write to grant Read as well)</label>
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="text-left py-2 px-3 font-medium">Function</th>
                    <th className="text-center py-2 px-3 font-medium">Read</th>
                    <th className="text-center py-2 px-3 font-medium">Write</th>
                  </tr>
                </thead>
                <tbody>
                  {PERMISSION_FUNCTIONS.map((f) => {
                    const p = permissions[f] || (f === 'audit' ? { read: false } : { read: false, write: false });
                    const hasWrite = p.write;
                    const hasRead = p.read;
                    return (
                      <tr key={f} className="border-t border-gray-100">
                        <td className="py-2 px-3">{FUNCTION_LABELS[f]}</td>
                        <td className="py-2 px-3 text-center">
                          {f === 'audit' ? (
                            <input
                              type="checkbox"
                              checked={hasRead}
                              onChange={(e) => setPerm(f, 'read', e.target.checked)}
                              className="rounded border-gray-300"
                            />
                          ) : (
                            <input
                              type="checkbox"
                              checked={hasRead}
                              onChange={(e) => setPerm(f, 'read', e.target.checked)}
                              disabled={hasWrite}
                              className="rounded border-gray-300"
                            />
                          )}
                        </td>
                        <td className="py-2 px-3 text-center">
                          {f !== 'audit' && (
                            <input
                              type="checkbox"
                              checked={hasWrite}
                              onChange={(e) => setPerm(f, 'write', e.target.checked)}
                              className="rounded border-gray-300"
                            />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-xs text-gray-500 pt-2">
            Users with this role may need to refresh the page or switch tabs to see permission changes.
          </p>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
            >
              <Check className="h-4 w-4 mr-2" />
              {mutation.isPending ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Roles;
