import { z } from "zod"

export const IdParamsSchema = z.object({
  id: z.string().uuid("Invalid id"),
})

export type IdParams = z.infer<typeof IdParamsSchema>
