# Audit du backlog (US01 à US38)

Branche `Amen`. Rien n'est poussé, aucune écriture dans MongoDB Atlas, aucun script de seed exécuté.
Ce fichier est mis à jour après chaque étape.

**État : terminé (étapes 1 à 4).** Rapport final en bas de page.

## Étape 1 : audit initial (avant corrections)

Légende : ✅ complète · 🟡 partielle · ❌ absente.

| US | Prio | Version | État avant | Fichiers principaux | Critères non remplis |
|----|------|---------|-----------|---------------------|----------------------|
| US01 Inscription avec rôle | Must | V1 | 🟡 | `authController.js`, `Register.jsx` | Email et mot de passe validés seulement côté interface : l'API accepte un email mal formé, et un mot de passe trop court remonte une erreur Mongoose brute (pas de longueur maximale). |
| US02 Connexion / déconnexion | Must | V1 | 🟡 | `authController.js`, `authMiddleware.js`, `AuthContext.jsx` | « Déconnexion qui termine la session » : le jeton JWT reste valable 24 h côté serveur après la déconnexion (seul le navigateur l'oublie). |
| US03 Mot de passe oublié | Should | V2 | ✅ | `authController.js`, `emailService.js`, `ForgotPassword.jsx`, `ResetPassword.jsx` | — |
| US04 Modifier le profil étudiant | Must | V2 | ✅ | `profileController.js`, `student/Profile.jsx` | — |
| US05 Téléverser / remplacer le CV | Must | V1 | ✅ | `cvController.js`, `uploadMiddleware.js`, `storage.js` | — |
| US06 Corriger les compétences extraites | Must | V2 | ✅ | `SkillsEditor.jsx`, `skillAnalysis.js` | — |
| US07 Liste des offres | Must | V1 | ✅ | `internshipController.js`, `Offers.jsx`, `OfferCard.jsx` | — |
| US08 Détail d'une offre | Must | V1 | ✅ | `student/OfferDetails.jsx`, `OfferDetailsPanel.jsx` | — |
| US09 Filtres | Must | V1 | ✅ | `OfferFilters.jsx`, `Offers.jsx` | — |
| US10 Favoris (cœur) | Should | V2 | ✅ | `favoriteController.js`, `FavoriteButton.jsx` | — |
| US11 Liste des favoris | Should | V2 | ✅ | `Favorites.jsx` | — |
| US12 Profil public d'une entreprise | Could | V2 | ✅ | `companyController.js`, `CompanyPage.jsx` | — |
| US13 Postuler | Must | V1 | ✅ | `applicationController.js`, `ApplyModal.jsx` | (Doublon refusé par l'index unique, mais seulement après l'envoi des fichiers : amélioration prévue.) |
| US14 Annuler une candidature | Should | V2 | ✅ | `applicationController.js`, `ApplicationDetails.jsx` | — |
| US15 Suivre ses candidatures | Must | V1 | ✅ | `student/Applications.jsx`, `ApplicationCard.jsx` | — |
| US16 Notifications de statut | Should | V2 | ✅ | `notificationService.js`, `NotificationBell.jsx`, `Notifications.jsx` | — |
| US17 Notification de nouvelle offre ciblée | Could | V2 | 🟡 | `notificationService.js` | La notification part vers **tous** les étudiants, et non vers ceux dont le domaine, la ville ou les compétences correspondent à l'offre. |
| US18 Notifications de candidature (entreprise) | Should | V2 | ✅ | `notificationService.js` | — |
| US19 Modifier le profil entreprise | Must | V2 | ✅ | `profileController.js`, `company/Profile.jsx` | — |
| US20 Publier une offre | Must | V1 | ✅ | `internshipController.js`, `OfferForm.jsx` | — |
| US21 Mes offres | Must | V1 | ✅ | `MyOffers.jsx` | — |
| US22 Modifier une offre | Must | V2 | ✅ | `internshipController.js` (`updateInternship`) | — |
| US23 Supprimer / clôturer une offre | Must | V2 | ✅ | `internshipController.js`, `company/OfferDetails.jsx` | — |
| US24 Candidatures reçues par offre | Must | V1 | ✅ | `company/Applications.jsx` | — |
| US25 Consulter le CV d'un candidat | Must | V1 | ✅ | `CVSpotlight.jsx`, `getApplicationCv` | — |
| US26 Présélectionner | Must | V1 | 🟡 | `CandidateDetails.jsx`, `company/Applications.jsx` | « Confirmation demandée » : le bouton Présélectionner agit sans confirmation (fiche candidat et liste). |
| US27 Accepter / refuser | Should | V2 | ✅ | `CandidateDetails.jsx` | — |
| US28 Analyse du CV | Must | V2 | ✅ | `cvService.js`, `skillAnalysis.js`, cv-service | — |
| US29 Score de compatibilité | Must | V2 | 🟡 | `services/matching.js` | Offre sans compétence requise : la part compétences vaut 100 % (décision demandée : 50 %). |
| US30 Candidatures triées par score | Could | V2 | ✅ | `matching.js`, `company/Applications.jsx` | — |
| US31 Compétences acquises / manquantes | Could | V2 | ✅ | `MatchPanel.jsx` | — |
| US32 Résumé IA du candidat | Could | V2 | 🟡 | `cv-service/app/llm.py`, `summaryController.js` | Le LLM peut affirmer une action absente du CV (« a déployé… ») : il doit seulement reformuler le CV. |
| US33 Description d'offre par IA | Should | V2 | 🟡 | `aiService.js`, `OfferForm.jsx` | « Saisie de mots-clés » : la génération part des champs du formulaire (titre, compétences, missions), sans champ de mots-clés libres. |
| US34 Compétences les plus demandées | Should | V2 | ✅ | `skillInsights.js`, `SkillTrends.jsx` | — |
| US35 Ressources de formation | Could | V2 | ✅ | `resourceService.js`, `data/resources.json` | (Seed non exécuté : le fichier sert de repli.) |
| US36 Rédiger une recommandation | Could | V2 | ✅ | `recommendationController.js` | — |
| US37 Recommandations reçues (étudiant) | Could | V2 | ✅ | `RecommendationsSection.jsx` | — |
| US38 Onglet Recommandations (entreprise) | Could | V2 | ✅ | `CandidateDetails.jsx`, `CandidateRecommendations.jsx` | — |

Bilan avant corrections : **31 complètes, 7 partielles, 0 absente.**

Tests au départ : backend 128, cv-service 113, frontend 14, pas de tests de bout en bout.

## Étape 2 : corrections (journal)

| Commit | US | Correction |
|--------|----|------------|
| `0c5214b` | US17 | Nouvelle offre notifiée seulement aux étudiants dont une compétence, le domaine ou la ville correspond (via `computeMatch`). Message avec la raison et le score. |
| `b234a3a` | US29 | Offre sans compétence requise : part compétences à 50 % (33/65) au lieu de 100 %, expliqué dans le panneau. |
| `193277a` | US32 | Le résumé IA ne prête aucune action ni expérience absente du CV : consigne dans le prompt + filtre déterministe des phrases, résumé factuel de secours. Groq 400 (clé `resume` oubliée) : un second essai avec rappel. |
| `7f4cab3` | US01 | Validation côté API de l'email, du nom (2 à 100) et du mot de passe (8 à 128) à l'inscription. |
| `05ba66e` | US02 | La déconnexion termine la session côté serveur (`sessionsRevokedAt`, jeton refusé ensuite). |
| `09b1a69` | US26 | Confirmation avant la présélection (fiche candidat et liste). |
| `1b01154` | US13 | Double candidature refusée avant l'envoi des fichiers (index unique conservé en secours). |
| `3f42a6d` | US33 | Champ « Mots-clés pour l'IA » transmis au prompt de génération. |
| `344a860` | US05 | Fichier non PDF : 400 « Seuls les fichiers PDF sont autorisés » au lieu d'une erreur 500. |
| `93ba53a` | US07–09, US20–23 | Tests backend de la liste, des filtres, du détail et de la gestion des offres. |
| `5552d9d` | Toutes (e2e) | Mode démo `VITE_USE_MOCK=true`, routes V2 ajoutées au mock, 8 scénarios Playwright. |

## Étape 3 : tests

### Tests de bout en bout (Playwright)

Ils tournent sur l'API simulée de `frontend/src/api/mock/`, donc sans backend ni base. Vite démarre sur le port **5174** ; le port 8443 n'est pas touché.

```powershell
cd frontend; npm run test:e2e
```

- `client.js` : si `VITE_USE_MOCK=true`, les requêtes partent vers `handleMockRequest` au lieu de `fetch`. Hors de ce mode, le code du mock est absent du build (vérifié dans `dist/`). Le `.env` du frontend contient `VITE_USE_MOCK=false` : le serveur de dev sur 8443 garde le vrai backend.
- Le mock était limité à la V1. Le nouveau fichier `mock/v2.js` ajoute :
  - l'analyse du CV (compétences connues lues dans le texte du PDF) et la réanalyse ;
  - le score (65/20/15, avec la règle des 50 %) sur la liste, le détail et les candidatures reçues ;
  - les notifications (US16, US17 ciblée, US18) ;
  - les favoris, les compétences demandées et les ressources ;
  - le résumé IA (reformulation seule) et la description d'offre par IA ;
  - l'annulation d'une candidature, la page publique d'une entreprise et des recommandations vides.
- Pannes simulées : `localStorage.mytern_mock_flags = {"cvServiceDown":true,"aiDown":true}`.
- Les onglets partagent la base simulée : l'événement `storage` relit la base quand un autre onglet la modifie.
- Le mock renvoie désormais 400 « Seuls les fichiers PDF sont autorisés. » pour un fichier non PDF, au lieu de 500 (même règle que le backend).

| Scénario | US couvertes |
|----------|--------------|
| Parcours démo : inscription, déconnexion et connexion, dépôt du CV et analyse, correction des compétences, score à 100 % sur la carte et le détail, candidature, notification de l'entreprise, candidatures reçues avec score, résumé IA, présélection confirmée, acceptation confirmée, notifications de l'étudiant, compétences demandées et ressources | US01, 02, 05, 06, 07, 08, 13, 15, 16, 18, 24, 26, 27, 28, 29, 30, 31, 32, 34, 35 |
| cv-service arrêté : CV enregistré, message clair, saisie manuelle des compétences | US05, 06, 28 |
| Fichier non PDF refusé | US05 |
| IA indisponible : résumé du candidat (fiche toujours utilisable) | US32 |
| IA indisponible : description d'offre | US33 |
| Accès refusé selon le rôle (visiteur, étudiant, entreprise) | US02 |
| Offre clôturée ou expirée : pas de bouton Postuler, absente de la liste | US08, 13, 23 |
| Double candidature : mention « Déjà postulé », et second envoi refusé depuis un autre onglet | US13 |

### Couverture par US

Chaque US a au moins un test. Les fichiers qui ne citent pas le numéro d'US :

| US | Fichier |
|----|---------|
| US03 | `passwordReset.test.js` |
| US10, US11 | `favorites.test.js` |
| US12 | `company.test.js` |
| US14 | `cancelApplication.test.js` |
| US16 | `notifications.test.js` |
| US36 à US38 | `recommendations.test.js` |

## Étape 4 : rapport final

### Tableau avant / après

| US | Avant | Après | Correction |
|----|-------|-------|------------|
| US01 | 🟡 | ✅ | Validation côté API (`7f4cab3`) |
| US02 | 🟡 | ✅ | Session terminée côté serveur (`05ba66e`) |
| US03–US12 | ✅ | ✅ | US05 : erreur 400 au lieu de 500 pour un fichier non PDF (`344a860`) |
| US13 | ✅ | ✅ | Doublon refusé avant l'envoi des fichiers (`1b01154`) |
| US14–US16 | ✅ | ✅ | — |
| US17 | 🟡 | ✅ | Notification ciblée (`0c5214b`) |
| US18–US25 | ✅ | ✅ | — |
| US26 | 🟡 | ✅ | Confirmation avant présélection (`09b1a69`) |
| US27, US28 | ✅ | ✅ | — |
| US29 | 🟡 | ✅ | 50 % sans compétence requise (`b234a3a`) |
| US30, US31 | ✅ | ✅ | — |
| US32 | 🟡 | ✅ | Pas d'action inventée (`193277a`) |
| US33 | 🟡 | ✅ | Mots-clés libres (`3f42a6d`) |
| US34–US38 | ✅ | ✅ | — |

**Après : 38 complètes sur 38** (avant : 31 complètes, 7 partielles).

### Décisions prises

- **US02** : la déconnexion termine toutes les sessions du compte. Un seul champ `sessionsRevokedAt` suffit, sans liste noire de jetons. Une marge d'une seconde évite de refuser un jeton émis juste après la déconnexion.
- **US17** : un étudiant est notifié si au moins une compétence, le domaine ou la ville correspond. Il faut donc un critère réel : un score non nul dû à la seule règle des 50 % ne suffit pas. Un profil vide ne reçoit rien.
- **US29** : une offre sans compétence requise donne 50 % de la part compétences (33 points sur 65), avec une explication dans le panneau.
- **US32** : la consigne du prompt est doublée d'un filtre déterministe. Les phrases qui affirment une action ou une expérience absente du CV sont retirées (liste de verbes dans `CLAIM_PATTERNS`). Si tout est retiré, un résumé factuel de secours est produit. Une erreur Groq 400 (schéma JSON non respecté) donne lieu à un second essai.
- **US33** : le titre reste obligatoire. Les mots-clés complètent la génération (15 au plus, de 60 caractères chacun).
- **US13** : une candidature annulée bloque toujours une nouvelle candidature à la même offre (index unique conservé).
- **Mock** : un résumé IA simulé ne fait que reformuler (« Le CV mentionne X »). Les recommandations y sont vides : ces US sont testées côté backend.

### Ce qui reste non vérifié ou impossible ici

- Aucune connexion dans un vrai navigateur sur le vrai backend : interdiction d'écrire dans Atlas, donc pas de compte de test. Les e2e utilisent l'API simulée, les tests backend utilisent des mocks.
- Le seed n'a pas été exécuté. Les ressources (US35) viennent du fichier `data/resources.json`, utilisé en repli.
- Groq en conditions réelles : le filtre US32 a été vérifié une fois en direct, puis la limite de débit (429) a arrêté les appels. Les autres cas sont testés avec un faux client.
- L'envoi réel des emails de réinitialisation (US03) n'a pas été testé : le service d'email est simulé.
- L'analyse du CV du mock est simplifiée (liste fixe de compétences). Elle sert au parcours de démo, pas à valider le cv-service, qui a ses propres tests.
- Petit défaut d'historique : le commit US01 (`7f4cab3`) contient `auth.test.js`, qui inclut déjà les tests US02 ; le code US02 est dans le commit suivant.

### Nombre de tests

| Suite | Avant | Après | Commande |
|-------|-------|-------|----------|
| Backend | 128 | **183** | `cd backend; npm test` |
| cv-service | 113 | **122** | `cv-service\.venv\Scripts\python.exe -m pytest -q` |
| Frontend (unitaires) | 14 | **18** | `cd frontend; npm test` |
| Frontend e2e (Playwright) | 0 | **8** | `cd frontend; npm run test:e2e` |

Tout passe. Le build du frontend (`npx vite build`) et le lint du backend passent aussi.

### Commits (branche `Amen`, rien n'est poussé)

`821a2a9` audit initial · `0c5214b` US17 · `b234a3a` US29 · `193277a` US32 · `7f4cab3` US01 · `05ba66e` US02 · `09b1a69` US26 · `1b01154` US13 · `3f42a6d` US33 · `344a860` US05 · `93ba53a` tests des offres · `d5e9a52` journal · `5552d9d` e2e · (ce rapport).

### Checklist de démo dans le navigateur (https://localhost:8443, vrai backend)

1. Inscription d'un étudiant : un email mal formé ou un mot de passe de moins de 8 caractères est refusé.
2. Déconnexion, puis réutilisation de l'ancien jeton : refus (« Session terminée »).
3. Profil : dépôt du CV, puis « CV analysé » et les compétences extraites. Retirer une compétence, en ajouter une.
4. cv-service arrêté : le CV est enregistré avec un message clair, la saisie manuelle reste possible ; « Réanalyser mon CV » une fois le service relancé.
5. Offres : pourcentage de compatibilité sur les cartes. Une offre sans compétence requise affiche la note sur les 50 %.
6. Détail d'une offre : compétences acquises et manquantes, ressources de formation.
7. Postuler, puis tenter de postuler à nouveau : « Déjà postulé ». Une offre clôturée n'est pas postulable.
8. Entreprise : notification « Nouvelle candidature », candidatures triées par score.
9. Fiche candidat : « Résumé IA », vérifier qu'aucune action absente du CV n'est affirmée.
10. Présélectionner (confirmation demandée), puis accepter.
11. Étudiant : notifications « présélectionnée » puis « acceptée ».
12. Entreprise : publier une offre avec des mots-clés IA ; seuls les étudiants concernés reçoivent la notification.
13. Étudiant : page « Compétences demandées » (top 10, carte, tendances, ressources).
14. Recommandation sur un stagiaire accepté (onglet Stagiaires), visible dans le profil de l'étudiant et dans l'onglet Recommandations de la fiche candidat.
