/**
 * Standardized API response envelope helpers.
 * Success: { success: true, data, meta? }
 * Error: { success: false, error: { code, message, details? } }
 */

const ERROR_CODES = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_ERROR: 500,
};

/**
 * Send a success response with optional meta (e.g. pagination).
 * @param {import('express').Response} res
 * @param {*} data
 * @param {number} statusCode
 */
export function success(res, data, statusCode = 200) {
  return res.status(statusCode).json({ success: true, data });
}

/**
 * Send a success response with list data and pagination meta.
 * @param {import('express').Response} res
 * @param {Array} data
 * @param {Object} meta - { page, limit, total, totalPages }
 * @param {number} statusCode
 */
export function successWithMeta(res, data, meta, statusCode = 200) {
  return res.status(statusCode).json({ success: true, data, meta });
}

/**
 * Send an error response in the standard envelope.
 * @param {import('express').Response} res
 * @param {string} code - e.g. 'VALIDATION_ERROR', 'NOT_FOUND'
 * @param {string} message
 * @param {*} details - optional (e.g. validation errors array)
 * @param {number} statusCode - optional; derived from code if not provided
 */
export function error(res, code, message, details = null, statusCode = null) {
  const status = statusCode ?? ERROR_CODES[code] ?? 500;
  const body = {
    success: false,
    error: {
      code: code || 'INTERNAL_ERROR',
      message: message || 'An error occurred',
      ...(details != null && { details }),
    },
  };
  return res.status(status).json(body);
}

export { ERROR_CODES };
