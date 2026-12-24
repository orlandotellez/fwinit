// Rutas HTTP del módulo de servicios y guards aplicados.
import type { FastifyInstance, FastifyPluginOptions } from "fastify"
import { validateIdParams } from "@/core/validation/schemas"
import { servicesController } from "./services.controller"
import { authGuard } from "@/modules/auth/application/common/auth.guard"

export const servicesRoutes = async (fastify: FastifyInstance, _opts: FastifyPluginOptions) => {
  fastify.get("/", { preHandler: [authGuard] }, servicesController.list)
  fastify.get("/:id", { preValidation: validateIdParams, preHandler: [authGuard] }, servicesController.getById)
  fastify.post("/", { preHandler: [authGuard] }, servicesController.create)
  fastify.put("/:id", { preValidation: validateIdParams, preHandler: [authGuard] }, servicesController.update)
  fastify.delete("/:id", { preValidation: validateIdParams, preHandler: [authGuard] }, servicesController.delete)
}
