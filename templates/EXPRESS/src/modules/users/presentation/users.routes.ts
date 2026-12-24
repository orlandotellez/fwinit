// Rutas HTTP del módulo de usuarios y guards aplicados.
import { Router } from "express"
import { validateIdParams } from "../../../core/validation/schemas.ts"
import { usersController } from "./users.controller.ts"
import { adminGuard, authGuard } from "../../auth/application/common/auth.guard.ts"

export const usersRoutes = Router()

usersRoutes.get("/", authGuard, adminGuard, usersController.list)
usersRoutes.get("/:id", validateIdParams, authGuard, adminGuard, usersController.getById)
usersRoutes.post("/", authGuard, adminGuard, usersController.create)
usersRoutes.put("/:id", validateIdParams, authGuard, adminGuard, usersController.update)
usersRoutes.patch("/:id/active", validateIdParams, authGuard, adminGuard, usersController.toggleActive)
usersRoutes.delete("/:id", validateIdParams, authGuard, adminGuard, usersController.delete)
