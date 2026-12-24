// Tests del parseo de orígenes CORS.
import { expect, test } from "vitest"
import { parseCorsOrigins } from "./cors.ts"

test("parseCorsOrigins trims entries and drops empty ones", () => {
  expect(parseCorsOrigins("http://localhost:5173, http://admin.local:3000 ,")).toEqual([
    "http://localhost:5173",
    "http://admin.local:3000",
  ])
})

test("parseCorsOrigins returns an empty list for an empty value", () => {
  expect(parseCorsOrigins("")).toEqual([])
  expect(parseCorsOrigins("  ,  ")).toEqual([])
})
