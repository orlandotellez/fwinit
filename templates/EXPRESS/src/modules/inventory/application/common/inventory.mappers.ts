// Mappers de respuesta del módulo de inventario.
import type { IInventoryMovementEntity } from "../../domain/inventory.entities.ts"
import type { IInventoryMovementResponse } from "../../domain/inventory.types.ts"

export function mapMovementToResponse(movement: IInventoryMovementEntity): IInventoryMovementResponse {
  return {
    id: movement.id,
    product_id: movement.product_id,
    product: movement.product,
    user_id: movement.user_id,
    user: movement.user,
    type: movement.type,
    quantity: movement.quantity,
    unit_cost: movement.unit_cost === null ? null : Number(movement.unit_cost),
    note: movement.note ?? null,
    created_at: movement.created_at,
  }
}
