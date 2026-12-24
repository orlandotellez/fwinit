// Configuración de la app Express: plugins globales, CORS, rate limit, errores y rutas.
import express from "express"
import helmet from "helmet"
import cors from "cors"
import compression from "compression"
import cookieParser from "cookie-parser"
import { rateLimit } from "express-rate-limit"
import { pinoHttp } from "pino-http"
import { env } from "./config/env.ts"
import { parseCorsOrigins } from "./config/cors.ts"
import { logger } from "./config/logger.ts"
import { errorHandler } from "./config/error-handler.ts"
import { registerRoutes } from "./http/routes.ts"

export function buildApp() {
  const app = express()
  const allowedOrigins = parseCorsOrigins(env.CORS_ORIGIN)

  if (env.TRUST_PROXY === "true") {
    app.set("trust proxy", true)
  }

  app.disable("x-powered-by")
  app.use(helmet())
  app.use(
    cors({
      origin: allowedOrigins.length > 0 ? allowedOrigins : false,
      credentials: true,
    })
  )
  app.use(compression())
  app.use(express.json())
  app.use(cookieParser())
  app.use(pinoHttp({ logger }))
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: 100,
      legacyHeaders: false,
      handler: (_request, response) => {
        response.status(429).json({ code: "TOO_MANY_REQUESTS", message: "Too many requests, please try again later." })
      },
    })
  )

  registerRoutes(app)

  app.use((request, response) => {
    return response.status(404).json({
      code: "NOT_FOUND",
      message: `Route ${request.method}:${request.path} not found`,
    })
  })
  app.use(errorHandler)

  return app
}
