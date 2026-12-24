// DTOs zod del módulo de inventario: validación y normalización de entrada.
import { z } from "zod"

export const CreateMovementDtoSchema = z
  .object({
    product_id: z.string().uuid("Invalid product id"),
    type: z.enum(["entrada", "salida", "ajuste"]),
    quantity: z.number().int().refine((q) => q !== 0, "Quantity must not be zero"),
    unit_cost: z.number().nonnegative().optional(),
    note: z.string().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.type === "ajuste" && value.quantity < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["quantity"],
        message: "Adjustment quantity must not be negative",
      })
    }
    if (value.type !== "ajuste" && value.quantity <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["quantity"],
        message: "Quantity must be greater than zero",
      })
    }
  })

export const MovementQuerySchema = z.object({
  product_id: z.string().uuid().optional(),
  type: z.enum(["entrada", "salida", "ajuste"]).optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(50),
})

export type CreateMovementDto = z.infer<typeof CreateMovementDtoSchema>
