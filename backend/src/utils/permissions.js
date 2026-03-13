/**
 * Permission resolution and checks.
 * Uses roleId + AppRole.permissions only (legacy Role enum removed).
 */

/** Admin role name can switch branches and bypass branch restrictions. */
export function hasAdminAccess(user) {
  if (!user) return false;
  const roleName = user.appRole?.name;
  return roleName === 'admin';
}

/**
 * Resolve permissions for a user.
 * @param {Object} user - User with roleId and appRole
 * @returns {Object} permissions map e.g. { meters: { read: true, write: true }, ... }
 */
export function resolvePermissions(user) {
  if (!user || !user.appRole || !user.appRole.permissions) return {};
  const perms = user.appRole.permissions;
  if (typeof perms === 'object' && perms !== null) return perms;
  return {};
}

/**
 * Check if resolved permissions grant read for a function.
 * @param {Object} permissions - From resolvePermissions()
 * @param {string} functionKey - e.g. 'meters', 'customers'
 */
export function canRead(permissions, functionKey) {
  if (!permissions || !functionKey) return false;
  const fn = permissions[functionKey];
  if (!fn) return false;
  return fn.read === true;
}

/**
 * Check if resolved permissions grant write for a function (write implies read).
 * @param {Object} permissions - From resolvePermissions()
 * @param {string} functionKey - e.g. 'meters', 'customers'
 */
export function canWrite(permissions, functionKey) {
  if (!permissions || !functionKey) return false;
  const fn = permissions[functionKey];
  if (!fn) return false;
  return fn.write === true;
}

/**
 * Check if user has read access for function (convenience).
 */
export function userCanRead(user, functionKey) {
  return canRead(resolvePermissions(user), functionKey);
}

/**
 * Check if user has write access for function (convenience).
 */
export function userCanWrite(user, functionKey) {
  return canWrite(resolvePermissions(user), functionKey);
}
