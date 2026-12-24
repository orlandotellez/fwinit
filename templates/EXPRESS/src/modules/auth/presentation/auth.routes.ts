// Rutas HTTP del módulo de autenticación y guards aplicados.
import { Router } from "express"
import { rateLimit } from "express-rate-limit"
import { authController } from "./auth.controller.ts"
import { authGuard } from "../application/common/auth.guard.ts"

export const authRoutes = Router()

const loginRateLimiter = rateLimit({
  windowMs: 60_000,
  limit: 5,
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({ code: "TOO_MANY_REQUESTS", message: "Too many login attempts, please try again later." })
  },
})

authRoutes.post("/login", loginRateLimiter, authController.login)
authRoutes.post("/refresh", authController.refresh)
authRoutes.post("/logout", authController.logout)
authRoutes.get("/me", authGuard, authController.me)
