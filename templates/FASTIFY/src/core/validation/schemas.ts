// Esquemas compartidos de validación (id de path) y middleware de validación.
import type { FastifyRequest } from "fastify"
import { z } from "zod"

export const IdParamsSchema = z.object({
  id: z.string().uuid("Invalid id"),
})

export type IdParams = z.infer<typeof IdParamsSchema>

export async function validateIdParams(request: FastifyRequest) {
  IdParamsSchema.parse(request.params)
}
