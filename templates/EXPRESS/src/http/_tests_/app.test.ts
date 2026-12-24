// Tests HTTP de integración de la app: errores, 404, UUID inválido, CORS y rate limit.
import { afterAll, beforeAll, expect, test } from "vitest"
import { once } from "node:events"
import type { Server } from "node:http"
import type { AddressInfo } from "node:net"
import { buildApp } from "../../app.ts"
import { generateAccessToken } from "../../modules/auth/application/common/token.utils.ts"

let server: Server
let baseUrl = ""

beforeAll(async () => {
  const app = buildApp()
  server = app.listen(0, "127.0.0.1")
  await once(server, "listening")
  const address = server.address() as AddressInfo
  baseUrl = `http://127.0.0.1:${address.port}`
})

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()))
  })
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
  const res = await fetch(`${baseUrl}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{bad json",
  })

  expect(res.status).toBe(400)
  expect(await res.json()).toMatchObject({ code: "BAD_REQUEST" })
})

test("unknown routes return 404 with the API error envelope", async () => {
  const res = await fetch(`${baseUrl}/nope`)

  expect(res.status).toBe(404)
  expect(await res.json()).toMatchObject({ code: "NOT_FOUND" })
})

test("invalid UUID params return 400 before touching the database", async () => {
  const res = await fetch(`${baseUrl}/products/not-a-uuid`, {
    headers: authHeaders(),
  })

  expect(res.status).toBe(400)
  expect(await res.json()).toMatchObject({ code: "BAD_REQUEST" })
})

test("CORS does not reflect arbitrary origins when no origins are configured", async () => {
  const res = await fetch(`${baseUrl}/products`, {
    headers: { origin: "http://evil.example" },
  })

  expect(res.headers.get("access-control-allow-origin")).toBeNull()
})

test("login is limited to 5 attempts per minute", async () => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    })
    expect(res.status).toBe(400)
  }

  const blocked = await fetch(`${baseUrl}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  })

  expect(blocked.status).toBe(429)
  expect(await blocked.json()).toMatchObject({ code: "TOO_MANY_REQUESTS" })
})
