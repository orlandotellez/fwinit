// Esquemas compartidos de validación (id de path) y middleware de validación.
import type { NextFunction, Request, Response } from "express"
import { z } from "zod"

export const IdParamsSchema = z.object({
  id: z.string().uuid("Invalid id"),
})

export type IdParams = z.infer<typeof IdParamsSchema>

export function validateIdParams(request: Request, _response: Response, next: NextFunction) {
  try {
    IdParamsSchema.parse(request.params)
    next()
  } catch (error) {
    next(error)
  }
}
