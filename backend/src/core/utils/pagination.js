/**
 * Standardized pagination parsing and meta for list endpoints.
 * Query params: page (1-based), limit, sortBy, sortOrder (asc|desc).
 */

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/**
 * Parse pagination and sort from query. Caps limit at MAX_LIMIT.
 * @param {Object} query - req.query
 * @returns {{ page: number, limit: number, skip: number, sortBy: string | null, sortOrder: 'asc' | 'desc' }}
 */
export function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || DEFAULT_PAGE);
  const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(query.limit, 10) || DEFAULT_LIMIT));
  const skip = (page - 1) * limit;
  const sortBy = query.sortBy && String(query.sortBy).trim() || null;
  const sortOrder = (query.sortOrder === 'desc' ? 'desc' : 'asc');
  return { page, limit, skip, sortBy, sortOrder };
}

/**
 * Build meta object for a paginated list response.
 * @param {number} total - total number of items
 * @param {number} page - current page (1-based)
 * @param {number} limit - items per page
 * @returns {{ page: number, limit: number, total: number, totalPages: number }}
 */
export function paginationMeta(total, page, limit) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
  };
}
