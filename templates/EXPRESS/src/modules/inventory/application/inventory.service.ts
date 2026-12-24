// Servicio de aplicación de inventario: reglas y orquestación de casos de uso.
import type { CreateMovementData } from "../domain/inventory.entities.ts"
import type { IInventoryMovementListResponse, IInventoryMovementResponse, ILowStockProduct } from "../domain/inventory.types.ts"
import type { IInventoryRepository } from "../domain/inventory.interface.ts"
import { mapMovementToResponse } from "./common/inventory.mappers.ts"

export const createInventoryService = (repository: IInventoryRepository) => ({
  async listMovements(params?: { product_id?: string; type?: "entrada" | "salida" | "ajuste"; page?: number; limit?: number }): Promise<IInventoryMovementListResponse> {
    const result = await repository.listMovements(params)
    return {
      movements: result.movements.map(mapMovementToResponse),
      total: result.total,
      page: result.page,
      limit: result.limit,
    }
  },

  async createMovement(data: CreateMovementData, userId: string): Promise<IInventoryMovementResponse> {
    const movement = await repository.createMovement(data, userId)
    return mapMovementToResponse(movement)
  },

  async lowStock(): Promise<ILowStockProduct[]> {
    return repository.findLowStockProducts()
  },
})
