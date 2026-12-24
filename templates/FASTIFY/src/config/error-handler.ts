// Middleware/error handler global que traduce errores al envelope {code,message}.
import type { FastifyError, FastifyReply, FastifyRequest } from "fastify"
import { ZodError, z } from "zod"
import { AppError } from "@/core/errors/AppError"
import { logger } from "./logger"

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

function formatFastifyErrorMessage(error: FastifyError): string {
  const firstValidation = error.validation?.[0]
  if (firstValidation) {
    const path = firstValidation.instancePath || (firstValidation.params as { missingProperty?: string })?.missingProperty || "value"
    return `${path}: ${firstValidation.message ?? "Invalid value"}`
  }
  return error.message
}

export function errorHandler(error: FastifyError | AppError, request: FastifyRequest, reply: FastifyReply) {
  if (error instanceof ZodError) {
    const firstIssue = error.issues[0]
    const message = firstIssue ? formatZodIssueMessage(firstIssue) : "Invalid request"
    return reply.status(400).send({ code: "BAD_REQUEST", message })
  }

  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({
      code: error.code,
      message: error.message,
      ...(error.details !== undefined ? { details: error.details } : {}),
    })
  }

  const statusCode = typeof error.statusCode === "number" ? error.statusCode : 500
  if (statusCode >= 400 && statusCode < 500) {
    return reply.status(statusCode).send({
      code: STATUS_CODE_NAMES[statusCode] ?? "BAD_REQUEST",
      message: formatFastifyErrorMessage(error),
    })
  }

  logger.error({ err: error, method: request.method, url: request.url }, "Unhandled error")
  return reply.status(500).send({ code: "INTERNAL_ERROR", message: "Internal server error" })
}
