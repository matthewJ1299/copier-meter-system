import { describe, it, expect } from 'vitest';
import { resolvePermissions, canRead, canWrite, hasAdminAccess } from './permissions.js';

describe('resolvePermissions', () => {
  it('returns empty object when user is null', () => {
    expect(resolvePermissions(null)).toEqual({});
  });

  it('returns permissions from appRole when present', () => {
    const user = {
      appRole: {
        permissions: {
          meters: { read: true, write: true },
          users: { read: false, write: false },
        },
      },
    };
    expect(resolvePermissions(user)).toEqual(user.appRole.permissions);
  });

  it('returns empty when appRole has no permissions', () => {
    expect(resolvePermissions({ appRole: {} })).toEqual({});
    expect(resolvePermissions({ appRole: { permissions: null } })).toEqual({});
  });
});

describe('canRead / canWrite', () => {
  const perms = {
    meters: { read: true, write: true },
    users: { read: true, write: false },
  };

  it('canRead returns true when read is true', () => {
    expect(canRead(perms, 'meters')).toBe(true);
    expect(canRead(perms, 'users')).toBe(true);
  });

  it('canRead returns false for missing or false', () => {
    expect(canRead(perms, 'audit')).toBe(false);
    expect(canRead(null, 'meters')).toBe(false);
  });

  it('canWrite returns true only when write is true', () => {
    expect(canWrite(perms, 'meters')).toBe(true);
    expect(canWrite(perms, 'users')).toBe(false);
  });
});

describe('hasAdminAccess', () => {
  it('returns true when appRole name is admin', () => {
    expect(hasAdminAccess({ appRole: { name: 'admin' } })).toBe(true);
  });

  it('returns false otherwise', () => {
    expect(hasAdminAccess({ appRole: { name: 'meter_user' } })).toBe(false);
    expect(hasAdminAccess({})).toBe(false);
    expect(hasAdminAccess(null)).toBe(false);
  });
});
