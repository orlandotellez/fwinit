// Tests de autenticación.
import { expect, test } from "vitest"
import { UnauthorizedError } from "../../../../core/errors/AppError.ts"
import { createAuthGuard } from "../../application/common/auth.guard.ts"
import { generateAccessToken } from "../../application/common/token.utils.ts"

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

function makeRequest(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    cookies: { access_token: makeToken("staff") },
    headers: {},
    ...overrides,
  }
}

function runGuard(guard: ReturnType<typeof createAuthGuard>, request: Record<string, unknown>) {
  return new Promise<unknown>((resolve) => {
    void guard(request as never, {} as never, (error?: unknown) => resolve(error))
  })
}

test("authGuard uses the current database user and role instead of the token payload", async () => {
  const guard = createAuthGuard({ findUserById: async () => makeUser() })
  const request = makeRequest()

  const error = await runGuard(guard, request)

  expect(error).toBeUndefined()
  expect(request.userId).toBe("u1")
  expect(request.userEmail).toBe("admin@example.com")
  expect(request.userRole).toBe("admin")
})

test("authGuard rejects a deactivated user even with a valid access token", async () => {
  const guard = createAuthGuard({ findUserById: async () => makeUser({ is_active: false }) })

  expect(await runGuard(guard, makeRequest())).toBeInstanceOf(UnauthorizedError)
})

test("authGuard rejects a deleted user even with a valid access token", async () => {
  const guard = createAuthGuard({ findUserById: async () => makeUser({ deleted_at: new Date() }) })

  expect(await runGuard(guard, makeRequest())).toBeInstanceOf(UnauthorizedError)
})

test("authGuard rejects when the user no longer exists", async () => {
  const guard = createAuthGuard({ findUserById: async () => null })

  expect(await runGuard(guard, makeRequest())).toBeInstanceOf(UnauthorizedError)
})

test("authGuard rejects requests without a token", async () => {
  const guard = createAuthGuard({
    findUserById: async () => {
      throw new Error("repository should not be called")
    },
  })

  expect(await runGuard(guard, { cookies: {}, headers: {} })).toBeInstanceOf(UnauthorizedError)
})
