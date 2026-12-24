// Tests del controller HTTP de autenticación.
import { test } from "vitest"
import assert from "node:assert/strict"
import { UnauthorizedError } from "@/core/errors/AppError"
import { createAuthController } from "../../presentation/auth.controller"
import type { createAuthService } from "../../application/auth.service"

type AuthService = ReturnType<typeof createAuthService>

type FakeReply = {
  cookies: Record<string, { value: string; options: Record<string, unknown> }>
  sent: unknown[]
  statusCode: number
  reply: {
    setCookie(name: string, value: string, options: Record<string, unknown>): FakeReply["reply"]
    clearCookie(name: string, options?: Record<string, unknown>): FakeReply["reply"]
    status(code: number): FakeReply["reply"]
    send(payload: unknown): unknown
  }
}

function makeReply(): FakeReply {
  const fake: FakeReply = {
    cookies: {},
    sent: [],
    statusCode: 200,
    reply: undefined as unknown as FakeReply["reply"],
  }
  fake.reply = {
    setCookie(name, value, options) {
      fake.cookies[name] = { value, options }
      return fake.reply
    },
    clearCookie(name) {
      delete fake.cookies[name]
      return fake.reply
    },
    status(code) {
      fake.statusCode = code
      return fake.reply
    },
    send(payload) {
      fake.sent.push(payload)
      return payload
    },
  }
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
  const reply = makeReply()

  await controller.login(
    { body: { email: "admin@example.com", password: "password123" } } as never,
    reply.reply as never,
  )

  assert.equal(reply.cookies.access_token?.value, "access-1")
  assert.equal(reply.cookies.refresh_token?.value, "refresh-1")
  assert.deepEqual(reply.sent[0], {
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
  const reply = makeReply()

  await controller.refresh(
    { cookies: { refresh_token: "cookie-refresh" }, body: {} } as never,
    reply.reply as never,
  )

  assert.equal(receivedToken, "cookie-refresh")
  assert.equal(reply.cookies.access_token?.value, "access-2")
  assert.equal(reply.cookies.refresh_token?.value, "refresh-2")
  assert.deepEqual(reply.sent[0], { accessToken: "access-2" })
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
  const reply = makeReply()

  await controller.refresh(
    { cookies: {}, body: { refresh_token: "body-refresh" } } as never,
    reply.reply as never,
  )

  assert.equal(receivedToken, "body-refresh")
})

test("refresh throws UnauthorizedError when no refresh token is present", async () => {
  const controller = createAuthController(makeFakeService())
  const reply = makeReply()

  await assert.rejects(
    () => controller.refresh({ cookies: {}, body: {} } as never, reply.reply as never),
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
  const reply = makeReply()
  reply.cookies.access_token = { value: "access-1", options: {} }
  reply.cookies.refresh_token = { value: "cookie-refresh", options: {} }

  await controller.logout(
    { cookies: { refresh_token: "cookie-refresh" }, body: {} } as never,
    reply.reply as never,
  )

  assert.equal(receivedToken, "cookie-refresh")
  assert.equal(reply.cookies.access_token, undefined)
  assert.equal(reply.cookies.refresh_token, undefined)
})
