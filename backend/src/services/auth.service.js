import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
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
      },
      permissions,
    };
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
