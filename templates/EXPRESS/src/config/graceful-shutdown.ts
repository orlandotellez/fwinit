// Apagado ordenado con guard de doble señal y timeout forzado.
import type { Server } from "node:http"
import { logger } from "./logger.ts"
import { db } from "../db/index.ts"

const DEFAULT_SHUTDOWN_TIMEOUT_MS = 10_000

export interface ShutdownHandlerDeps {
  closeServer: () => Promise<void>
  closeDb: () => Promise<void>
  exit: (code: number) => void
  timeoutMs?: number
}

export function createShutdownHandler(deps: ShutdownHandlerDeps) {
  let shuttingDown = false

  return async function shutdown(signal: string) {
    if (shuttingDown) {
      logger.warn({ signal }, "Shutdown already in progress")
      return
    }
    shuttingDown = true
    logger.info({ signal }, "Shutting down")

    const timeout = setTimeout(() => {
      logger.error({ signal }, `Forced shutdown after ${deps.timeoutMs ?? DEFAULT_SHUTDOWN_TIMEOUT_MS}ms timeout`)
      deps.exit(1)
    }, deps.timeoutMs ?? DEFAULT_SHUTDOWN_TIMEOUT_MS)
    timeout.unref?.()

    try {
      await deps.closeServer()
      await deps.closeDb()
      clearTimeout(timeout)
      deps.exit(0)
    } catch (error) {
      clearTimeout(timeout)
      logger.error({ err: error }, "Error during shutdown")
      deps.exit(1)
    }
  }
}

export function gracefulShutdown(server: Server) {
  const shutdown = createShutdownHandler({
    closeServer: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()))
      }),
    closeDb: () => db.$client.end(),
    exit: (code) => process.exit(code),
  })

  process.on("SIGTERM", () => shutdown("SIGTERM"))
  process.on("SIGINT", () => shutdown("SIGINT"))
}
