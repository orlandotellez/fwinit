// Validación de variables de entorno con zod y defaults seguros para tests.
import { config } from "dotenv"
import { z } from "zod"

config()

const TEST_DEFAULTS = {
  DATABASE_URL: "postgresql://test:test@localhost:5432/test",
  JWT_SECRET: "test-jwt-secret-0123456789abcdef0123456789",
  JWT_REFRESH_SECRET: "test-refresh-secret-0123456789abcdef0123456",
}

export function createEnvSchema(options: { allowTestDefaults?: boolean } = {}) {
  const requiredString = (testDefault: string) =>
    options.allowTestDefaults ? z.string().min(1).default(testDefault) : z.string().min(1)

  return z
    .object({
      NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
      PORT: z.coerce.number().int().positive().default(3000),
      HOST: z.string().default("0.0.0.0"),
      DATABASE_URL: requiredString(TEST_DEFAULTS.DATABASE_URL),
      JWT_SECRET: options.allowTestDefaults
        ? z.string().min(32).default(TEST_DEFAULTS.JWT_SECRET)
        : z.string().min(32),
      JWT_EXPIRES_IN: z.string().default("15m"),
      JWT_REFRESH_SECRET: options.allowTestDefaults
        ? z.string().min(32).default(TEST_DEFAULTS.JWT_REFRESH_SECRET)
        : z.string().min(32),
      JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),
      CORS_ORIGIN: z.string().default(""),
      COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),
      TRUST_PROXY: z.enum(["true", "false"]).default("false"),
    })
    .superRefine((value, ctx) => {
      const origins = value.CORS_ORIGIN.split(",")
        .map((origin) => origin.trim())
        .filter(Boolean)

      if (origins.includes("*")) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["CORS_ORIGIN"],
          message: "Wildcard origin is not allowed while credentials are enabled; list explicit origins",
        })
      }
    })
}

const isTestEnvironment =
  process.env.NODE_ENV === "test" || process.env.BUN_ENV === "test" || process.env.VITEST === "true"

export const envSchema = createEnvSchema({ allowTestDefaults: isTestEnvironment })

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors)
  throw new Error("Invalid environment variables")
}

export const env = parsed.data
