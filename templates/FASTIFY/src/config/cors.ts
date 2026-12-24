// Helper para parsear la lista de orígenes CORS permitidos.
export function parseCorsOrigins(value: string): string[] {
  return value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
}
