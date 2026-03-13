/**
 * Permission function keys (must match backend).
 */
export const PERMISSION_FUNCTIONS = [
  'meters',
  'copiers',
  'customers',
  'consumables',
  'consumables_config',
  'machine_config',
  'users',
  'audit',
];

export function canRead(permissions, functionKey) {
  if (!permissions || !functionKey) return false;
  const fn = permissions[functionKey];
  if (!fn) return false;
  return fn.read === true;
}

export function canWrite(permissions, functionKey) {
  if (!permissions || !functionKey) return false;
  const fn = permissions[functionKey];
  if (!fn) return false;
  return fn.write === true;
}
