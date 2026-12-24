// Tests de las reglas de dominio de inventario.
import { expect, test } from "vitest"
import { BadRequestError, ConflictError } from "../../../../core/errors/AppError.ts"
import { computeNewStock } from "../../domain/inventory.rules.ts"

test("entrada adds the quantity to the current stock", () => {
  expect(computeNewStock(50, "entrada", 10)).toBe(60)
})

test("salida subtracts the quantity from the current stock", () => {
  expect(computeNewStock(50, "salida", 10)).toBe(40)
})

test("salida throws ConflictError when stock is insufficient", () => {
  expect(() => computeNewStock(5, "salida", 10)).toThrow(ConflictError)
})

test("ajuste sets the stock to the quantity", () => {
  expect(computeNewStock(50, "ajuste", 7)).toBe(7)
})

test("ajuste rejects a negative quantity", () => {
  expect(() => computeNewStock(50, "ajuste", -3)).toThrow(BadRequestError)
})

test("entrada rejects a negative quantity", () => {
  expect(() => computeNewStock(50, "entrada", -3)).toThrow(BadRequestError)
})

test("salida rejects a negative quantity", () => {
  expect(() => computeNewStock(50, "salida", -3)).toThrow(BadRequestError)
})
