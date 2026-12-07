import { expect, test } from "@playwright/test"
import { COMPANY, cvPdf, freshApp, login, logout, OFFER_ID, OTHER_COMPANY } from "./helpers"

// Parcours de démonstration complet, sur l'API simulée (aucune base réelle).
// L'offre n° 9 « Node.js, MongoDB, JavaScript · Web · Sfax » appartient à Autre SA.
const NEW_STUDENT = { fullName: "Sami Testeur", email: "sami.e2e@exemple.tn", password: "Secret123" }

test("parcours démo : de l'inscription à l'acceptation", async ({ page }) => {
  await freshApp(page)

  await test.step("US01 inscription étudiant", async () => {
    await page.goto("/inscription")
    await page.getByRole("button", { name: /Étudiant/ }).click()
    await page.getByLabel("Nom complet *").fill(NEW_STUDENT.fullName)
    await page.getByLabel("Adresse e-mail *").fill(NEW_STUDENT.email)
    await page.getByLabel("Mot de passe *", { exact: true }).fill(NEW_STUDENT.password)
    await page.getByRole("button", { name: "Créer mon espace" }).click()
    await expect(page).toHaveURL(/\/etudiant/)
  })

  await test.step("US02 déconnexion puis connexion", async () => {
    await logout(page)
    await login(page, NEW_STUDENT)
    await expect(page).toHaveURL(/\/etudiant/)
  })

  await test.step("US05/US28 dépôt du CV et analyse", async () => {
    await page.goto("/etudiant/profil")
    await page
      .locator("input[type=file][accept*=pdf]")
      .setInputFiles(cvPdf("Compétences : JavaScript, Node.js, MongoDB, React. Ville : Sfax"))
    await expect(page.getByText("CV enregistré et analysé.")).toBeVisible()
    await expect(page.getByText("CV analysé")).toBeVisible()
    for (const skill of ["JavaScript", "Node.js", "MongoDB", "React"]) {
      await expect(page.getByLabel(`Retirer ${skill}`)).toBeVisible()
    }
  })

  await test.step("US06 correction des compétences", async () => {
    await page.getByLabel("Retirer React").click()
    await expect(page.getByLabel("Retirer React")).toHaveCount(0)
    await page.getByLabel("Nouvelle compétence").fill("Git")
    await page.getByRole("button", { name: "Ajouter", exact: true }).click()
    await expect(page.getByLabel("Retirer Git")).toBeVisible()
  })

  await test.step("US29 score sur les offres", async () => {
    await page.goto("/etudiant/offres")
    // Carte de l'offre n° 9 : score maximal (compétences, domaine Web, ville Sfax).
    const card = page
      .getByRole("heading", { name: "Stage Développement Node.js" })
      .locator("xpath=ancestor::div[contains(@class, 'h-full')][1]")
    await expect(card.getByText("100 %")).toBeVisible()
    await page.goto(`/etudiant/offres/${OFFER_ID(9)}`)
    await expect(page.getByText("100 %").first()).toBeVisible()
  })

  await test.step("US13 candidature", async () => {
    await page.getByRole("button", { name: "Postuler maintenant" }).click()
    await page.getByRole("button", { name: "Envoyer ma candidature" }).click()
    await expect(page.getByText("Déjà postulé")).toBeVisible()
    await page.goto("/etudiant/candidatures")
    await expect(page.getByText("Stage Développement Node.js").first()).toBeVisible()
    await logout(page)
  })

  await test.step("US18 notification de nouvelle candidature (entreprise)", async () => {
    await login(page, OTHER_COMPANY)
    await page.goto("/entreprise/notifications")
    await expect(page.getByText(`${NEW_STUDENT.fullName} a postulé`)).toBeVisible()
  })

  await test.step("US24/US30 candidatures reçues triées par score", async () => {
    await page.goto("/entreprise/candidatures")
    const row = page.getByRole("row").filter({ hasText: NEW_STUDENT.fullName })
    await expect(row.getByText("100 %")).toBeVisible()
    await row.getByRole("link", { name: "Consulter" }).or(row.getByRole("button", { name: "Consulter" })).first().click()
    await expect(page).toHaveURL(/\/entreprise\/candidatures\/[a-f0-9]{24}/)
  })

  await test.step("US32 résumé IA factuel", async () => {
    await page.getByRole("button", { name: "Résumé IA" }).click()
    await expect(page.getByText(/Le CV mentionne/).first()).toBeVisible()
  })

  await test.step("US26/US27 présélection confirmée puis acceptation", async () => {
    await page.getByRole("button", { name: "Présélectionner" }).first().click()
    await expect(page.getByText("Présélectionner ce candidat ?")).toBeVisible()
    await page.getByRole("button", { name: "Présélectionner" }).last().click()
    await expect(page.getByText("Présélectionné").first()).toBeVisible()
    await page.getByRole("button", { name: "Accepter la candidature" }).click()
    await expect(page.getByText("Accepter cette candidature ?")).toBeVisible()
    await page.getByRole("button", { name: "Accepter", exact: true }).click()
    await expect(page.getByText("Acceptée").first()).toBeVisible()
    await logout(page)
  })

  await test.step("US16 notifications de statut (étudiant)", async () => {
    await login(page, NEW_STUDENT)
    await page.goto("/etudiant/notifications")
    await expect(page.getByText(/a été acceptée/)).toBeVisible()
    await expect(page.getByText(/a été présélectionnée/)).toBeVisible()
  })

  await test.step("US34/US35 compétences demandées", async () => {
    await page.goto("/etudiant/competences")
    await expect(page.getByRole("heading", { name: "Compétences demandées" })).toBeVisible()
    await expect(page.getByText("offres actives analysées")).toBeVisible()
    await expect(page.getByText("Se former aux compétences qui vous manquent")).toBeVisible()
  })

  // Entreprise du jeu de données : vérification rapide du tableau de bord.
  await test.step("connexion entreprise de démo", async () => {
    await logout(page)
    await login(page, COMPANY)
    await expect(page).toHaveURL(/\/entreprise/)
  })
})
