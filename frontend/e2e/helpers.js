import { expect } from "@playwright/test"

// Comptes du jeu de données du mode démo (src/api/mock/seed.js).
export const STUDENT = { email: "etudiant@demo.com", password: "Demo1234" }
export const COMPANY = { email: "entreprise@demo.com", password: "Demo1234" }

// Offres du jeu de données.
export const OFFER_ID = (index) => `64b${String(index).padStart(21, "0")}`
export const CLOSED_OFFER = OFFER_ID(7) // statut « closed »
export const EXPIRED_OFFER = OFFER_ID(12) // date limite dépassée

// Base de démo neuve à chaque test, et pannes simulées éventuelles.
export async function freshApp(page, flags = {}) {
  await page.addInitScript((value) => {
    if (!sessionStorage.getItem("e2e_ready")) {
      localStorage.clear()
      sessionStorage.setItem("e2e_ready", "1")
    }
    localStorage.setItem("mytern_mock_flags", value)
  }, JSON.stringify(flags))
}

export async function login(page, { email, password }) {
  await page.goto("/connexion")
  await page.getByLabel("Adresse email").fill(email)
  await page.getByLabel("Mot de passe", { exact: true }).fill(password)
  await page.getByRole("button", { name: "Se connecter" }).click()
  await expect(page).toHaveURL(/\/(etudiant|entreprise)/)
}

// PDF minimal dont le texte contient des compétences connues du mock.
export function cvPdf(text) {
  return {
    name: "CV_Test.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(`%PDF-1.4\n${text}\n%%EOF`),
  }
}

export const OTHER_COMPANY = { email: "autre@demo.com", password: "Demo1234" }

export async function logout(page) {
  await page.getByRole("button", { name: "Se déconnecter" }).click()
  await expect(page).not.toHaveURL(/\/(etudiant|entreprise)/)
}
