// Tests del controller HTTP de autenticación.
import { test } from "vitest"
import assert from "node:assert/strict"
import { UnauthorizedError } from "../../../../core/errors/AppError.ts"
import { createAuthController } from "../../presentation/auth.controller.ts"
import type { createAuthService } from "../../application/auth.service.ts"

type AuthService = ReturnType<typeof createAuthService>

type FakeResponse = {
  cookies: Record<string, { value: string; options: Record<string, unknown> }>
  sent: unknown[]
  statusCode: number
  response: Record<string, unknown>
}

function makeResponse(): FakeResponse {
  const fake: FakeResponse = {
    cookies: {},
    sent: [],
    statusCode: 200,
    response: undefined as unknown as Record<string, unknown>,
  }
  const response: Record<string, unknown> = {
    cookie(name: string, value: string, options: Record<string, unknown>) {
      fake.cookies[name] = { value, options }
      return response
    },
    clearCookie(name: string) {
      delete fake.cookies[name]
      return response
    },
    status(code: number) {
      fake.statusCode = code
      return response
    },
    json(payload: unknown) {
      fake.sent.push(payload)
      return payload
    },
  }
  fake.response = response
  return fake
}

function makeFakeService(overrides: Partial<Record<keyof AuthService, unknown>> = {}) {
  return {
    login: async () => ({
      accessToken: "access-1",
      refreshToken: "refresh-1",
      user: { id: "u1", name: "Admin", email: "admin@example.com", role: "admin" },
    }),
    refresh: async (token: string) => {
      if (!token) throw new UnauthorizedError("Refresh token is required")
      return { accessToken: "access-2", refreshToken: "refresh-2" }
    },
    logout: async (_token?: string) => {},
    me: async () => ({ id: "u1", name: "Admin", email: "admin@example.com", role: "admin" }),
    ...overrides,
  } as unknown as AuthService
}

test("login sets both auth cookies and does not leak tokens in the JSON body", async () => {
  const controller = createAuthController(makeFakeService())
  const fake = makeResponse()

  await controller.login({ body: { email: "admin@example.com", password: "password123" } } as never, fake.response as never)

  assert.equal(fake.cookies.access_token?.value, "access-1")
  assert.equal(fake.cookies.refresh_token?.value, "refresh-1")
  assert.deepEqual(fake.sent[0], {
    user: { id: "u1", name: "Admin", email: "admin@example.com", role: "admin" },
  })
})

test("refresh reads the refresh token from the httpOnly cookie and sets new cookies", async () => {
  let receivedToken: string | undefined
  const controller = createAuthController(
    makeFakeService({
      refresh: async (token: string) => {
        receivedToken = token
        return { accessToken: "access-2", refreshToken: "refresh-2" }
      },
    }),
  )
  const fake = makeResponse()

  await controller.refresh(
    { cookies: { refresh_token: "cookie-refresh" }, body: {} } as never,
    fake.response as never,
  )

  assert.equal(receivedToken, "cookie-refresh")
  assert.equal(fake.cookies.access_token?.value, "access-2")
  assert.equal(fake.cookies.refresh_token?.value, "refresh-2")
  assert.deepEqual(fake.sent[0], { accessToken: "access-2" })
})

test("refresh falls back to the body token for non-browser clients", async () => {
  let receivedToken: string | undefined
  const controller = createAuthController(
    makeFakeService({
      refresh: async (token: string) => {
        receivedToken = token
        return { accessToken: "access-2", refreshToken: "refresh-2" }
      },
    }),
  )
  const fake = makeResponse()

  await controller.refresh(
    { cookies: {}, body: { refresh_token: "body-refresh" } } as never,
    fake.response as never,
  )

  assert.equal(receivedToken, "body-refresh")
})

test("refresh throws UnauthorizedError when no refresh token is present", async () => {
  const controller = createAuthController(makeFakeService())
  const fake = makeResponse()

  await assert.rejects(
    () => controller.refresh({ cookies: {}, body: {} } as never, fake.response as never),
    UnauthorizedError,
  )
})

test("logout revokes the cookie session and clears both cookies", async () => {
  let receivedToken: string | undefined
  const controller = createAuthController(
    makeFakeService({
      logout: async (token?: string) => {
        receivedToken = token
      },
    }),
  )
  const fake = makeResponse()
  fake.cookies.access_token = { value: "access-1", options: {} }
  fake.cookies.refresh_token = { value: "cookie-refresh", options: {} }

  await controller.logout(
    { cookies: { refresh_token: "cookie-refresh" }, body: {} } as never,
    fake.response as never,
  )

  assert.equal(receivedToken, "cookie-refresh")
  assert.equal(fake.cookies.access_token, undefined)
  assert.equal(fake.cookies.refresh_token, undefined)
})
