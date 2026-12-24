// Tests del error handler global y del envelope de errores.
import { expect, test } from "vitest"
import { errorHandler } from "./error-handler.ts"

function makeResponse() {
  const fake = {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) {
      fake.statusCode = code
      return fake
    },
    json(payload: unknown) {
      fake.body = payload
      return payload
    },
  }
  return fake
}

test("errorHandler keeps 4xx Express/http errors with the API envelope", () => {
  const response = makeResponse()

  errorHandler(
    Object.assign(new Error("Too many requests"), { status: 429 }),
    { method: "GET", url: "/x" } as never,
    response as never,
    (() => {}) as never,
  )

  expect(response.statusCode).toBe(429)
  expect(response.body).toMatchObject({ code: "TOO_MANY_REQUESTS", message: "Too many requests" })
})

test("errorHandler returns a generic 500 envelope for unknown errors", () => {
  const response = makeResponse()

  errorHandler(new Error("boom"), { method: "GET", url: "/x" } as never, response as never, (() => {}) as never)

  expect(response.statusCode).toBe(500)
  expect(response.body).toEqual({ code: "INTERNAL_ERROR", message: "Internal server error" })
})
