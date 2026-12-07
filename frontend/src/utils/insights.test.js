import test from "node:test"
import assert from "node:assert/strict"
import { CHART_SERIES, formatMonth } from "./insights.js"

test("formatMonth", () => {
  assert.equal(formatMonth("2026-07"), "juil. 2026")
  assert.equal(formatMonth("2026-12"), "déc. 2026")
  assert.equal(formatMonth("x"), "x")
})

test("palette : 5 couleurs distinctes pour les 5 séries de tendances", () => {
  assert.equal(new Set(CHART_SERIES).size, 5)
})
