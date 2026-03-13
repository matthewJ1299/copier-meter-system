import { BaseRepository } from './base.repository.js';

/**
 * Role Repository - Data access for AppRole (configurable roles with permissions matrix).
 */
export class RoleRepository extends BaseRepository {
  constructor(prisma) {
    super('appRole', prisma);
  }

  async findByName(name) {
    return this.findOne({ name });
  }

  async findAllWithUserCount(options = {}) {
    return this.prisma.appRole.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { users: true } },
      },
      ...options,
    });
  }
}
