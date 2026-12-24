// Contrato del repositorio del dominio de inventario.
import type { CreateMovementData, IInventoryMovementEntity, MovementType } from "./inventory.entities.ts"
import type { ILowStockProduct } from "./inventory.types.ts"

export interface IListMovementsParams {
  product_id?: string
  type?: MovementType
  page?: number
  limit?: number
}

export interface IListMovementsResult {
  movements: IInventoryMovementEntity[]
  total: number
  page: number
  limit: number
}

export interface IInventoryRepository {
  listMovements(params?: IListMovementsParams): Promise<IListMovementsResult>
  createMovement(data: CreateMovementData, userId: string): Promise<IInventoryMovementEntity>
  findLowStockProducts(): Promise<ILowStockProduct[]>
}
