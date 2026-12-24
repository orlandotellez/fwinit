// Controller HTTP del módulo de autenticación: valida la request y llama al servicio.
import type { Request, Response } from "express"
import { createAuthService } from "../application/auth.service.ts"
import { AuthRepository } from "../infrastructure/auth.drizzle.repository.ts"
import { LoginDtoSchema, RefreshTokenDtoSchema } from "./auth.dto.ts"
import { clearAuthCookies, setAuthCookies } from "../application/common/cookie.utils.ts"

type AuthService = ReturnType<typeof createAuthService>

function getRefreshTokenFromRequest(request: Request): string | undefined {
  const body = RefreshTokenDtoSchema.parse(request.body ?? {})
  return request.cookies?.refresh_token ?? body.refresh_token
}

export function createAuthController(authService: AuthService) {
  return {
    async login(request: Request, response: Response) {
      const body = LoginDtoSchema.parse(request.body)
      const result = await authService.login(body.email, body.password)
      setAuthCookies(response, result.accessToken, result.refreshToken)
      return response.status(200).json({ user: result.user })
    },

    async refresh(request: Request, response: Response) {
      const refreshToken = getRefreshTokenFromRequest(request)
      const result = await authService.refresh(refreshToken ?? "")
      setAuthCookies(response, result.accessToken, result.refreshToken)
      return response.status(200).json({ accessToken: result.accessToken })
    },

    async logout(request: Request, response: Response) {
      const refreshToken = getRefreshTokenFromRequest(request)
      await authService.logout(refreshToken)
      clearAuthCookies(response)
      return response.status(200).json({ message: "Logged out successfully" })
    },

    async me(request: Request, response: Response) {
      const result = await authService.me(request.userId)
      return response.status(200).json(result)
    },
  }
}

const authService = createAuthService(AuthRepository)

export const authController = createAuthController(authService)
