// Tests del servicio de aplicación de autenticación.
import { test } from "vitest"
import assert from "node:assert/strict"
import { UnauthorizedError } from "../../../../core/errors/AppError.ts"
import { createAuthService } from "../../application/auth.service.ts"
import { hashPassword, hashToken } from "../../application/common/crypto.utils.ts"
import { generateRefreshToken } from "../../application/common/token.utils.ts"

const makeFakeAuthRepository = (overrides: Record<string, unknown> = {}) => ({
  findUserByEmail: async () => null,
  findUserById: async () => null,
  createSession: async () => ({ id: "s1", user_id: "u1", refresh_token: "hashed-token", expires_at: new Date(), created_at: new Date() }),
  findSessionByToken: async () => null,
  deleteSession: async () => true,
  ...overrides,
})

function makeUser(passwordHash: string) {
  return {
    id: "u1",
    name: "Admin",
    email: "admin@example.com",
    password_hash: passwordHash,
    role: { id: "r1", name: "admin" },
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
    deleted_at: null,
  }
}

function makeSession(overrides: Record<string, unknown> = {}) {
  return {
    id: "s1",
    user_id: "u1",
    refresh_token: "hashed-token",
    expires_at: new Date(Date.now() + 1000 * 60 * 60),
    created_at: new Date(),
    ...overrides,
  }
}

test("login returns tokens and user when credentials are valid", async () => {
  const hashed = await hashPassword("password123")
  let sessionCreated = false
  const repository = makeFakeAuthRepository({
    findUserByEmail: async () => makeUser(hashed),
    createSession: async () => {
      sessionCreated = true
      return makeSession()
    },
  })
  const service = createAuthService(repository)

  const result = await service.login("admin@example.com", "password123")

  assert.ok(result.accessToken)
  assert.ok(result.refreshToken)
  assert.equal(result.user.email, "admin@example.com")
  assert.equal(result.user.role, "admin")
  assert.equal(sessionCreated, true)
})

test("login stores only a hash of the refresh token and normalizes the email", async () => {
  const hashed = await hashPassword("password123")
  let lookedUpEmail: string | undefined
  let storedToken: string | undefined
  const repository = makeFakeAuthRepository({
    findUserByEmail: async (email: string) => {
      lookedUpEmail = email
      return makeUser(hashed)
    },
    createSession: async (_userId: string, token: string) => {
      storedToken = token
      return makeSession()
    },
  })
  const service = createAuthService(repository)

  const result = await service.login("  ADMIN@Example.COM ", "password123")

  assert.equal(lookedUpEmail, "admin@example.com")
  assert.ok(storedToken)
  assert.notEqual(storedToken, result.refreshToken)
  assert.equal(storedToken, hashToken(result.refreshToken))
})

test("login throws UnauthorizedError when password is wrong", async () => {
  const hashed = await hashPassword("password123")
  const repository = makeFakeAuthRepository({
    findUserByEmail: async () => makeUser(hashed),
  })
  const service = createAuthService(repository)

  await assert.rejects(
    () => service.login("admin@example.com", "wrong-password"),
    UnauthorizedError,
  )
})

test("login throws UnauthorizedError when user does not exist", async () => {
  const service = createAuthService(makeFakeAuthRepository())

  await assert.rejects(
    () => service.login("nobody@example.com", "password123"),
    UnauthorizedError,
  )
})

test("refresh returns a new access token for a valid session and looks it up by hash", async () => {
  const hashed = await hashPassword("password123")
  const refreshToken = generateRefreshToken({ userId: "u1" })
  let lookedUpToken: string | undefined
  const repository = makeFakeAuthRepository({
    findSessionByToken: async (token: string) => {
      lookedUpToken = token
      return makeSession()
    },
    findUserById: async () => makeUser(hashed),
  })
  const service = createAuthService(repository)

  const result = await service.refresh(refreshToken)

  assert.ok(result.accessToken)
  assert.equal(lookedUpToken, hashToken(refreshToken))
})

test("refresh rotates the refresh token and invalidates the old session", async () => {
  const hashed = await hashPassword("password123")
  const oldToken = generateRefreshToken({ userId: "u1" })
  let deletedToken: string | undefined
  let createdToken: string | undefined
  const repository = makeFakeAuthRepository({
    findSessionByToken: async () => makeSession(),
    deleteSession: async (token: string) => {
      deletedToken = token
      return true
    },
    createSession: async (_userId: string, token: string) => {
      createdToken = token
      return makeSession({ refresh_token: token })
    },
    findUserById: async () => makeUser(hashed),
  })
  const service = createAuthService(repository)

  const result = await service.refresh(oldToken)

  assert.ok(result.refreshToken)
  assert.notEqual(result.refreshToken, oldToken)
  assert.equal(deletedToken, hashToken(oldToken))
  assert.equal(createdToken, hashToken(result.refreshToken))
})

test("refresh throws UnauthorizedError when another request already rotated the session", async () => {
  const hashed = await hashPassword("password123")
  const refreshToken = generateRefreshToken({ userId: "u1" })
  const repository = makeFakeAuthRepository({
    findSessionByToken: async () => makeSession(),
    deleteSession: async () => false,
    findUserById: async () => makeUser(hashed),
  })
  const service = createAuthService(repository)

  await assert.rejects(() => service.refresh(refreshToken), UnauthorizedError)
})

test("refresh throws UnauthorizedError when the session is expired", async () => {
  const refreshToken = generateRefreshToken({ userId: "u1" })
  const repository = makeFakeAuthRepository({
    findSessionByToken: async () => makeSession({ expires_at: new Date(Date.now() - 1000 * 60 * 60) }),
    findUserById: async () => null,
  })
  const service = createAuthService(repository)

  await assert.rejects(() => service.refresh(refreshToken), UnauthorizedError)
})

test("logout deletes the session by token hash", async () => {
  let deletedToken: string | undefined
  const repository = makeFakeAuthRepository({
    deleteSession: async (token: string) => {
      deletedToken = token
      return true
    },
  })
  const service = createAuthService(repository)

  await service.logout("refresh-token")

  assert.equal(deletedToken, hashToken("refresh-token"))
})
