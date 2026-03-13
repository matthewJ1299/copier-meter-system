import { BaseRepository } from './base.repository.js';

/**
 * User Repository - Handles all data access operations for users
 * Single Responsibility: Data access for User entities
 */
export class UserRepository extends BaseRepository {
  constructor(prisma) {
    super('user', prisma);
  }

  async findByEmail(email) {
    return this.findOne({ email });
  }

  async findByEmailWithRole(email) {
    return this.prisma.user.findFirst({
      where: { email },
      include: { appRole: { select: { id: true, name: true, permissions: true } } },
    });
  }

  async findByIdWithRole(id) {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        roleId: true,
        branch: true,
        createdAt: true,
        appRole: { select: { id: true, name: true, permissions: true } },
      },
    });
  }

  async findAll(options = {}) {
    return this.prisma.user.findMany({
      where: {},
      select: {
        id: true,
        email: true,
        name: true,
        roleId: true,
        branch: true,
        createdAt: true,
        appRole: { select: { id: true, name: true } },
      },
      orderBy: { name: 'asc' },
      ...options,
    });
  }
}
