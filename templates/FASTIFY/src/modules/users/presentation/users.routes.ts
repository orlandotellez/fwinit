// Rutas HTTP del módulo de usuarios y guards aplicados.
import type { FastifyInstance, FastifyPluginOptions } from "fastify"
import { validateIdParams } from "@/core/validation/schemas"
import { usersController } from "./users.controller"
import { adminGuard, authGuard } from "@/modules/auth/application/common/auth.guard"

export const usersRoutes = async (fastify: FastifyInstance, _opts: FastifyPluginOptions) => {
  fastify.get("/", { preHandler: [authGuard, adminGuard] }, usersController.list)
  fastify.get("/:id", { preValidation: validateIdParams, preHandler: [authGuard, adminGuard] }, usersController.getById)
  fastify.post("/", { preHandler: [authGuard, adminGuard] }, usersController.create)
  fastify.put("/:id", { preValidation: validateIdParams, preHandler: [authGuard, adminGuard] }, usersController.update)
  fastify.patch("/:id/active", { preValidation: validateIdParams, preHandler: [authGuard, adminGuard] }, usersController.toggleActive)
  fastify.delete("/:id", { preValidation: validateIdParams, preHandler: [authGuard, adminGuard] }, usersController.delete)
}
