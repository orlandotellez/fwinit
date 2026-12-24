// Test de integración contra Postgres real del bloqueo de stock en movimientos concurrentes.
import "dotenv/config"
import { randomUUID } from "node:crypto"
import { afterAll, beforeAll, describe, expect, test } from "vitest"
import { eq, sql } from "drizzle-orm"
import { ConflictError } from "../../core/errors/AppError.ts"
import { resetDatabase } from "./setup-db.ts"

const testDatabaseUrl = process.env.TEST_DATABASE_URL
const describeDb = testDatabaseUrl ? describe : describe.skip

describeDb("inventory repository against Postgres", () => {
  let db!: typeof import("../../db/index.ts").db
  let schema!: typeof import("../../db/schema/index.ts")
  let InventoryRepository!: typeof import("../../modules/inventory/infrastructure/inventory.drizzle.repository.ts").InventoryRepository
  let userId = ""

  beforeAll(async () => {
    process.env.DATABASE_URL = testDatabaseUrl
    await resetDatabase(testDatabaseUrl!)
    ;({ db } = await import("../../db/index.ts"))
    schema = await import("../../db/schema/index.ts")
    ;({ InventoryRepository } = await import("../../modules/inventory/infrastructure/inventory.drizzle.repository.ts"))

    const roleId = randomUUID()
    userId = randomUUID()
    await db.insert(schema.role).values({ id: roleId, name: "staff" })
    await db.insert(schema.user).values({
      id: userId,
      name: "Staff",
      email: "staff@example.com",
      passwordHash: "hashed",
      roleId,
    })
  })

  afterAll(async () => {
    await db?.$client.end()
  })

  test("concurrent salidas serialize with the row lock and never oversell", async () => {
    const productId = randomUUID()
    await db.insert(schema.product).values({
      id: productId,
      name: "Concurrent product",
      price: "10.00",
      stock: 50,
    })

    const results = await Promise.allSettled([
      InventoryRepository.createMovement({ product_id: productId, type: "salida", quantity: 30 }, userId),
      InventoryRepository.createMovement({ product_id: productId, type: "salida", quantity: 30 }, userId),
    ])

    const fulfilled = results.filter((result) => result.status === "fulfilled")
    const rejected = results.filter((result): result is PromiseRejectedResult => result.status === "rejected")
    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    expect(rejected[0]?.reason).toBeInstanceOf(ConflictError)

    const [productRow] = await db.select().from(schema.product).where(eq(schema.product.id, productId))
    expect(productRow?.stock).toBe(20)

    const [movementCount] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(schema.inventoryMovement)
      .where(eq(schema.inventoryMovement.productId, productId))
    expect(movementCount?.total).toBe(1)
  })

  test("rejects movements for an inactive product without touching stock", async () => {
    const productId = randomUUID()
    await db.insert(schema.product).values({
      id: productId,
      name: "Inactive product",
      price: "5.00",
      stock: 10,
      active: false,
    })

    await expect(
      InventoryRepository.createMovement({ product_id: productId, type: "entrada", quantity: 5 }, userId),
    ).rejects.toBeInstanceOf(ConflictError)

    const [productRow] = await db.select().from(schema.product).where(eq(schema.product.id, productId))
    expect(productRow?.stock).toBe(10)
  })
})
