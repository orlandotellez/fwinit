// Helpers de hashing de passwords y tokens.
import bcrypt from "bcryptjs"
import { createHash } from "node:crypto"

const SALT_ROUNDS = 10

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex")
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS)
}

export function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}
