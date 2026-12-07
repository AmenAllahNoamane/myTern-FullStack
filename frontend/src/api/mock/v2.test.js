import assert from "node:assert/strict"
import test from "node:test"

import { getDb, resetDb } from "./db.js"
import { computeMatch, extractFromText, notifyNewOffer } from "./v2.js"

test("mock US29 : offre sans compétence requise → part compétences à 50 %", () => {
  const match = computeMatch({ skills: ["React"] }, { requiredSkills: [] })
  assert.equal(match.details.skills, 33)
  assert.equal(match.score, 33)
  assert.equal(match.details.requiredCount, 0)
})

test("mock US29 : 65 compétences + 20 domaine + 15 ville", () => {
  const profile = { skills: ["node.js", "MongoDB"], cvDomain: "Web", city: "Sfax" }
  const offer = { requiredSkills: ["Node.js", "MongoDB"], domain: "Web", city: "Sfax" }
  assert.equal(computeMatch(profile, offer).score, 100)
  const partial = computeMatch({ skills: ["Node.js"] }, offer)
  assert.deepEqual(partial.acquired, ["Node.js"])
  assert.deepEqual(partial.missing, ["MongoDB"])
  assert.equal(partial.score, 33)
})

test("mock US28 : compétences, domaine et ville lus dans le texte du CV", () => {
  const result = extractFromText("Compétences : JavaScript, Node.js, React. Ville : Sfax")
  assert.deepEqual(result.skills.sort(), ["JavaScript", "Node.js", "React"])
  assert.equal(result.domain, "Web")
  assert.equal(result.city, "Sfax")
  // « Java » n'est pas confondu avec « JavaScript ».
  assert.ok(!result.skills.includes("Java"))
})

test("mock US17 : nouvelle offre notifiée seulement aux étudiants concernés", () => {
  resetDb()
  const db = getDb()
  db.users.push(
    { _id: "a".repeat(24), role: "student", isActive: true, studentProfile: { skills: ["Rust"] } },
    { _id: "b".repeat(24), role: "student", isActive: true, studentProfile: { skills: [], city: "Gabès" } },
  )
  notifyNewOffer({ _id: "c".repeat(24), title: "Stage Rust", requiredSkills: ["Rust"], domain: "Web", city: "Gabès" })
  const recipients = db.notifications.map((item) => item.recipient).sort()
  assert.deepEqual(recipients, ["a".repeat(24), "b".repeat(24)])
  assert.match(db.notifications[0].message, /Compatibilité : \d+ %/)
})
