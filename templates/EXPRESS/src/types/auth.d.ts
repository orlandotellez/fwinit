// Tipos de los payloads de access token y refresh token.
export interface AuthTokenPayload {
  userId: string
  email: string
  role: string
}

export interface RefreshTokenPayload {
  userId: string
}