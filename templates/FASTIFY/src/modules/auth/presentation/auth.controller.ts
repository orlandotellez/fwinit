// Controller HTTP del módulo de autenticación: valida la request y llama al servicio.
import type { FastifyReply, FastifyRequest } from "fastify"
import { createAuthService } from "../application/auth.service"
import { AuthRepository } from "../infrastructure/auth.drizzle.repository"
import { LoginDtoSchema, RefreshTokenDtoSchema } from "./auth.dto"
import { clearAuthCookies, setAuthCookies } from "../application/common/cookie.utils"

type AuthService = ReturnType<typeof createAuthService>

function getRefreshTokenFromRequest(request: FastifyRequest): string | undefined {
  const body = RefreshTokenDtoSchema.parse(request.body ?? {})
  return request.cookies?.refresh_token ?? body.refresh_token
}

export function createAuthController(authService: AuthService) {
  return {
    async login(request: FastifyRequest, reply: FastifyReply) {
      const body = LoginDtoSchema.parse(request.body)
      const result = await authService.login(body.email, body.password)
      setAuthCookies(reply, result.accessToken, result.refreshToken)
      return reply.status(200).send({ user: result.user })
    },

    async refresh(request: FastifyRequest, reply: FastifyReply) {
      const refreshToken = getRefreshTokenFromRequest(request)
      const result = await authService.refresh(refreshToken ?? "")
      setAuthCookies(reply, result.accessToken, result.refreshToken)
      return reply.status(200).send({ accessToken: result.accessToken })
    },

    async logout(request: FastifyRequest, reply: FastifyReply) {
      const refreshToken = getRefreshTokenFromRequest(request)
      await authService.logout(refreshToken)
      clearAuthCookies(reply)
      return reply.status(200).send({ message: "Logged out successfully" })
    },

    async me(request: FastifyRequest, reply: FastifyReply) {
      const result = await authService.me(request.userId)
      return reply.status(200).send(result)
    },
  }
}

const authService = createAuthService(AuthRepository)

export const authController = createAuthController(authService)
