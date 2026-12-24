// DTOs zod del módulo de autenticación: validación y normalización de entrada.
import { z } from "zod"

export const LoginDtoSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email format"),
  password: z.string().min(1, "Password is required"),
})

export const RefreshTokenDtoSchema = z.object({
  refresh_token: z.string().min(1, "Refresh token is required").optional(),
})

export type LoginDto = z.infer<typeof LoginDtoSchema>
export type RefreshTokenDto = z.infer<typeof RefreshTokenDtoSchema>
