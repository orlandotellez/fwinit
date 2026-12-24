// Tests de los mappers de productos.
import { expect, test } from "vitest"
import { mapProductToResponse } from "../../application/common/products.mappers.ts"
import type { IProductEntity } from "../../domain/products.entities.ts"

function makeProduct(overrides: Partial<IProductEntity> = {}): IProductEntity {
  return {
    id: "p1",
    barcode: null,
    name: "Product",
    price: 10,
    cost: 0,
    stock: 0,
    low_stock_threshold: 5,
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
    deleted_at: null,
    ...overrides,
  }
}

test("mapProductToResponse keeps a zero cost as zero, not null", () => {
  const response = mapProductToResponse(makeProduct({ cost: 0 }))

  expect(response.cost).toBe(0)
})

test("mapProductToResponse maps null cost to null", () => {
  const response = mapProductToResponse(makeProduct({ cost: null }))

  expect(response.cost).toBeNull()
})
