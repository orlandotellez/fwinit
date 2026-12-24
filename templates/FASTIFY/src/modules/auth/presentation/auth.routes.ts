// Rutas HTTP del módulo de autenticación y guards aplicados.
import type { FastifyInstance, FastifyPluginOptions } from "fastify"
import { authController } from "./auth.controller"
import { authGuard } from "../application/common/auth.guard"

export const authRoutes = async (fastify: FastifyInstance, _opts: FastifyPluginOptions) => {
  fastify.post(
    "/login",
    { config: { rateLimit: { max: 5, timeWindow: "1 minute" } } },
    authController.login,
  )
  fastify.post("/refresh", authController.refresh)
  fastify.post("/logout", authController.logout)
  fastify.get("/me", { preHandler: [authGuard] }, authController.me)
}