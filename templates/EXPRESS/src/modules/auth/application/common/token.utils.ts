// Firma, verificación y expiración de JWT de acceso y refresh.
import { randomUUID } from "node:crypto"
import jwt from "jsonwebtoken"
import { env } from "../../../../config/env.ts"
import type { AuthTokenPayload, RefreshTokenPayload } from "../../../../types/auth.ts"

export function generateAccessToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"] })
}

export function generateRefreshToken(payload: RefreshTokenPayload): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions["expiresIn"],
    jwtid: randomUUID(),
  })
}

export function verifyAccessToken(token: string): AuthTokenPayload {
  return jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as RefreshTokenPayload
}

export function getTokenExpiresAt(token: string): Date {
  const decoded = jwt.decode(token)
  if (!decoded || typeof decoded !== "object" || typeof decoded.exp !== "number") {
    throw new Error("Token has no expiration")
  }
  return new Date(decoded.exp * 1000)
}
