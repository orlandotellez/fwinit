// Tests del servicio de aplicación de usuarios.
import { test } from "vitest"
import assert from "node:assert/strict"
import { ConflictError, NotFoundError } from "../../../../core/errors/AppError.ts"
import { comparePassword } from "../../../auth/application/common/crypto.utils.ts"
import { createUserService } from "../../application/users.service.ts"
import type { IUserEntity } from "../../domain/users.entities.ts"

function makeUser(overrides: Partial<IUserEntity> = {}): IUserEntity {
  return {
    id: "u1",
    name: "Admin",
    email: "admin@example.com",
    password_hash: "hashed",
    role_id: "r1",
    role: { id: "r1", name: "admin" },
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
    deleted_at: null,
    ...overrides,
  }
}

const makeFakeUserRepository = (overrides: Record<string, unknown> = {}) => ({
  findAll: async () => ({ users: [makeUser()], total: 1, page: 1, limit: 50 }),
  findById: async () => null,
  findByEmail: async () => null,
  findRoleNameById: async () => "staff",
  countActiveAdmins: async () => 1,
  create: async (data: { name: string; email: string; password_hash: string; role_id: string }) => makeUser({ ...data, id: "u9" }),
  update: async (id: string, data: Partial<IUserEntity> & { role_id?: string }) => makeUser({ id, ...data }),
  softDelete: async () => {},
  ...overrides,
})

test("list returns users without password_hash", async () => {
  const service = createUserService(makeFakeUserRepository())
  const result = await service.list()

  assert.equal(result.total, 1)
  assert.equal(result.users[0]?.email, "admin@example.com")
  assert.equal("password_hash" in result.users[0]!, false)
})

test("create throws ConflictError when the email already exists", async () => {
  const service = createUserService(
    makeFakeUserRepository({
      findByEmail: async () => makeUser(),
    }),
  )
  await assert.rejects(
    () => service.create({ name: "Other", email: "admin@example.com", password: "password123", role_id: "r2" }),
    ConflictError,
  )
})

test("create hashes the password before storing it", async () => {
  let storedHash = ""
  const repository = makeFakeUserRepository({
    create: async (data: { name: string; email: string; password_hash: string; role_id: string }) => {
      storedHash = data.password_hash
      return makeUser({ ...data, id: "u9" })
    },
  })
  const service = createUserService(repository)

  const result = await service.create({ name: "Cashier", email: "cashier@example.com", password: "password123", role_id: "r2" })

  assert.equal(storedHash !== "password123", true)
  assert.equal(await comparePassword("password123", storedHash), true)
  assert.equal(result.id, "u9")
})

test("create normalizes the email before checking and storing it", async () => {
  let lookedUpEmail: string | undefined
  let storedEmail: string | undefined
  const repository = makeFakeUserRepository({
    findByEmail: async (email: string) => {
      lookedUpEmail = email
      return null
    },
    create: async (data: { name: string; email: string; password_hash: string; role_id: string }) => {
      storedEmail = data.email
      return makeUser({ ...data, id: "u9" })
    },
  })
  const service = createUserService(repository)

  const result = await service.create({ name: "Cashier", email: "  Cashier@Example.COM ", password: "password123", role_id: "r2" })

  assert.equal(lookedUpEmail, "cashier@example.com")
  assert.equal(storedEmail, "cashier@example.com")
  assert.equal(result.email, "cashier@example.com")
})

test("create throws ConflictError when the role does not exist", async () => {
  const service = createUserService(
    makeFakeUserRepository({
      findRoleNameById: async () => null,
    }),
  )

  await assert.rejects(
    () => service.create({ name: "Cashier", email: "cashier@example.com", password: "password123", role_id: "r2" }),
    ConflictError,
  )
})

test("update rejects removing the last admin by deactivating it", async () => {
  const service = createUserService(
    makeFakeUserRepository({
      findById: async () => makeUser(),
      countActiveAdmins: async () => 0,
    }),
  )

  await assert.rejects(() => service.update("u1", { is_active: false }), ConflictError)
})

test("update allows deactivating an admin when another active admin exists", async () => {
  let updated = false
  const service = createUserService(
    makeFakeUserRepository({
      findById: async () => makeUser(),
      countActiveAdmins: async () => 1,
      update: async (id: string, data: Partial<IUserEntity>) => {
        updated = true
        return makeUser({ id, ...data })
      },
    }),
  )

  const result = await service.update("u1", { is_active: false })

  assert.equal(updated, true)
  assert.equal(result.is_active, false)
})

test("update rejects demoting the last admin to another role", async () => {
  const service = createUserService(
    makeFakeUserRepository({
      findById: async () => makeUser(),
      findRoleNameById: async () => "staff",
      countActiveAdmins: async () => 0,
    }),
  )

  await assert.rejects(() => service.update("u1", { role_id: "r2" }), ConflictError)
})

test("update normalizes email and rejects a duplicate owned by another user", async () => {
  let lookedUpEmail: string | undefined
  const service = createUserService(
    makeFakeUserRepository({
      findById: async () => makeUser(),
      findByEmail: async (email: string) => {
        lookedUpEmail = email
        return makeUser({ id: "u2", email })
      },
    }),
  )

  await assert.rejects(() => service.update("u1", { email: " Other@Example.COM " }), ConflictError)
  assert.equal(lookedUpEmail, "other@example.com")
})

test("getById throws NotFoundError when user does not exist", async () => {
  const service = createUserService(makeFakeUserRepository())
  await assert.rejects(() => service.getById("missing"), NotFoundError)
})

test("delete throws NotFoundError when user does not exist", async () => {
  const service = createUserService(makeFakeUserRepository())
  await assert.rejects(() => service.delete("missing"), NotFoundError)
})

test("delete rejects deleting the last active admin", async () => {
  const service = createUserService(
    makeFakeUserRepository({
      findById: async () => makeUser(),
      countActiveAdmins: async () => 0,
    }),
  )

  await assert.rejects(() => service.delete("u1"), ConflictError)
})

test("delete allows deleting an admin when another active admin exists", async () => {
  let softDeleted = false
  const service = createUserService(
    makeFakeUserRepository({
      findById: async () => makeUser(),
      countActiveAdmins: async () => 1,
      softDelete: async () => {
        softDeleted = true
      },
    }),
  )

  await service.delete("u1")

  assert.equal(softDeleted, true)
})
