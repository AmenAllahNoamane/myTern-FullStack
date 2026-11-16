# Adaptation du design au backend MyTern

Le style, la palette, les typographies, les cartes et la navigation latérale du
design existant sont conservés. Seuls les contrôles et contenus nécessaires au
contrat ont été modifiés.

## Modifications par écran

### Landing page

- Conservé : mise en page, animations, hero, sections marketing et CTA.
- Changé : suppression des promesses de score IA, matching, favoris et analyse
  automatique du CV, non exposés par le backend.
- Changé : les aperçus utilisent désormais des offres et statuts, sans scores.
- Aucun appel à la liste d’offres : cette route n’est pas publique.

### Inscription

- Ajout de `fullName`.
- Ajout conditionnel de `companyProfile.companyName` pour une entreprise.
- Mot de passe passé à 8 caractères minimum.
- Affichage direct des messages d’erreur français du backend.
- Conservation immédiate du JWT et de `user`.

### Connexion

- Suppression des comptes de démonstration et du mot de passe prérempli.
- Suppression du lien « mot de passe oublié », sans endpoint correspondant.
- Affichage des erreurs exactes du backend.

### Navigation

- Liens affichés selon `student` ou `company`.
- Déconnexion connectée à `POST /auth/logout`, suivie de la suppression locale
  du token.
- Suppression des liens favoris, notifications, tendances et profil entreprise.
- Une réponse `401` invalide automatiquement la session locale.

### Tableau de bord étudiant

- Suppression du score moyen, des vues de profil, favoris et matching.
- Affichage du nombre d’offres renvoyé par la pagination et du nombre de
  candidatures réellement reçues.

### Explorer les offres

- Suppression de la recherche textuelle générale et du tri.
- Filtres alignés sur `type`, `city`, `domain`, `durationUnit`,
  `minDuration`, `maxDuration`, `skills`.
- Pagination pilotée par `pagination.currentPage` et `totalPages`.
- Cartes alignées sur `requiredSkills`, `durationValue`, `durationUnit`,
  `deadline`, `status` et la société peuplée.

### Détail d’offre étudiant

- Ajout de `requirements`, `deadline`, `status` et des unités de durée.
- Suppression du score IA, des favoris et du profil public d’entreprise.
- Candidature disponible uniquement avec le contrat multipart documenté.

### Candidature

- `internshipId` est toujours inclus dans le `FormData`.
- Le fichier `cv` est facultatif si le CV de profil doit être utilisé.
- Validation locale PDF, puis affichage des messages backend : doublon, offre
  fermée, fichier invalide ou trop lourd.

### Profil et CV étudiant

- Formulaire de modification masqué : aucun endpoint profil n’existe.
- Affichage en lecture seule de `user.fullName`, `user.email`, `user.role`.
- Upload/remplacement du CV connecté à `POST /cv`.
- Le bouton de consultation du CV de profil est masqué, faute de lien signé.

### Candidatures étudiant

- Statuts alignés sur `pending`, `preselected`, `accepted`, `rejected`,
  `cancelled`, avec badges français.
- Suppression de l’annulation, sans endpoint correspondant.
- Affichage de `appliedAt`, `cvSnapshot`, de l’offre et de l’entreprise peuplées.

### Tableau de bord entreprise

- Suppression des statistiques inventées et des scores de candidats.
- Totaux calculés uniquement à partir de « mes offres » et des candidatures
  reçues.

### Mes offres

- Ajout de `applicationCount` et des badges `active` / `closed`.
- Suppression des boutons modifier, clôturer et supprimer.
- Ajout de la consultation du détail de sa propre offre.

### Créer une offre

- Champs exacts : `title`, `description`, `missions`, `requirements`,
  `requiredSkills`, `type`, `domain`, `city`, `durationValue`,
  `durationUnit`, `deadline`.
- Ajout de `deadline` et de l’unité `week` / `month`.
- Suppression de la génération IA et du mode de travail, absents du contrat.
- Aucun écran de modification n’est exposé.

### Candidatures entreprise

- Suppression du tri par score.
- Ajout du filtre serveur `internshipId`.
- Affichage de `student.fullName`, `student.email`,
  `student.studentProfile.skills`, `cvSnapshot` et des dates.
- La seule transition active est `pending` → `preselected`.
- Suppression des actions accepter/refuser et des recommandations.
- Consultation du CV via une URL signée valable 300 secondes.

## Écran → endpoint(s) → champs

| Écran | Endpoint(s) | Champs envoyés | Champs lus |
|---|---|---|---|
| Inscription | `POST /auth/register` | `fullName`, `email`, `password`, `role`, `companyProfile.companyName` | `message`, `token`, `user` |
| Connexion | `POST /auth/login` | `email`, `password` | `message`, `token`, `user` |
| Navigation / déconnexion | `POST /auth/logout` | — | `message` |
| Dashboard étudiant | `GET /internships`, `GET /applications/student` | query `page`, `limit` | `internships`, `pagination`, `applications` |
| Explorer les offres | `GET /internships` | query `type`, `city`, `domain`, `durationUnit`, `minDuration`, `maxDuration`, `skills`, `page`, `limit` | `internships`, `pagination` |
| Détail offre étudiant | `GET /internships/:id` | `id` dans le chemin | `internship` |
| Postuler | `POST /applications` | multipart `internshipId`, `cv` facultatif | `message`, `application` |
| Profil / CV étudiant | `POST /cv` | multipart `cv` | `message`, `cv.originalName`, `cv.size`, `cv.uploadedAt` |
| Candidatures étudiant | `GET /applications/student` | — | `applications`, `internship`, `company`, `cvSnapshot`, `status` |
| Dashboard entreprise | `GET /internships/mine`, `GET /applications/company` | — | `internships`, `applicationCount`, `applications` |
| Mes offres | `GET /internships/mine` | — | champs offre, `applicationCount` |
| Détail offre entreprise | `GET /internships/:id` | `id` dans le chemin | `internship` |
| Créer une offre | `POST /internships` | `title`, `description`, `missions`, `requirements`, `requiredSkills`, `type`, `domain`, `city`, `durationValue`, `durationUnit`, `deadline` | `message`, `internship` |
| Candidatures entreprise | `GET /applications/company` | query facultative `internshipId` | `applications`, étudiant/offre peuplés, `cvSnapshot`, `status` |
| Consulter candidat | `GET /applications/company`, `GET /applications/:id/cv` | `id` candidature | candidat, candidature, `url`, `expiresIn` |
| Présélectionner | `PATCH /applications/:id/preselect` | `id` candidature, aucun corps | `message`, `application` |

## Fonctionnalités volontairement non branchées

Matching IA, scores, favoris, notifications, messagerie, mot de passe oublié,
édition de profil, édition/clôture/suppression d’offre, annulation de
candidature, acceptation/rejet, recommandations, statistiques dédiées et
consultation du CV de profil.
