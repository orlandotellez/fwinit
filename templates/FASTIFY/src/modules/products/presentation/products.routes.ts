// Rutas HTTP del módulo de productos y guards aplicados.
import type { FastifyInstance, FastifyPluginOptions } from "fastify"
import { validateIdParams } from "@/core/validation/schemas"
import { productsController } from "./products.controller"
import { authGuard } from "@/modules/auth/application/common/auth.guard"

export const productsRoutes = async (fastify: FastifyInstance, _opts: FastifyPluginOptions) => {
  fastify.get("/", { preHandler: [authGuard] }, productsController.list)
  fastify.get("/:id", { preValidation: validateIdParams, preHandler: [authGuard] }, productsController.getById)
  fastify.post("/", { preHandler: [authGuard] }, productsController.create)
  fastify.put("/:id", { preValidation: validateIdParams, preHandler: [authGuard] }, productsController.update)
  fastify.delete("/:id", { preValidation: validateIdParams, preHandler: [authGuard] }, productsController.delete)
}
