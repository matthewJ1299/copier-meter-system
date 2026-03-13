import { z } from 'zod';

const paginationLimit = z.coerce.number().int().min(1).max(100).default(20);
const paginationPage = z.coerce.number().int().min(1).default(1);
const sortOrder = z.enum(['asc', 'desc']).default('asc');

/**
 * Zod schema for pagination query params: page, limit, sortBy, sortOrder.
 */
export const paginationQuerySchema = z.object({
  page: paginationPage.optional(),
  limit: paginationLimit.optional(),
  sortBy: z.string().trim().optional(),
  sortOrder: sortOrder.optional(),
});

/**
 * UUID param schema for :id routes.
 */
export const uuidParamSchema = z.object({
  id: z.string().uuid(),
});
