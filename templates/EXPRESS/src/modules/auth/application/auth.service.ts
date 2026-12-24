// Servicio de aplicación de autenticación: reglas y orquestación de casos de uso.
import { UnauthorizedError } from "../../../core/errors/AppError.ts"
import { normalizeEmail } from "../../../core/validation/normalize.ts"
import type { IAuthRepository } from "../domain/auth.interface.ts"
import { comparePassword, hashToken } from "./common/crypto.utils.ts"
import { generateAccessToken, generateRefreshToken, getTokenExpiresAt, verifyRefreshToken } from "./common/token.utils.ts"

export const createAuthService = (repository: IAuthRepository) => ({
  async login(email: string, password: string) {
    const user = await repository.findUserByEmail(normalizeEmail(email))
    if (!user || user.deleted_at || !user.is_active) {
      throw new UnauthorizedError("Invalid credentials")
    }

    const passwordMatch = await comparePassword(password, user.password_hash)
    if (!passwordMatch) {
      throw new UnauthorizedError("Invalid credentials")
    }

    const accessToken = generateAccessToken({ userId: user.id, email: user.email, role: user.role.name })
    const refreshToken = generateRefreshToken({ userId: user.id })
    await repository.createSession(user.id, hashToken(refreshToken), getTokenExpiresAt(refreshToken))

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.name,
      },
    }
  },

  async refresh(refreshToken: string) {
    if (!refreshToken) {
      throw new UnauthorizedError("Refresh token is required")
    }

    let payload
    try {
      payload = verifyRefreshToken(refreshToken)
    } catch {
      throw new UnauthorizedError("Invalid or expired refresh token")
    }

    const tokenHash = hashToken(refreshToken)
    const session = await repository.findSessionByToken(tokenHash)
    if (!session || session.expires_at < new Date()) {
      throw new UnauthorizedError("Invalid or expired refresh token")
    }

    const user = await repository.findUserById(payload.userId)
    if (!user || user.deleted_at || !user.is_active) {
      throw new UnauthorizedError("User not found")
    }

    // Atomic single-use rotation: only the request that deletes the old session may issue a new one.
    const revoked = await repository.deleteSession(tokenHash)
    if (!revoked) {
      throw new UnauthorizedError("Invalid or expired refresh token")
    }

    const newRefreshToken = generateRefreshToken({ userId: user.id })
    await repository.createSession(user.id, hashToken(newRefreshToken), getTokenExpiresAt(newRefreshToken))
    const accessToken = generateAccessToken({ userId: user.id, email: user.email, role: user.role.name })
    return { accessToken, refreshToken: newRefreshToken }
  },

  async logout(refreshToken?: string) {
    if (refreshToken) {
      await repository.deleteSession(hashToken(refreshToken))
    }
  },

  async me(userId: string) {
    const user = await repository.findUserById(userId)
    if (!user || user.deleted_at || !user.is_active) {
      throw new UnauthorizedError("User not found")
    }
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role.name,
    }
  },
})
