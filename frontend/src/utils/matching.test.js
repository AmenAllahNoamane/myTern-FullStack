import test from "node:test"
import assert from "node:assert/strict"
import { compareApplications, matchLevel, matchStyle } from "./matching.js"

test("niveaux de compatibilité", () => {
  assert.equal(matchLevel(100), "high")
  assert.equal(matchLevel(70), "high")
  assert.equal(matchLevel(69), "medium")
  assert.equal(matchLevel(40), "medium")
  assert.equal(matchLevel(0), "low")
  assert.equal(matchStyle(90).label, "Très compatible")
})

test("tri des candidatures par score puis date", () => {
  const list = [
    { id: "a", match: { score: 50 }, appliedAt: "2026-01-01" },
    { id: "b", match: { score: 90 }, appliedAt: "2026-01-05" },
    { id: "c", match: { score: 90 }, appliedAt: "2026-01-02" },
    { id: "d", appliedAt: "2026-01-09" },
  ]
  assert.deepEqual(
    [...list].sort(compareApplications("score")).map((x) => x.id),
    ["c", "b", "a", "d"],
  )
  assert.deepEqual(
    [...list].sort(compareApplications("date")).map((x) => x.id),
    ["d", "b", "c", "a"],
  )
})
