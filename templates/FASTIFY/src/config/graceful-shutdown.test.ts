// Tests del apagado ordenado: cierre normal, doble señal, timeout y error.
import { expect, test } from "vitest"
import { createShutdownHandler } from "./graceful-shutdown"

test("closes the app and database and exits with 0", async () => {
  const order: string[] = []
  const shutdown = createShutdownHandler({
    app: { close: async () => void order.push("app") },
    closeDb: async () => void order.push("db"),
    exit: (code) => void order.push(`exit:${code}`),
    timeoutMs: 1000,
  })

  await shutdown("SIGTERM")

  expect(order).toEqual(["app", "db", "exit:0"])
})

test("ignores a second signal while shutdown is already running", async () => {
  let exits = 0
  let releaseClose: (() => void) | undefined
  const closeDone = new Promise<void>((resolve) => {
    releaseClose = resolve
  })
  const shutdown = createShutdownHandler({
    app: { close: () => closeDone },
    closeDb: async () => {},
    exit: () => {
      exits += 1
    },
    timeoutMs: 1000,
  })

  const first = shutdown("SIGTERM")
  const second = shutdown("SIGINT")
  releaseClose?.()
  await Promise.all([first, second])

  expect(exits).toBe(1)
})

test("forces exit with code 1 when shutdown exceeds the timeout", async () => {
  let exitCode: number | undefined
  const shutdown = createShutdownHandler({
    app: { close: () => new Promise<void>(() => {}) },
    closeDb: async () => {},
    exit: (code) => {
      exitCode = code
    },
    timeoutMs: 10,
  })

  void shutdown("SIGTERM")
  await new Promise((resolve) => setTimeout(resolve, 30))

  expect(exitCode).toBe(1)
})

test("exits with code 1 when closing fails", async () => {
  let exitCode: number | undefined
  const shutdown = createShutdownHandler({
    app: { close: async () => Promise.reject(new Error("close failed")) },
    closeDb: async () => {},
    exit: (code) => {
      exitCode = code
    },
    timeoutMs: 1000,
  })

  await shutdown("SIGTERM")

  expect(exitCode).toBe(1)
})
