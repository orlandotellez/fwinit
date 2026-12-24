// Configuración del logger pino según el entorno.
import pino from "pino"
import { env } from "./env.ts"

export const loggerOptions = {
  level: env.NODE_ENV === "production" ? "info" : env.NODE_ENV === "test" ? "silent" : "debug",
  transport: env.NODE_ENV === "development" ? { target: "pino-pretty", options: { colorize: true } } : undefined,
}

export const logger = pino(loggerOptions)
