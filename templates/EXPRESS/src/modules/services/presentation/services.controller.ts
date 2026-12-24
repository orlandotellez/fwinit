// Controller HTTP del módulo de servicios: valida la request y llama al servicio.
import type { Request, Response } from "express"
import { IdParamsSchema } from "../../../core/validation/schemas.ts"
import { createServiceService } from "../application/services.service.ts"
import { ServiceRepository } from "../infrastructure/services.drizzle.repository.ts"
import { CreateServiceDtoSchema, ServiceQuerySchema, UpdateServiceDtoSchema } from "./services.dto.ts"

const serviceService = createServiceService(ServiceRepository)

export const servicesController = {
  async list(request: Request, response: Response) {
    const query = ServiceQuerySchema.parse(request.query)
    const result = await serviceService.list({
      ...query,
      active: query.active === undefined ? undefined : query.active === "true",
    })
    return response.status(200).json(result)
  },

  async getById(request: Request, response: Response) {
    const { id } = IdParamsSchema.parse(request.params)
    const result = await serviceService.getById(id)
    return response.status(200).json(result)
  },

  async create(request: Request, response: Response) {
    const body = CreateServiceDtoSchema.parse(request.body)
    const result = await serviceService.create(body)
    return response.status(201).json(result)
  },

  async update(request: Request, response: Response) {
    const { id } = IdParamsSchema.parse(request.params)
    const body = UpdateServiceDtoSchema.parse(request.body)
    const result = await serviceService.update(id, body)
    return response.status(200).json(result)
  },

  async delete(request: Request, response: Response) {
    const { id } = IdParamsSchema.parse(request.params)
    await serviceService.delete(id)
    return response.status(200).json({ message: "Service deleted successfully" })
  },
}
