// Servicio de aplicación de roles: reglas y orquestación de casos de uso.
import { ConflictError, NotFoundError } from "../../../core/errors/AppError.ts"
import { normalizeRoleName } from "../../../core/validation/normalize.ts"
import type { CreateRoleData, UpdateRoleData } from "../domain/roles.entities.ts"
import type { IRoleListResponse, IRoleResponse } from "../domain/roles.types.ts"
import type { IRoleRepository } from "../domain/roles.interface.ts"
import { mapRoleToResponse } from "./common/roles.mappers.ts"

export const createRoleService = (repository: IRoleRepository) => ({
  async list(params?: { search?: string; page?: number; limit?: number }): Promise<IRoleListResponse> {
    const result = await repository.findAll(params)
    return {
      roles: result.roles.map(mapRoleToResponse),
      total: result.total,
      page: result.page,
      limit: result.limit,
    }
  },

  async getById(id: string): Promise<IRoleResponse> {
    const role = await repository.findById(id)
    if (!role) {
      throw new NotFoundError("Role not found")
    }
    return mapRoleToResponse(role)
  },

  async create(data: CreateRoleData): Promise<IRoleResponse> {
    const name = normalizeRoleName(data.name)
    const existing = await repository.findByName(name)
    if (existing) {
      throw new ConflictError("Role name already exists")
    }
    const role = await repository.create({ ...data, name })
    return mapRoleToResponse(role)
  },

  async update(id: string, data: UpdateRoleData): Promise<IRoleResponse> {
    const existing = await repository.findById(id)
    if (!existing) {
      throw new NotFoundError("Role not found")
    }
    const nextData: UpdateRoleData =
      data.name !== undefined ? { ...data, name: normalizeRoleName(data.name) } : data
    if (existing.name === "admin" && nextData.name !== undefined && nextData.name !== "admin") {
      throw new ConflictError("Cannot rename the admin role")
    }
    if (nextData.name !== undefined) {
      const nameOwner = await repository.findByName(nextData.name)
      if (nameOwner && nameOwner.id !== id) {
        throw new ConflictError("Role name already exists")
      }
    }
    const role = await repository.update(id, nextData)
    return mapRoleToResponse(role)
  },

  async delete(id: string): Promise<void> {
    const existing = await repository.findById(id)
    if (!existing) {
      throw new NotFoundError("Role not found")
    }
    if (existing.name === "admin") {
      throw new ConflictError("Cannot delete the admin role")
    }
    const assignedUsers = await repository.countUsersByRole(id)
    if (assignedUsers > 0) {
      throw new ConflictError("Cannot delete a role assigned to users")
    }
    await repository.softDelete(id)
  },
})
