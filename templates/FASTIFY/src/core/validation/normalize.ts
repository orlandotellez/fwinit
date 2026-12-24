// Helpers de normalización de emails y nombres de roles.
export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase()
}

export function normalizeRoleName(value: string): string {
  return value.trim().toLowerCase()
}
