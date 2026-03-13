import { describe, it, expect } from 'vitest';
import { parsePagination, paginationMeta } from './pagination.js';

describe('parsePagination', () => {
  it('returns defaults when query is empty', () => {
    const result = parsePagination({});
    expect(result.page).toBe(1);
    expect(result.limit).toBe(20);
    expect(result.skip).toBe(0);
    expect(result.sortOrder).toBe('asc');
  });

  it('parses page and limit from query', () => {
    const result = parsePagination({ page: '3', limit: '10' });
    expect(result.page).toBe(3);
    expect(result.limit).toBe(10);
    expect(result.skip).toBe(20);
  });

  it('caps limit at 100', () => {
    const result = parsePagination({ limit: '500' });
    expect(result.limit).toBe(100);
  });

  it('uses desc sortOrder when specified', () => {
    const result = parsePagination({ sortOrder: 'desc' });
    expect(result.sortOrder).toBe('desc');
  });
});

describe('paginationMeta', () => {
  it('returns meta for first page', () => {
    const meta = paginationMeta(50, 1, 20);
    expect(meta).toEqual({ page: 1, limit: 20, total: 50, totalPages: 3 });
  });

  it('returns totalPages 1 when total <= limit', () => {
    const meta = paginationMeta(10, 1, 20);
    expect(meta.totalPages).toBe(1);
  });
});
