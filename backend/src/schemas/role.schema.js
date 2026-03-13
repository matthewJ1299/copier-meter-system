import { z } from 'zod';
import { PERMISSION_FUNCTIONS } from '../constants/permissions.js';

const functionPermissionSchema = z.object({
  read: z.boolean(),
  write: z.boolean().optional(),
}).transform((obj) => {
  if (obj.write) return { read: true, write: true };
  return { read: !!obj.read, write: false };
});

const permissionsSchema = z.object(
  Object.fromEntries(
    PERMISSION_FUNCTIONS.map((f) => [
      f,
      f === 'audit'
        ? z.object({ read: z.boolean() }).transform((o) => ({ read: !!o.read }))
        : functionPermissionSchema,
    ])
  )
);

export const createRoleSchema = z.object({
  name: z.string().min(1, 'Role name is required').max(100),
  permissions: permissionsSchema,
});

export const updateRoleSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  permissions: permissionsSchema.optional(),
});
