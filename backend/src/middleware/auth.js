import jwt from 'jsonwebtoken';
import { config } from '../core/config/index.js';
import prisma from '../core/config/database.js';
import { resolvePermissions, canRead, canWrite, hasAdminAccess } from '../utils/permissions.js';

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, config.jwtSecret);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        name: true,
        roleId: true,
        branch: true,
        appRole: { select: { id: true, name: true, permissions: true } },
      },
    });

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    req.user = user;
    req.permissions = resolvePermissions(user);
    next();
  } catch (error) {
    // Log the error for debugging - make it very visible
    console.error('\n========== AUTHENTICATION ERROR ==========');
    console.error('Error Name:', error.name);
    console.error('Error Message:', error.message);
    console.error('Error Stack:', error.stack);
    console.error('Request URL:', req.originalUrl);
    console.error('Request Method:', req.method);
    console.error('==========================================\n');

    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    
    // For other errors (like database errors), return 500 with more details in development
    return res.status(500).json({ 
      error: 'Authentication failed',
      ...(process.env.NODE_ENV !== 'production' && { 
        details: error.message,
        name: error.name,
        stack: error.stack
      })
    });
  }
};

export const requireAdmin = (req, res, next) => {
  if (!hasAdminAccess(req.user)) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

export const requireMeterOrAdmin = (req, res, next) => {
  const roleName = req.user?.appRole?.name;
  if (roleName !== 'admin' && roleName !== 'meter_user') {
    return res.status(403).json({ error: 'Admin or meter user access required' });
  }
  next();
};

/** Excludes capturer - for machine create/update, etc. */
export const requireMeterUserOrAdmin = (req, res, next) => {
  const roleName = req.user?.appRole?.name;
  if (roleName !== 'admin' && roleName !== 'meter_user') {
    return res.status(403).json({ error: 'Admin or meter user access required' });
  }
  next();
};

/**
 * Require a permission (read or write) for a function. Use after authenticate.
 * @param {string} functionKey - e.g. 'meters', 'customers', 'users'
 * @param {'read'|'write'} level - 'read' or 'write' (write implies read)
 */
export const requirePermission = (functionKey, level = 'read') => {
  return (req, res, next) => {
    const permissions = req.permissions || resolvePermissions(req.user);
    const allowed = level === 'write' ? canWrite(permissions, functionKey) : canRead(permissions, functionKey);
    if (!allowed) {
      return res.status(403).json({
        error: level === 'write'
          ? `You do not have permission to modify ${functionKey}.`
          : `You do not have access to ${functionKey}.`,
      });
    }
    next();
  };
};
