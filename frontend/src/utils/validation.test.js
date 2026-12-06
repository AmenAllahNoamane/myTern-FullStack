import test from "node:test"
import assert from "node:assert/strict"
import {
  isValidEmail,
  validateNewPassword,
  validateRecommendation,
} from "./validation.js"

test("isValidEmail", () => {
  assert.equal(isValidEmail("etudiant@example.com"), true)
  assert.equal(isValidEmail(" etudiant@example.com "), true)
  assert.equal(isValidEmail("etudiant@"), false)
  assert.equal(isValidEmail(""), false)
})

test("validateNewPassword : longueur et confirmation", () => {
  assert.match(validateNewPassword("", ""), /Choisissez/)
  assert.match(validateNewPassword("court", "court"), /8 caractères/)
  assert.match(validateNewPassword("a".repeat(129), "a".repeat(129)), /128/)
  assert.match(validateNewPassword("motdepasse1", "motdepasse2"), /correspondent/)
  assert.equal(validateNewPassword("motdepasse1", "motdepasse1"), "")
})

test("validateRecommendation : entre 30 et 2000 caractères", () => {
  assert.match(validateRecommendation("Trop court"), /30/)
  assert.match(validateRecommendation("x".repeat(2001)), /2000/)
  assert.equal(validateRecommendation("x".repeat(40)), "")
})
