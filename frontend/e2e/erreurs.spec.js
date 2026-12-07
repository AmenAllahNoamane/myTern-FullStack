import { expect, test } from "@playwright/test"
import {
  CLOSED_OFFER,
  COMPANY,
  cvPdf,
  EXPIRED_OFFER,
  freshApp,
  login,
  OFFER_ID,
  STUDENT,
} from "./helpers"

test.describe("cas d'erreur", () => {
  test("cv-service arrêté : le CV est enregistré, la saisie manuelle reste possible", async ({ page }) => {
    await freshApp(page, { cvServiceDown: true })
    await login(page, STUDENT)
    await page.goto("/etudiant/profil")
    await page.locator("input[type=file][accept*=pdf]").setInputFiles(cvPdf("Python Docker Sfax"))
    await expect(page.getByText(/L'analyse automatique est indisponible/).first()).toBeVisible()
    await expect(page.getByText("CV_Test.pdf")).toBeVisible()
    // Les compétences du CV ne sont pas ajoutées ; l'étudiant peut les saisir.
    await expect(page.getByLabel("Retirer Docker")).toHaveCount(0)
    await page.getByLabel("Nouvelle compétence").fill("Docker")
    await page.getByRole("button", { name: "Ajouter", exact: true }).click()
    await expect(page.getByLabel("Retirer Docker")).toBeVisible()
  })

  test("fichier non PDF refusé avant l'envoi", async ({ page }) => {
    await freshApp(page)
    await login(page, STUDENT)
    await page.goto("/etudiant/profil")
    await page.locator("input[type=file][accept*=pdf]").setInputFiles({
      name: "cv.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("pas un pdf"),
    })
    await expect(page.getByText("Veuillez sélectionner un fichier PDF.")).toBeVisible()
  })

  test("IA indisponible : message clair, la fiche candidat reste utilisable", async ({ page }) => {
    await freshApp(page, { aiDown: true })
    await login(page, COMPANY)
    await page.goto(`/entreprise/candidatures/64c${"1".padStart(21, "0")}`)
    await page.getByRole("button", { name: "Résumé IA" }).click()
    await expect(page.getByText("Le résumé IA est indisponible pour le moment. Réessayez plus tard.")).toBeVisible()
    await expect(page.getByRole("button", { name: "Présélectionner" })).toBeEnabled()
  })

  test("IA indisponible : génération de description d'offre refusée proprement", async ({ page }) => {
    await freshApp(page, { aiDown: true })
    await login(page, COMPANY)
    await page.goto("/entreprise/offres/nouvelle")
    await page.getByLabel(/Titre/).first().fill("Stage développeur web")
    await page.getByRole("button", { name: /Générer/ }).first().click()
    await expect(page.getByText("La génération par IA n'est pas disponible pour le moment.")).toBeVisible()
  })

  test("accès refusé selon le rôle", async ({ page }) => {
    await freshApp(page)
    // Visiteur non connecté : renvoyé vers la connexion.
    await page.goto("/etudiant/offres")
    await expect(page).toHaveURL(/\/connexion/)
    // Étudiant sur une page entreprise : renvoyé vers son espace.
    await login(page, STUDENT)
    await page.goto("/entreprise/candidatures")
    await expect(page).toHaveURL(/\/etudiant$/)
    await page.getByRole("button", { name: "Se déconnecter" }).click()
    // Entreprise sur une page étudiant : renvoyée vers son espace.
    await login(page, COMPANY)
    await page.goto("/etudiant/competences")
    await expect(page).toHaveURL(/\/entreprise$/)
  })

  test("offre clôturée ou expirée : non postulable", async ({ page }) => {
    await freshApp(page)
    await login(page, STUDENT)
    for (const id of [CLOSED_OFFER, EXPIRED_OFFER]) {
      await page.goto(`/etudiant/offres/${id}`)
      await expect(page.getByText("Cette offre n'est plus disponible.")).toBeVisible()
      await expect(page.getByRole("button", { name: "Postuler maintenant" })).toHaveCount(0)
    }
    // Absente de la liste des offres.
    await page.goto("/etudiant/offres")
    await expect(page.getByText("10 opportunités à découvrir")).toBeVisible()
    await expect(page.getByText("Ancien stage Front-end")).toHaveCount(0)
  })

  test("double candidature refusée", async ({ page, context }) => {
    await freshApp(page)
    await login(page, STUDENT)
    // Offre déjà postulée : pas de bouton, mention « Déjà postulé ».
    await page.goto(`/etudiant/offres/${OFFER_ID(1)}`)
    await expect(page.getByText("Déjà postulé")).toBeVisible()
    await expect(page.getByRole("button", { name: "Postuler maintenant" })).toHaveCount(0)

    // Deux onglets ouverts sur la même offre : le second envoi est refusé.
    await page.goto(`/etudiant/offres/${OFFER_ID(9)}`)
    await page.getByRole("button", { name: "Postuler maintenant" }).click()
    const other = await context.newPage()
    await other.goto(`/etudiant/offres/${OFFER_ID(9)}`)
    await other.getByRole("button", { name: "Postuler maintenant" }).click()
    await other.getByRole("button", { name: "Envoyer ma candidature" }).click()
    await expect(other.getByText("Déjà postulé")).toBeVisible()

    await page.getByRole("button", { name: "Envoyer ma candidature" }).click()
    await expect(page.getByText("Vous avez déjà postulé à cette offre.")).toBeVisible()
  })
})
