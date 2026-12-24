// Configuración de la app Fastify: plugins globales, CORS, rate limit, errores y rutas.
import Fastify from "fastify"
import helmet from "@fastify/helmet"
import cors from "@fastify/cors"
import compress from "@fastify/compress"
import cookie from "@fastify/cookie"
import rateLimit from "@fastify/rate-limit"
import { env } from "./config/env"
import { parseCorsOrigins } from "./config/cors"
import { loggerOptions } from "./config/logger"
import { errorHandler } from "./config/error-handler"
import { registerRoutes } from "./http/routes"

export function buildApp() {
  const app = Fastify({ logger: loggerOptions, trustProxy: env.TRUST_PROXY === "true" })
  const allowedOrigins = parseCorsOrigins(env.CORS_ORIGIN)

  app.register(helmet)
  app.register(cors, {
    origin: allowedOrigins.length > 0 ? allowedOrigins : false,
    credentials: true,
  })
  app.register(compress)
  app.register(cookie)
  app.register(rateLimit, { max: 100, timeWindow: "1 minute" })

  app.setErrorHandler(errorHandler)
  app.setNotFoundHandler((request, reply) => {
    return reply.status(404).send({
      code: "NOT_FOUND",
      message: `Route ${request.method}:${request.url} not found`,
    })
  })

  registerRoutes(app)

  return app
}
