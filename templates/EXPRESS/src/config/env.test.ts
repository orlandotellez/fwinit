// Tests de validación y defaults del esquema de entorno.
import { expect, test } from "vitest"
import { createEnvSchema } from "./env.ts"

const baseEnv = {
  DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
  JWT_SECRET: "x".repeat(32),
  JWT_REFRESH_SECRET: "y".repeat(32),
}

test("required secrets and DATABASE_URL are mandatory outside tests", () => {
  const schema = createEnvSchema()

  expect(schema.safeParse({}).success).toBe(false)
  expect(schema.safeParse(baseEnv).success).toBe(true)
})

test("test defaults only apply when explicitly enabled", () => {
  const schema = createEnvSchema({ allowTestDefaults: true })

  expect(schema.safeParse({}).success).toBe(true)
})

test("CORS_ORIGIN defaults to no cross-origin access", () => {
  const parsed = createEnvSchema().safeParse(baseEnv)

  expect(parsed.success).toBe(true)
  expect(parsed.data?.CORS_ORIGIN).toBe("")
})

test("CORS_ORIGIN rejects the wildcard because credentials are enabled", () => {
  const parsed = createEnvSchema().safeParse({ ...baseEnv, CORS_ORIGIN: "*" })

  expect(parsed.success).toBe(false)
})

test("CORS_ORIGIN accepts a comma-separated list of origins", () => {
  const parsed = createEnvSchema().safeParse({
    ...baseEnv,
    CORS_ORIGIN: "http://localhost:5173, http://admin.local:3000",
  })

  expect(parsed.success).toBe(true)
})

test("COOKIE_SAMESITE defaults to lax and rejects unknown values", () => {
  const schema = createEnvSchema()

  expect(schema.parse(baseEnv).COOKIE_SAMESITE).toBe("lax")
  expect(schema.safeParse({ ...baseEnv, COOKIE_SAMESITE: "bogus" }).success).toBe(false)
})

test("TRUST_PROXY defaults to false and only accepts true/false", () => {
  const schema = createEnvSchema()

  expect(schema.parse(baseEnv).TRUST_PROXY).toBe("false")
  expect(schema.parse({ ...baseEnv, TRUST_PROXY: "true" }).TRUST_PROXY).toBe("true")
  expect(schema.safeParse({ ...baseEnv, TRUST_PROXY: "1" }).success).toBe(false)
})
