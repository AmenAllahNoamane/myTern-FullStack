import test from "node:test"
import assert from "node:assert/strict"
import {
  addSkill,
  removeSkill,
  renameSkill,
  pendingSuggestions,
  skillKey,
  MAX_SKILLS,
} from "./skills.js"

test("skillKey ignore casse, accents et tirets", () => {
  assert.equal(skillKey(" Réseaux-Informatiques "), "reseaux informatiques")
})

test("addSkill : pas de doublon ni de valeur vide, limite respectée", () => {
  assert.deepEqual(addSkill(["React"], "react"), ["React"])
  assert.deepEqual(addSkill(["React"], "   "), ["React"])
  assert.deepEqual(addSkill(["React"], "  Docker  "), ["React", "Docker"])
  const full = Array.from({ length: MAX_SKILLS }, (_, i) => `s${i}`)
  assert.equal(addSkill(full, "nouvelle").length, MAX_SKILLS)
})

test("removeSkill et renameSkill", () => {
  assert.deepEqual(removeSkill(["React", "Docker"], "docker"), ["React"])
  assert.deepEqual(renameSkill(["React", "Dockr"], "Dockr", "Docker"), ["React", "Docker"])
  assert.deepEqual(renameSkill(["React", "Docker"], "Docker", "react"), ["React"])
  assert.deepEqual(renameSkill(["React"], "React", ""), [])
})

test("pendingSuggestions retire celles déjà ajoutées", () => {
  assert.deepEqual(pendingSuggestions(["Blockchain", "React"], ["react"]), ["Blockchain"])
})
