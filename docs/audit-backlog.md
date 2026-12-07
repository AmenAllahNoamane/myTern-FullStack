# Audit du backlog (US01 à US38)

Branche `Amen`. Rien n'est poussé, aucune écriture dans MongoDB Atlas, aucun script de seed exécuté.
Ce fichier est mis à jour après chaque étape.

**État : étape 1 (audit) terminée — corrections en cours.**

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
