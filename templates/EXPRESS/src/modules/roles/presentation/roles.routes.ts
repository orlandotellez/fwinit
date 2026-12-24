// Rutas HTTP del módulo de roles y guards aplicados.
import { Router } from "express"
import { validateIdParams } from "../../../core/validation/schemas.ts"
import { rolesController } from "./roles.controller.ts"
import { adminGuard, authGuard } from "../../auth/application/common/auth.guard.ts"

export const rolesRoutes = Router()

rolesRoutes.get("/", authGuard, adminGuard, rolesController.list)
rolesRoutes.get("/:id", validateIdParams, authGuard, adminGuard, rolesController.getById)
rolesRoutes.post("/", authGuard, adminGuard, rolesController.create)
rolesRoutes.put("/:id", validateIdParams, authGuard, adminGuard, rolesController.update)
rolesRoutes.delete("/:id", validateIdParams, authGuard, adminGuard, rolesController.delete)
