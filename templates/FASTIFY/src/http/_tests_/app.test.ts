// Tests HTTP de integración de la app: errores, 404, UUID inválido, CORS y rate limit.
import { afterAll, expect, test } from "vitest"
import Fastify from "fastify"
import { buildApp } from "@/app"
import { errorHandler } from "@/config/error-handler"
import { generateAccessToken } from "@/modules/auth/application/common/token.utils"

const app = buildApp()

afterAll(async () => {
  await app.close()
})

function authHeaders() {
  const token = generateAccessToken({
    userId: "00000000-0000-4000-8000-000000000001",
    email: "admin@example.com",
    role: "admin",
  })
  return { authorization: `Bearer ${token}` }
}

test("invalid JSON body returns 400 with the API error envelope", async () => {
  const res = await app.inject({
    method: "POST",
    url: "/auth/login",
    payload: "{bad json",
    headers: { "content-type": "application/json" },
  })

  expect(res.statusCode).toBe(400)
  expect(res.json()).toMatchObject({ code: "BAD_REQUEST" })
})

test("unknown routes return 404 with the API error envelope", async () => {
  const res = await app.inject({ method: "GET", url: "/nope" })

  expect(res.statusCode).toBe(404)
  expect(res.json()).toMatchObject({ code: "NOT_FOUND" })
})

test("Fastify errors with a 4xx statusCode keep their status and envelope", async () => {
  const mini = Fastify()
  mini.setErrorHandler(errorHandler)
  mini.get("/throttled", async () => {
    throw Object.assign(new Error("Rate limit exceeded"), { statusCode: 429 })
  })

  const res = await mini.inject({ method: "GET", url: "/throttled" })

  expect(res.statusCode).toBe(429)
  expect(res.json()).toMatchObject({ code: "TOO_MANY_REQUESTS", message: "Rate limit exceeded" })
  await mini.close()
})

test("invalid UUID params return 400 before touching the database", async () => {
  const res = await app.inject({
    method: "GET",
    url: "/products/not-a-uuid",
    headers: authHeaders(),
  })

  expect(res.statusCode).toBe(400)
  expect(res.json()).toMatchObject({ code: "BAD_REQUEST" })
})

test("CORS does not reflect arbitrary origins when no origins are configured", async () => {
  const res = await app.inject({
    method: "GET",
    url: "/products",
    headers: { origin: "http://evil.example" },
  })

  expect(res.headers["access-control-allow-origin"]).toBeUndefined()
})

test("login is limited to 5 attempts per minute", async () => {
  const freshApp = buildApp()
  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const res = await freshApp.inject({
        method: "POST",
        url: "/auth/login",
        payload: {},
      })
      expect(res.statusCode).toBe(400)
    }

    const blocked = await freshApp.inject({
      method: "POST",
      url: "/auth/login",
      payload: {},
    })

    expect(blocked.statusCode).toBe(429)
    expect(blocked.json()).toMatchObject({ code: "TOO_MANY_REQUESTS" })
  } finally {
    await freshApp.close()
  }
})
