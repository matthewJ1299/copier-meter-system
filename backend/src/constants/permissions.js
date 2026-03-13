/**
 * Permission keys by function. Used for route checks and role matrix.
 * Write implies read (enforced when saving roles and when checking).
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

/** Default permissions shape for a function (read/write). */
export const defaultPermissionShape = () =>
  Object.fromEntries(
    PERMISSION_FUNCTIONS.map((f) => [
      f,
      f === 'audit' ? { read: true } : { read: false, write: false },
    ])
  );

/**
 * Legacy enum -> permissions (for users with roleId null).
 * Matches previous app behaviour: admin full, capturer meters only, etc.
 */
export const LEGACY_ROLE_PERMISSIONS = {
  admin: {
    meters: { read: true, write: true },
    copiers: { read: true, write: true },
    customers: { read: true, write: true },
    consumables: { read: true, write: true },
    consumables_config: { read: true, write: true },
    machine_config: { read: true, write: true },
    users: { read: true, write: true },
    audit: { read: true },
  },
  management: {
    meters: { read: true, write: true },
    copiers: { read: true, write: true },
    customers: { read: true, write: true },
    consumables: { read: true, write: true },
    consumables_config: { read: true, write: true },
    machine_config: { read: true, write: true },
    users: { read: false, write: false },
    audit: { read: false },
  },
  meter_user: {
    meters: { read: true, write: true },
    copiers: { read: true, write: true },
    customers: { read: true, write: true },
    consumables: { read: true, write: true },
    consumables_config: { read: false, write: false },
    machine_config: { read: true, write: false },
    users: { read: false, write: false },
    audit: { read: false },
  },
  capturer: {
    meters: { read: true, write: true },
    copiers: { read: true, write: false },
    customers: { read: false, write: false },
    consumables: { read: false, write: false },
    consumables_config: { read: false, write: false },
    machine_config: { read: true, write: false },
    users: { read: false, write: false },
    audit: { read: false },
  },
  user: {
    meters: { read: false, write: false },
    copiers: { read: false, write: false },
    customers: { read: true, write: false },
    consumables: { read: false, write: false },
    consumables_config: { read: false, write: false },
    machine_config: { read: true, write: false },
    users: { read: false, write: false },
    audit: { read: false },
  },
  sales_agent: {
    meters: { read: false, write: false },
    copiers: { read: false, write: false },
    customers: { read: true, write: false },
    consumables: { read: false, write: false },
    consumables_config: { read: false, write: false },
    machine_config: { read: true, write: false },
    users: { read: false, write: false },
    audit: { read: false },
  },
};

/** Seed role definitions: name (matches legacy enum) and permissions. */
export const SEED_ROLES = Object.entries(LEGACY_ROLE_PERMISSIONS).map(([name, permissions]) => ({
  name,
  permissions,
}));
