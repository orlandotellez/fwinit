// Controller HTTP del módulo de productos: valida la request y llama al servicio.
import type { Request, Response } from "express"
import { IdParamsSchema } from "../../../core/validation/schemas.ts"
import { createProductService } from "../application/products.service.ts"
import { ProductRepository } from "../infrastructure/products.drizzle.repository.ts"
import { CreateProductDtoSchema, ProductQuerySchema, UpdateProductDtoSchema } from "./products.dto.ts"

const productService = createProductService(ProductRepository)

export const productsController = {
  async list(request: Request, response: Response) {
    const query = ProductQuerySchema.parse(request.query)
    const result = await productService.list({
      ...query,
      active: query.active === undefined ? undefined : query.active === "true",
    })
    return response.status(200).json(result)
  },

  async getById(request: Request, response: Response) {
    const { id } = IdParamsSchema.parse(request.params)
    const result = await productService.getById(id)
    return response.status(200).json(result)
  },

  async create(request: Request, response: Response) {
    const body = CreateProductDtoSchema.parse(request.body)
    const result = await productService.create(body)
    return response.status(201).json(result)
  },

  async update(request: Request, response: Response) {
    const { id } = IdParamsSchema.parse(request.params)
    const body = UpdateProductDtoSchema.parse(request.body)
    const result = await productService.update(id, body)
    return response.status(200).json(result)
  },

  async delete(request: Request, response: Response) {
    const { id } = IdParamsSchema.parse(request.params)
    await productService.delete(id)
    return response.status(200).json({ message: "Product deleted successfully" })
  },
}
