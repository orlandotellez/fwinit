// Tests del servicio de aplicación de inventario.
import { test } from "vitest"
import assert from "node:assert/strict"
import { createInventoryService } from "../../application/inventory.service.ts"
import type { IInventoryMovementEntity } from "../../domain/inventory.entities.ts"

function makeMovement(overrides: Partial<IInventoryMovementEntity> = {}): IInventoryMovementEntity {
  return {
    id: "m1",
    product_id: "p1",
    product: { id: "p1", name: "Coca-Cola 500ml", barcode: "7790000000011" },
    user_id: "u1",
    user: { id: "u1", name: "Admin", email: "admin@example.com" },
    type: "entrada",
    quantity: 10,
    unit_cost: null,
    note: null,
    created_at: new Date(),
    ...overrides,
  }
}

const makeFakeInventoryRepository = (overrides: Record<string, unknown> = {}) => ({
  listMovements: async () => ({ movements: [makeMovement()], total: 1, page: 1, limit: 50 }),
  createMovement: async (_data: unknown, _userId: string) => makeMovement({ id: "m9" }),
  findLowStockProducts: async () => [],
  ...overrides,
})

test("createMovement delegates the atomic stock update to the repository and maps the result", async () => {
  let receivedData: unknown
  let receivedUserId: string | undefined
  const repository = makeFakeInventoryRepository({
    createMovement: async (data: unknown, userId: string) => {
      receivedData = data
      receivedUserId = userId
      return makeMovement({ id: "m9" })
    },
  })
  const service = createInventoryService(repository)

  const data = { product_id: "p1", type: "entrada" as const, quantity: 10 }
  const result = await service.createMovement(data, "u1")

  assert.deepEqual(receivedData, data)
  assert.equal(receivedUserId, "u1")
  assert.equal(result.id, "m9")
})

test("createMovement propagates repository errors", async () => {
  const error = new Error("Insufficient stock")
  const repository = makeFakeInventoryRepository({
    createMovement: async () => {
      throw error
    },
  })
  const service = createInventoryService(repository)

  await assert.rejects(
    () => service.createMovement({ product_id: "p1", type: "salida", quantity: 10 }, "u1"),
    error,
  )
})

test("lowStock returns the products under their threshold", async () => {
  const lowStockProducts = [
    { id: "p3", name: "Agua 600ml", stock: 3, low_stock_threshold: 5 },
  ]
  const repository = makeFakeInventoryRepository({
    findLowStockProducts: async () => lowStockProducts,
  })
  const service = createInventoryService(repository)

  const result = await service.lowStock()

  assert.equal(result.length, 1)
  assert.equal(result[0]?.stock, 3)
})
