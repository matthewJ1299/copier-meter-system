import { AppError, ValidationError, NotFoundError, ConflictError, UnauthorizedError, ForbiddenError } from '../utils/errors.js';
import { logger } from '../core/utils/logger.js';

const ERROR_CODE_MAP = {
  ValidationError: 'VALIDATION_ERROR',
  NotFoundError: 'NOT_FOUND',
  ConflictError: 'CONFLICT',
  UnauthorizedError: 'UNAUTHORIZED',
  ForbiddenError: 'FORBIDDEN',
};

/**
 * Global Error Handler Middleware
 * Returns standardized envelope: { success: false, error: { code, message, details? } }
 */
export const errorHandler = (err, req, res, next) => {
  logger.error({ err, statusCode: err.statusCode, name: err.name }, err.message);

  if (err instanceof AppError) {
    const code = ERROR_CODE_MAP[err.name] || 'INTERNAL_ERROR';
    const details = err.errors ?? null;
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code,
        message: err.message,
        ...(details != null && { details }),
      },
    });
  }

  if (err.code === 'P2002') {
    return res.status(409).json({
      success: false,
      error: { code: 'CONFLICT', message: 'A record with this value already exists' },
    });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Record not found' },
    });
  }

  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
      ...(process.env.NODE_ENV !== 'production' && { details: err.toString() }),
    },
  });
};

/**
 * Async Handler Wrapper
 * Catches async errors and passes them to error handler
 * Eliminates need for try-catch in every controller
 */
export const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
