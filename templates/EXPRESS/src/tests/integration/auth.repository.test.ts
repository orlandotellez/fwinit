// Test de integración contra Postgres real de sesiones y rotación de refresh tokens.
import "dotenv/config"
import { randomUUID } from "node:crypto"
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest"
import { UnauthorizedError } from "../../core/errors/AppError.ts"
import { hashPassword, hashToken } from "../../modules/auth/application/common/crypto.utils.ts"
import { resetDatabase } from "./setup-db.ts"

const testDatabaseUrl = process.env.TEST_DATABASE_URL
const describeDb = testDatabaseUrl ? describe : describe.skip

describeDb("auth sessions against Postgres", () => {
  let db!: typeof import("../../db/index.ts").db
  let schema!: typeof import("../../db/schema/index.ts")
  let service!: ReturnType<typeof import("../../modules/auth/application/auth.service.ts").createAuthService>
  const password = "password123"

  beforeAll(async () => {
    process.env.DATABASE_URL = testDatabaseUrl
    await resetDatabase(testDatabaseUrl!)
    ;({ db } = await import("../../db/index.ts"))
    schema = await import("../../db/schema/index.ts")
    const { AuthRepository } = await import("../../modules/auth/infrastructure/auth.drizzle.repository.ts")
    const { createAuthService } = await import("../../modules/auth/application/auth.service.ts")
    service = createAuthService(AuthRepository)

    const roleId = randomUUID()
    await db.insert(schema.role).values({ id: roleId, name: "admin" })
    await db.insert(schema.user).values({
      id: randomUUID(),
      name: "Admin",
      email: "admin@example.com",
      passwordHash: await hashPassword(password),
      roleId,
    })
  })

  beforeEach(async () => {
    await db.delete(schema.session)
  })

  afterAll(async () => {
    await db?.$client.end()
  })

  test("login stores only the refresh token hash and normalizes the email", async () => {
    const result = await service.login("  ADMIN@Example.COM ", password)
    const sessions = await db.select().from(schema.session)

    expect(sessions).toHaveLength(1)
    expect(sessions[0]?.refreshToken).toBe(hashToken(result.refreshToken))
    expect(sessions[0]?.refreshToken).not.toBe(result.refreshToken)
  })

  test("refresh rotates the session and the old token cannot be reused", async () => {
    const login = await service.login("admin@example.com", password)
    const refreshed = await service.refresh(login.refreshToken)

    expect(refreshed.refreshToken).not.toBe(login.refreshToken)
    const sessions = await db.select().from(schema.session)
    expect(sessions).toHaveLength(1)
    expect(sessions[0]?.refreshToken).toBe(hashToken(refreshed.refreshToken))
    await expect(service.refresh(login.refreshToken)).rejects.toBeInstanceOf(UnauthorizedError)
  })

  test("concurrent refreshes of the same token let only one request rotate it", async () => {
    const login = await service.login("admin@example.com", password)

    const results = await Promise.allSettled([
      service.refresh(login.refreshToken),
      service.refresh(login.refreshToken),
    ])

    const fulfilled = results.filter(
      (result): result is PromiseFulfilledResult<{ accessToken: string; refreshToken: string }> =>
        result.status === "fulfilled",
    )
    const rejected = results.filter((result): result is PromiseRejectedResult => result.status === "rejected")
    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    expect(rejected[0]?.reason).toBeInstanceOf(UnauthorizedError)

    const sessions = await db.select().from(schema.session)
    expect(sessions).toHaveLength(1)
    expect(sessions[0]?.refreshToken).toBe(hashToken(fulfilled[0]!.value.refreshToken))
  })
})
