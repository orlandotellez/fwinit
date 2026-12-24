// Middleware/error handler global que traduce errores al envelope {code,message}.
import type { NextFunction, Request, Response } from "express"
import { ZodError, z } from "zod"
import { AppError } from "../core/errors/AppError.ts"
import { logger } from "./logger.ts"

const STATUS_CODE_NAMES: Record<number, string> = {
  400: "BAD_REQUEST",
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  413: "PAYLOAD_TOO_LARGE",
  415: "UNSUPPORTED_MEDIA_TYPE",
  429: "TOO_MANY_REQUESTS",
}

function formatZodIssueMessage(issue: z.ZodIssue): string {
  const path = issue.path.length > 0 ? issue.path.join(".") : "value"
  return `${path}: ${issue.message}`
}

function errorStatus(error: unknown): number {
  if (typeof error !== "object" || error === null) {
    return 500
  }
  const { status, statusCode } = error as { status?: unknown; statusCode?: unknown }
  if (typeof status === "number") {
    return status
  }
  if (typeof statusCode === "number") {
    return statusCode
  }
  return 500
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }
  return "Invalid request"
}

export function errorHandler(error: unknown, request: Request, response: Response, _next: NextFunction) {
  if (error instanceof SyntaxError && errorStatus(error) === 400) {
    return response.status(400).json({ code: "BAD_REQUEST", message: "Invalid JSON body" })
  }

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0]
    const message = firstIssue ? formatZodIssueMessage(firstIssue) : "Invalid request"
    return response.status(400).json({ code: "BAD_REQUEST", message })
  }

  if (error instanceof AppError) {
    return response.status(error.statusCode).json({
      code: error.code,
      message: error.message,
      ...(error.details !== undefined ? { details: error.details } : {}),
    })
  }

  const status = errorStatus(error)
  if (status >= 400 && status < 500) {
    return response.status(status).json({
      code: STATUS_CODE_NAMES[status] ?? "BAD_REQUEST",
      message: errorMessage(error),
    })
  }

  logger.error({ err: error, method: request.method, url: request.url }, "Unhandled error")
  return response.status(500).json({ code: "INTERNAL_ERROR", message: "Internal server error" })
}
