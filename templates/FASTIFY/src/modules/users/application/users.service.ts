// Servicio de aplicación de usuarios: reglas y orquestación de casos de uso.
import { ConflictError, NotFoundError } from "@/core/errors/AppError"
import { normalizeEmail } from "@/core/validation/normalize"
import { hashPassword } from "@/modules/auth/application/common/crypto.utils"
import type { UpdateUserData } from "../domain/users.entities"
import type { IUserListResponse, IUserResponse } from "../domain/users.types"
import type { IUserRepository } from "../domain/users.interface"
import { mapUserToResponse } from "./common/users.mappers"

export const createUserService = (repository: IUserRepository) => ({
  async list(params?: { search?: string; page?: number; limit?: number }): Promise<IUserListResponse> {
    const result = await repository.findAll(params)
    return {
      users: result.users.map(mapUserToResponse),
      total: result.total,
      page: result.page,
      limit: result.limit,
    }
  },

  async getById(id: string): Promise<IUserResponse> {
    const user = await repository.findById(id)
    if (!user) {
      throw new NotFoundError("User not found")
    }
    return mapUserToResponse(user)
  },

  async create(data: { name: string; email: string; password: string; role_id: string }): Promise<IUserResponse> {
    const email = normalizeEmail(data.email)
    const roleName = await repository.findRoleNameById(data.role_id)
    if (roleName === null) {
      throw new ConflictError("Role does not exist")
    }
    const existing = await repository.findByEmail(email)
    if (existing) {
      throw new ConflictError("Email already registered")
    }
    const password_hash = await hashPassword(data.password)
    const user = await repository.create({
      name: data.name,
      email,
      password_hash,
      role_id: data.role_id,
    })
    return mapUserToResponse(user)
  },

  async update(id: string, data: UpdateUserData): Promise<IUserResponse> {
    const existing = await repository.findById(id)
    if (!existing) {
      throw new NotFoundError("User not found")
    }

    const nextData: UpdateUserData = { ...data }
    if (data.email !== undefined) {
      const email = normalizeEmail(data.email)
      const emailOwner = await repository.findByEmail(email)
      if (emailOwner && emailOwner.id !== id) {
        throw new ConflictError("Email already registered")
      }
      nextData.email = email
    }

    let nextRoleName = existing.role.name
    if (data.role_id !== undefined) {
      const roleName = await repository.findRoleNameById(data.role_id)
      if (roleName === null) {
        throw new ConflictError("Role does not exist")
      }
      nextRoleName = roleName
    }

    const removesLastAdmin =
      existing.role.name === "admin" &&
      existing.is_active &&
      (data.is_active === false || nextRoleName !== "admin")
    if (removesLastAdmin) {
      const otherAdmins = await repository.countActiveAdmins(id)
      if (otherAdmins === 0) {
        throw new ConflictError("Cannot remove the last admin")
      }
    }

    const user = await repository.update(id, nextData)
    return mapUserToResponse(user)
  },

  async delete(id: string): Promise<void> {
    const existing = await repository.findById(id)
    if (!existing) {
      throw new NotFoundError("User not found")
    }
    if (existing.role.name === "admin" && existing.is_active) {
      const otherAdmins = await repository.countActiveAdmins(id)
      if (otherAdmins === 0) {
        throw new ConflictError("Cannot remove the last admin")
      }
    }
    await repository.softDelete(id)
  },
})
