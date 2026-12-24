// Tests del servicio de aplicación de roles.
import { test } from "vitest"
import assert from "node:assert/strict"
import { ConflictError, NotFoundError } from "../../../../core/errors/AppError.ts"
import { makeUniqueViolation } from "../../../../tests/fakes.ts"
import { createRoleService } from "../../application/roles.service.ts"
import type { IRoleEntity } from "../../domain/roles.entities.ts"

function makeRole(overrides: Partial<IRoleEntity> = {}): IRoleEntity {
  return {
    id: "r1",
    name: "admin",
    description: null,
    created_at: new Date(),
    updated_at: new Date(),
    deleted_at: null,
    ...overrides,
  }
}

const makeFakeRoleRepository = (overrides: Record<string, unknown> = {}) => ({
  findAll: async () => ({ roles: [makeRole()], total: 1, page: 1, limit: 50 }),
  findById: async () => null,
  findByName: async () => null,
  create: async (data: { name: string; description?: string | null }) => makeRole({ name: data.name, description: data.description ?? null }),
  update: async (id: string, data: { name?: string; description?: string | null }) => makeRole({ id, ...data }),
  softDelete: async () => {},
  countUsersByRole: async () => 0,
  ...overrides,
})

test("list returns roles mapped to response", async () => {
  const service = createRoleService(makeFakeRoleRepository())
  const result = await service.list()

  assert.equal(result.total, 1)
  assert.equal(result.roles[0]?.name, "admin")
  assert.equal("deleted_at" in result.roles[0]!, false)
})

test("getById throws NotFoundError when role does not exist", async () => {
  const service = createRoleService(makeFakeRoleRepository())
  await assert.rejects(() => service.getById("missing"), NotFoundError)
})

test("create throws ConflictError when the name already exists", async () => {
  let lookedUpName: string | undefined
  const service = createRoleService(
    makeFakeRoleRepository({
      findByName: async (name: string) => {
        lookedUpName = name
        return makeRole({ name: "admin" })
      },
    }),
  )
  await assert.rejects(() => service.create({ name: "  ADMIN " }), ConflictError)
  assert.equal(lookedUpName, "admin")
})

test("create maps the created role to response", async () => {
  const repository = makeFakeRoleRepository({
    create: async (data: { name: string; description?: string | null }) => makeRole({ id: "r9", name: data.name, description: data.description ?? null }),
  })
  const service = createRoleService(repository)

  const result = await service.create({ name: "cajero", description: "Cashier" })

  assert.equal(result.id, "r9")
  assert.equal(result.name, "cajero")
  assert.equal(result.description, "Cashier")
})

test("create normalizes the role name to lowercase and trimmed", async () => {
  let createdName: string | undefined
  const repository = makeFakeRoleRepository({
    create: async (data: { name: string; description?: string | null }) => {
      createdName = data.name
      return makeRole({ id: "r9", name: data.name, description: data.description ?? null })
    },
  })
  const service = createRoleService(repository)

  const result = await service.create({ name: "  Cajero " })

  assert.equal(createdName, "cajero")
  assert.equal(result.name, "cajero")
})

test("update throws NotFoundError when role does not exist", async () => {
  const service = createRoleService(
    makeFakeRoleRepository({
      update: async () => {
        throw makeUniqueViolation("role_name_key")
      },
    }),
  )
  await assert.rejects(() => service.update("missing", { name: "x" }), NotFoundError)
})

test("update rejects renaming the admin role", async () => {
  const service = createRoleService(
    makeFakeRoleRepository({
      findById: async () => makeRole({ id: "r1", name: "admin" }),
    }),
  )

  await assert.rejects(() => service.update("r1", { name: "superadmin" }), ConflictError)
})

test("delete throws NotFoundError when role does not exist", async () => {
  const service = createRoleService(makeFakeRoleRepository())
  await assert.rejects(() => service.delete("missing"), NotFoundError)
})

test("delete rejects deleting the admin role", async () => {
  const service = createRoleService(
    makeFakeRoleRepository({
      findById: async () => makeRole({ id: "r1", name: "admin" }),
    }),
  )

  await assert.rejects(() => service.delete("r1"), ConflictError)
})

test("delete rejects deleting a role assigned to users", async () => {
  let softDeleted = false
  const service = createRoleService(
    makeFakeRoleRepository({
      findById: async () => makeRole({ id: "r2", name: "staff" }),
      countUsersByRole: async () => 2,
      softDelete: async () => {
        softDeleted = true
      },
    }),
  )

  await assert.rejects(() => service.delete("r2"), ConflictError)
  assert.equal(softDeleted, false)
})

test("delete soft-deletes an unused role", async () => {
  let softDeleted = false
  const service = createRoleService(
    makeFakeRoleRepository({
      findById: async () => makeRole({ id: "r2", name: "staff" }),
      countUsersByRole: async () => 0,
      softDelete: async () => {
        softDeleted = true
      },
    }),
  )

  await service.delete("r2")

  assert.equal(softDeleted, true)
})
