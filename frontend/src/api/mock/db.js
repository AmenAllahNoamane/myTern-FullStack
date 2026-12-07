import { createSeed } from "./seed.js"

const STORAGE_KEY = "mytern_mock_db"

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function readStoredDb() {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value ? JSON.parse(value) : null
  } catch {
    return null
  }
}

function persist(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch {
    // Le mode démo reste utilisable en mémoire si le stockage est indisponible.
  }
}

let database = readStoredDb() || createSeed()
persist(database)

// Plusieurs onglets ouverts : chacun reprend les écritures des autres.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) database = readStoredDb() || database
  })
}

export function getDb() {
  return database
}

export function saveDb() {
  persist(database)
}

export function resetDb() {
  database = createSeed()
  persist(database)
  return clone(database)
}

export function createObjectId() {
  const bytes = new Uint8Array(12)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  )
}

export function isObjectId(value) {
  return /^[a-f\d]{24}$/i.test(String(value || ""))
}
