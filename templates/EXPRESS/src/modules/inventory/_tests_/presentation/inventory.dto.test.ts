// Tests de validación de DTOs de inventario.
import { expect, test } from "vitest"
import { CreateMovementDtoSchema } from "../../presentation/inventory.dto.ts"

const productId = "00000000-0000-4000-8000-000000000001"

test("entrada accepts a positive quantity", () => {
  expect(CreateMovementDtoSchema.safeParse({ product_id: productId, type: "entrada", quantity: 5 }).success).toBe(true)
})

test("entrada rejects a negative quantity", () => {
  expect(CreateMovementDtoSchema.safeParse({ product_id: productId, type: "entrada", quantity: -5 }).success).toBe(false)
})

test("salida rejects a negative quantity", () => {
  expect(CreateMovementDtoSchema.safeParse({ product_id: productId, type: "salida", quantity: -5 }).success).toBe(false)
})

test("ajuste rejects a negative quantity", () => {
  expect(CreateMovementDtoSchema.safeParse({ product_id: productId, type: "ajuste", quantity: -5 }).success).toBe(false)
})

test("ajuste accepts a zero-free positive quantity", () => {
  expect(CreateMovementDtoSchema.safeParse({ product_id: productId, type: "ajuste", quantity: 7 }).success).toBe(true)
})
