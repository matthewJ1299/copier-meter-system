import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const createUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().min(1, 'Name is required'),
  roleId: z.string().uuid(),
  branch: z.union([
    z.enum(['JHB', 'CT']),
    z.literal(''),
    z.null(),
  ]).optional().transform(val => val === '' ? null : val),
});

export const updateUserSchema = z.object({
  email: z.string().email('Invalid email address').optional(),
  password: z.string().min(6, 'Password must be at least 6 characters').optional(),
  name: z.string().min(1, 'Name is required').optional(),
  roleId: z.string().uuid().optional().nullable(),
  branch: z.union([
    z.enum(['JHB', 'CT']),
    z.literal(''),
    z.null(),
  ]).optional().transform(val => val === '' ? null : val),
});
