// Tests de los mappers de inventario.
import { expect, test } from "vitest"
import { mapMovementToResponse } from "../../application/common/inventory.mappers.ts"
import type { IInventoryMovementEntity } from "../../domain/inventory.entities.ts"

function makeMovement(overrides: Partial<IInventoryMovementEntity> = {}): IInventoryMovementEntity {
  return {
    id: "m1",
    product_id: "p1",
    product: { id: "p1", name: "Product", barcode: null },
    user_id: "u1",
    user: { id: "u1", name: "Admin", email: "admin@example.com" },
    type: "entrada",
    quantity: 1,
    unit_cost: 0,
    note: null,
    created_at: new Date(),
    ...overrides,
  }
}

test("mapMovementToResponse keeps a zero unit_cost as zero, not null", () => {
  const response = mapMovementToResponse(makeMovement({ unit_cost: 0 }))

  expect(response.unit_cost).toBe(0)
})

test("mapMovementToResponse maps null unit_cost to null", () => {
  const response = mapMovementToResponse(makeMovement({ unit_cost: null }))

  expect(response.unit_cost).toBeNull()
})
