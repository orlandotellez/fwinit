// Guards de autenticación y autorización: validan el token, el usuario activo y el rol.
import type { FastifyReply, FastifyRequest } from "fastify"
import { UnauthorizedError, ForbiddenError } from "@/core/errors/AppError"
import type { IAuthRepository } from "../../domain/auth.interface"
import { AuthRepository } from "../../infrastructure/auth.drizzle.repository"
import { verifyAccessToken } from "./token.utils"

export function getAuthResultFromRequest(request: FastifyRequest) {
  const cookieToken = request.cookies.access_token
  const authHeader = request.headers.authorization
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : undefined
  const token = cookieToken ?? bearerToken
  if (!token) {
    return null
  }
  try {
    return verifyAccessToken(token)
  } catch {
    return null
  }
}

export function createAuthGuard(repository: Pick<IAuthRepository, "findUserById">) {
  return async function authGuard(request: FastifyRequest, _reply: FastifyReply) {
    const payload = getAuthResultFromRequest(request)
    if (!payload) {
      throw new UnauthorizedError("Authentication required")
    }
    const user = await repository.findUserById(payload.userId)
    if (!user || user.deleted_at || !user.is_active) {
      throw new UnauthorizedError("Authentication required")
    }
    request.userId = user.id
    request.userEmail = user.email
    request.userRole = user.role.name
  }
}

export const authGuard = createAuthGuard(AuthRepository)

export async function adminGuard(request: FastifyRequest, _reply: FastifyReply) {
  if (request.userRole !== "admin") {
    throw new ForbiddenError("Admin access required")
  }
}
