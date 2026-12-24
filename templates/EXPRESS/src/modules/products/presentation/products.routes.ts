// Rutas HTTP del módulo de productos y guards aplicados.
import { Router } from "express"
import { validateIdParams } from "../../../core/validation/schemas.ts"
import { productsController } from "./products.controller.ts"
import { authGuard } from "../../auth/application/common/auth.guard.ts"

export const productsRoutes = Router()

productsRoutes.get("/", authGuard, productsController.list)
productsRoutes.get("/:id", validateIdParams, authGuard, productsController.getById)
productsRoutes.post("/", authGuard, productsController.create)
productsRoutes.put("/:id", validateIdParams, authGuard, productsController.update)
productsRoutes.delete("/:id", validateIdParams, authGuard, productsController.delete)
