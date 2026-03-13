import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import { config } from '../core/config/index.js';
import { repositories } from '../repositories/index.js';
import { UnauthorizedError, ConflictError, NotFoundError } from '../utils/errors.js';
import { resolvePermissions } from '../utils/permissions.js';
import prisma from '../core/config/database.js';

/**
 * Auth Service - Business logic for authentication
 * Single Responsibility: Authentication and authorization logic
 */
export class AuthService {
  constructor(repos = repositories) {
    this.userRepo = repos.user;
  }

  /**
   * Authenticate user and generate token
   * @param {string} email
   * @param {string} password
   * @returns {Promise<Object>}
   */
  async login(email, password) {
    const user = await this.userRepo.findByEmailWithRole(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (user.twoFactorEnabled) {
      const tempToken = jwt.sign(
        { userId: user.id, purpose: '2fa' },
        config.jwtSecret,
        { expiresIn: '5m' }
      );
      return {
        requires2FA: true,
        tempToken,
      };
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, roleId: user.roleId },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    );

    const permissions = resolvePermissions(user);
    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        roleId: user.roleId,
        branch: user.branch,
        roleName: user.appRole?.name ?? null,
        twoFactorEnabled: !!user.twoFactorEnabled,
      },
      permissions,
    };
  }

  async verify2FA(tempToken, code) {
    let payload;
    try {
      payload = jwt.verify(tempToken, config.jwtSecret);
    } catch {
      throw new UnauthorizedError('Invalid or expired verification. Please log in again.');
    }
    if (payload.purpose !== '2fa') {
      throw new UnauthorizedError('Invalid token');
    }

    const user = await this.userRepo.findById(payload.userId);
    if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
      throw new UnauthorizedError('2FA not enabled for this account');
    }

    const isValid = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: code,
      window: 1,
    });
    if (!isValid) {
      throw new UnauthorizedError('Invalid verification code');
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    );

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        branch: user.branch,
        twoFactorEnabled: !!user.twoFactorEnabled,
      },
    };
  }

  async get2FAStatus(userId) {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User');
    }
    return { enabled: !!user.twoFactorEnabled };
  }

  async setup2FA(userId) {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User');
    }
    if (user.twoFactorEnabled) {
      throw new ConflictError('2FA is already enabled');
    }

    const secret = speakeasy.generateSecret({
      name: `Internal Ops (${user.email})`,
      length: 32,
    });

    const qrCode = await QRCode.toDataURL(secret.otpauth_url);
    return {
      secret: secret.base32,
      qrCode,
    };
  }

  async verify2FASetup(userId, code, secret) {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User');
    }
    if (user.twoFactorEnabled) {
      throw new ConflictError('2FA is already enabled');
    }

    const isValid = speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token: code,
      window: 1,
    });
    if (!isValid) {
      throw new UnauthorizedError('Invalid verification code');
    }

    await this.userRepo.update(userId, {
      twoFactorSecret: secret,
      twoFactorEnabled: true,
    });

    return { message: '2FA enabled successfully' };
  }

  async disable2FA(userId, password) {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User');
    }
    if (!user.twoFactorEnabled) {
      throw new ConflictError('2FA is not enabled');
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      throw new UnauthorizedError('Invalid password');
    }

    await this.userRepo.update(userId, {
      twoFactorSecret: null,
      twoFactorEnabled: false,
    });

    return { message: '2FA disabled successfully' };
  }

  /**
   * Get current user
   * @param {string} userId
   * @returns {Promise<Object>}
   */
  async getCurrentUser(userId) {
    const user = await this.userRepo.findByIdWithRole(userId);
    if (!user) {
      throw new NotFoundError('User');
    }
    const permissions = resolvePermissions(user);
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        roleId: user.roleId,
        branch: user.branch,
        roleName: user.appRole?.name ?? null,
        twoFactorEnabled: !!user.twoFactorEnabled,
      },
      permissions,
    };
  }
}

/**
 * User Service - Business logic for user management
 * Single Responsibility: User management operations
 */
export class UserService {
  constructor(repos = repositories) {
    this.userRepo = repos.user;
    this.roleRepo = repos.role;
  }

  async getUsers() {
    const users = await this.userRepo.findAll();
    return { users };
  }

  /**
   * Create a new user
   * @param {Object} data - email, password, name, roleId, branch
   */
  async createUser(data) {
    const { email, password, name, roleId, branch } = data;

    const existing = await this.userRepo.findByEmail(email);
    if (existing) {
      throw new ConflictError('Email already in use');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await this.userRepo.create({
      email,
      passwordHash,
      name,
      roleId,
      branch: branch === '' ? null : (branch || null),
    });

    const withRole = await this.userRepo.findByIdWithRole(user.id);
    return {
      user: {
        id: withRole.id,
        email: withRole.email,
        name: withRole.name,
        roleId: withRole.roleId,
        branch: withRole.branch,
        createdAt: withRole.createdAt,
        roleName: withRole.appRole?.name,
      },
    };
  }

  /**
   * Update a user
   * @param {string} id
   * @param {Object} data - email, name, roleId, password, branch
   */
  async updateUser(id, data) {
    const existing = await this.userRepo.findById(id);
    if (!existing) {
      throw new NotFoundError('User');
    }

    const updateData = {};
    if (data.email) updateData.email = data.email;
    if (data.name) updateData.name = data.name;
    if (data.password) {
      updateData.passwordHash = await bcrypt.hash(data.password, 12);
    }
    if (data.branch !== undefined) {
      updateData.branch = data.branch === '' ? null : data.branch;
    }
    if (data.roleId !== undefined) {
      updateData.roleId = data.roleId || null;
    }

    const user = await this.userRepo.update(id, updateData);
    const withRole = await this.userRepo.findByIdWithRole(user.id);
    return {
      user: {
        id: withRole.id,
        email: withRole.email,
        name: withRole.name,
        roleId: withRole.roleId,
        branch: withRole.branch,
        createdAt: withRole.createdAt,
        roleName: withRole.appRole?.name,
      },
    };
  }

  /**
   * Delete a user
   * @param {string} id
   * @param {string} currentUserId - ID of user performing the action
   * @returns {Promise<Object>}
   */
  async deleteUser(id, currentUserId) {
    if (id === currentUserId) {
      throw new ConflictError('Cannot delete your own account');
    }

    const user = await this.userRepo.findById(id);
    if (!user) {
      throw new NotFoundError('User');
    }

    await this.userRepo.delete(id);
    return { message: 'User deleted successfully' };
  }
}
