// Tests de autenticación.
import { expect, test } from "vitest"
import { UnauthorizedError } from "@/core/errors/AppError"
import { createAuthGuard } from "../../application/common/auth.guard"
import { generateAccessToken } from "../../application/common/token.utils"

function makeUser(overrides: Record<string, unknown> = {}) {
  return {
    id: "u1",
    name: "Admin",
    email: "admin@example.com",
    password_hash: "hashed",
    role: { id: "r1", name: "admin" },
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
    deleted_at: null,
    ...overrides,
  }
}

function makeToken(role = "staff") {
  return generateAccessToken({ userId: "u1", email: "old@example.com", role })
}

test("authGuard uses the current database user and role instead of the token payload", async () => {
  const guard = createAuthGuard({ findUserById: async () => makeUser() })
  const request: Record<string, unknown> = {
    cookies: { access_token: makeToken("staff") },
    headers: {},
  }

  await guard(request as never, {} as never)

  expect(request.userId).toBe("u1")
  expect(request.userEmail).toBe("admin@example.com")
  expect(request.userRole).toBe("admin")
})

test("authGuard rejects a deactivated user even with a valid access token", async () => {
  const guard = createAuthGuard({ findUserById: async () => makeUser({ is_active: false }) })
  const request = { cookies: { access_token: makeToken() }, headers: {} }

  await expect(guard(request as never, {} as never)).rejects.toBeInstanceOf(UnauthorizedError)
})

test("authGuard rejects a deleted user even with a valid access token", async () => {
  const guard = createAuthGuard({ findUserById: async () => makeUser({ deleted_at: new Date() }) })
  const request = { cookies: { access_token: makeToken() }, headers: {} }

  await expect(guard(request as never, {} as never)).rejects.toBeInstanceOf(UnauthorizedError)
})

test("authGuard rejects when the user no longer exists", async () => {
  const guard = createAuthGuard({ findUserById: async () => null })
  const request = { cookies: { access_token: makeToken() }, headers: {} }

  await expect(guard(request as never, {} as never)).rejects.toBeInstanceOf(UnauthorizedError)
})

test("authGuard rejects requests without a token", async () => {
  const guard = createAuthGuard({
    findUserById: async () => {
      throw new Error("repository should not be called")
    },
  })
  const request = { cookies: {}, headers: {} }

  await expect(guard(request as never, {} as never)).rejects.toBeInstanceOf(UnauthorizedError)
})
