import { roleService } from '../services/role.service.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const listRoles = asyncHandler(async (req, res) => {
  const result = await roleService.list();
  res.json(result);
});

export const getRole = asyncHandler(async (req, res) => {
  const result = await roleService.getById(req.params.id);
  res.json(result);
});

export const createRole = asyncHandler(async (req, res) => {
  const result = await roleService.create(req.body);
  res.status(201).json(result);
});

export const updateRole = asyncHandler(async (req, res) => {
  const result = await roleService.update(req.params.id, req.body);
  res.json(result);
});

export const deleteRole = asyncHandler(async (req, res) => {
  const result = await roleService.delete(req.params.id);
  res.json(result);
});
