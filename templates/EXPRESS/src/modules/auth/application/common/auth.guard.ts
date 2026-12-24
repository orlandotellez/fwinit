// Guards de autenticación y autorización: validan el token, el usuario activo y el rol.
import type { NextFunction, Request, Response } from "express"
import { ForbiddenError, UnauthorizedError } from "../../../../core/errors/AppError.ts"
import type { IAuthRepository } from "../../domain/auth.interface.ts"
import { AuthRepository } from "../../infrastructure/auth.drizzle.repository.ts"
import { verifyAccessToken } from "./token.utils.ts"

export function getAuthResultFromRequest(request: Request) {
  const cookieToken = request.cookies?.access_token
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
  return async function authGuard(request: Request, _response: Response, next: NextFunction) {
    const payload = getAuthResultFromRequest(request)
    if (!payload) {
      next(new UnauthorizedError("Authentication required"))
      return
    }
    try {
      const user = await repository.findUserById(payload.userId)
      if (!user || user.deleted_at || !user.is_active) {
        next(new UnauthorizedError("Authentication required"))
        return
      }
      request.userId = user.id
      request.userEmail = user.email
      request.userRole = user.role.name
      next()
    } catch (error) {
      next(error)
    }
  }
}

export const authGuard = createAuthGuard(AuthRepository)

export function adminGuard(request: Request, _response: Response, next: NextFunction) {
  if (request.userRole !== "admin") {
    next(new ForbiddenError("Admin access required"))
    return
  }
  next()
}
