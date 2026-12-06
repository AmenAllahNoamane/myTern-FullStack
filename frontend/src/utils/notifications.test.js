import test from "node:test"
import assert from "node:assert/strict"
import { formatBadgeCount, safeInternalLink, timeAgo } from "./notifications.js"

const now = new Date("2026-12-06T12:00:00Z").getTime()

test("timeAgo : libellés relatifs", () => {
  assert.equal(timeAgo(new Date(now - 20 * 1000), now), "à l'instant")
  assert.equal(timeAgo(new Date(now - 5 * 60 * 1000), now), "il y a 5 min")
  assert.equal(timeAgo(new Date(now - 3 * 3600 * 1000), now), "il y a 3 h")
  assert.equal(timeAgo(new Date(now - 24 * 3600 * 1000), now), "hier")
  assert.equal(timeAgo(new Date(now - 3 * 86400 * 1000), now), "il y a 3 jours")
  assert.match(timeAgo(new Date(now - 30 * 86400 * 1000), now), /2026/)
  assert.equal(timeAgo("pas une date", now), "")
})

test("formatBadgeCount : vide à zéro, plafonné à 99+", () => {
  assert.equal(formatBadgeCount(0), "")
  assert.equal(formatBadgeCount(7), "7")
  assert.equal(formatBadgeCount(150), "99+")
})

test("safeInternalLink : seuls les chemins internes sont suivis", () => {
  assert.equal(safeInternalLink("/etudiant/offres/1"), "/etudiant/offres/1")
  assert.equal(safeInternalLink("//evil.example"), null)
  assert.equal(safeInternalLink("https://evil.example"), null)
  assert.equal(safeInternalLink("javascript:alert(1)"), null)
  assert.equal(safeInternalLink(undefined), null)
})
