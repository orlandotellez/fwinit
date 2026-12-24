// Rutas HTTP del módulo de servicios y guards aplicados.
import { Router } from "express"
import { validateIdParams } from "../../../core/validation/schemas.ts"
import { servicesController } from "./services.controller.ts"
import { authGuard } from "../../auth/application/common/auth.guard.ts"

export const servicesRoutes = Router()

servicesRoutes.get("/", authGuard, servicesController.list)
servicesRoutes.get("/:id", validateIdParams, authGuard, servicesController.getById)
servicesRoutes.post("/", authGuard, servicesController.create)
servicesRoutes.put("/:id", validateIdParams, authGuard, servicesController.update)
servicesRoutes.delete("/:id", validateIdParams, authGuard, servicesController.delete)
