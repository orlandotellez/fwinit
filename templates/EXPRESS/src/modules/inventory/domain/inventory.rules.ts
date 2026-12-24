// Reglas de dominio de inventario.
import { BadRequestError, ConflictError } from "../../../core/errors/AppError.ts"
import type { MovementType } from "./inventory.entities.ts"

export function computeNewStock(currentStock: number, type: MovementType, quantity: number): number {
  if (type === "entrada") {
    if (quantity <= 0) {
      throw new BadRequestError("Quantity must be greater than zero")
    }
    return currentStock + quantity
  }
  if (type === "salida") {
    if (quantity <= 0) {
      throw new BadRequestError("Quantity must be greater than zero")
    }
    if (quantity > currentStock) {
      throw new ConflictError("Insufficient stock")
    }
    return currentStock - quantity
  }
  if (quantity < 0) {
    throw new BadRequestError("Adjustment quantity must not be negative")
  }
  return quantity
}
