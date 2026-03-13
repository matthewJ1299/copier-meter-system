import { repositories } from '../repositories/index.js';
import { ConflictError, NotFoundError } from '../utils/errors.js';

/**
 * Role Service - Business logic for configurable roles (permission matrix).
 */
export class RoleService {
  constructor(repos = repositories) {
    this.roleRepo = repos.role;
    this.userRepo = repos.user;
  }

  async list() {
    const roles = await this.roleRepo.findAllWithUserCount();
    return { roles };
  }

  async getById(id) {
    const role = await this.roleRepo.findById(id);
    if (!role) throw new NotFoundError('Role');
    return { role };
  }

  async create(data) {
    const existing = await this.roleRepo.findByName(data.name);
    if (existing) throw new ConflictError('A role with this name already exists');
    const role = await this.roleRepo.create(data);
    return { role };
  }

  async update(id, data) {
    const existing = await this.roleRepo.findById(id);
    if (!existing) throw new NotFoundError('Role');
    if (data.name && data.name !== existing.name) {
      const byName = await this.roleRepo.findByName(data.name);
      if (byName) throw new ConflictError('A role with this name already exists');
    }
    const role = await this.roleRepo.update(id, data);
    return { role };
  }

  async delete(id) {
    const role = await this.roleRepo.findById(id);
    if (!role) throw new NotFoundError('Role');
    const count = await this.userRepo.count({ roleId: id });
    if (count > 0) {
      throw new ConflictError('Cannot delete role that is assigned to users. Reassign users first.');
    }
    await this.roleRepo.delete(id);
    return { message: 'Role deleted' };
  }
}

export const roleService = new RoleService();
