# Rapport de nuit — US V2 IA et BI (Amen)

Branche `Amen`. Rien n'a été poussé sur GitHub. Aucune écriture dans MongoDB Atlas :
pas de compte, pas de donnée de test, et le script de seed des ressources n'a pas été exécuté.

## Résumé

| US | Statut | Commit |
|----|--------|--------|
| US28 Analyse automatique du CV | Fait | `10e1590` |
| US06 Correction des compétences extraites | Fait | `10e1590` |
| US29 Score de compatibilité (étudiant) | Fait | `9e1dd06` |
| US31 Compétences acquises / manquantes | Fait | `9e1dd06` |
| US30 Classement des candidatures par score | Fait | `9e1dd06` |
| US32 Résumé IA du candidat | Fait | `1d0f2a5` |
| US34 Compétences les plus demandées | Fait | `ae93c17` |
| US35 Ressources de formation | Fait (seed à lancer) | `f811b73` |

Tests au dernier commit :

- backend : **128 tests réussis** (les 74 de départ, plus 54 nouveaux), et le lint passe ;
- cv-service : **113 tests réussis** ;
- frontend : **14 tests réussis** (`npm test`), et `vite build` passe.

**Vérification en direct, sans écriture en base.** Un CV PDF de test a été généré, puis analysé par le vrai cv-service (port 8000) via le client du backend :

- **analyse** (source `llm`) : compétences fusionnées avec un ajout manuel, « nodejs » ramené à « Node.js », « Blockchain » proposée en suggestion, domaine « Web », ville « Tunis » ;
- **score** : 84 % pour une offre React/Node.js/Docker/Kubernetes à Tunis ;
- **résumé** : `/summarize` répond, et le seul manque indiqué est Kubernetes.

Les nouvelles routes répondent 401 sans jeton sur le backend en cours d'exécution, ce qui confirme qu'elles sont bien chargées.

**Non vérifié dans le navigateur.** Il aurait fallu se connecter, et je n'ai ni identifiants ni le droit de créer un compte. La section « Comment tester » donne le parcours à faire.

---

## US28 et US06 : analyse du CV de profil et compétences

**Fait**

- **Normalisation.** `backend/utils/skills.js` lit `shared/skills.json` et applique les mêmes règles que `cv-service/app/skills.py` : minuscules, accents retirés, `- _ '` remplacés par des espaces, `. + # /` conservés. Des tests de parité reprennent les cas Python (Node.js/nodejs/node, Réseaux/réseau/Networking, C++, C#, CI/CD).
- **Appel du cv-service.** `backend/services/cvService.js` appelle POST `/analyze` et POST `/summarize` à l'adresse `CV_SERVICE_URL` (par défaut `http://127.0.0.1:8000`), avec un timeout de 30 s. Les erreurs sont converties en `CvServiceError` (503 injoignable, 504 timeout, 422 PDF illisible).
- **Upload du CV.** Après chaque upload (`POST /api/cv`), le CV est analysé. **Si le service échoue, l'upload réussit quand même** avec `analysisStatus: "failed"` et un message.
- **Champs ajoutés à `studentProfile` :** `extractedSkills`, `unknownSkills`, `dismissedSkills`, `cvText`, `cvDomain`, `cvCity`, `cvEducation`, `analysisStatus` (none/pending/done/failed), `analysisSource` (llm/dictionary), `analysisMessage`, `analyzedAt`.
- **Fusion des compétences.** Les compétences extraites sont ajoutées à `skills`. Les ajouts manuels sont conservés, sans doublon (comparaison sur la forme normalisée).
- **Réanalyse.** `POST /api/cv/reanalyze` télécharge le CV depuis Supabase puis le réanalyse.
- **PATCH `/api/profile` (`skills`).** Les compétences sont normalisées et dédoublonnées (limite de 50). Une suggestion ajoutée disparaît de `unknownSkills`.
- **Interface** (`components/profile/SkillsEditor.jsx`, carte « Compétences » de la page Profil) :
  - ajout, modification sur place et suppression, enregistrés aussitôt ;
  - suggestions « Aussi repérées dans votre CV », ajoutables en un clic ;
  - statut de l'analyse et bouton « Réanalyser mon CV ».

  Le champ texte « compétences séparées par des virgules » a été retiré du formulaire, car la carte le remplace.

**Décisions**

- **`cvText` n'est jamais renvoyé au client.** Il est retiré du `toJSON` de User et absent de la sérialisation du profil. Il sert uniquement au résumé IA (US32).
- **Compétences retirées par l'étudiant.** Une compétence extraite que l'étudiant supprime est mémorisée dans `dismissedSkills`, pour qu'une réanalyse ne la remette pas. Si l'étudiant la rajoute, elle sort de cette liste.
- **Limite de compétences.** Elle passe de 30 à 50, pour laisser la place aux compétences extraites.
- **Suggestions.** `unknownSkills` (compétences hors dictionnaire) sont proposées et non ajoutées d'office, pour éviter le bruit.

**Fichiers**

- backend :
  - `utils/skills.js`, `services/cvService.js`, `services/skillAnalysis.js`
  - `controllers/cvController.js`, `routes/cvRoutes.js`, `controllers/profileController.js`
  - `models/User.js`, `utils/storage.js` (ajout de `downloadFile`)
- frontend :
  - `components/profile/SkillsEditor.jsx`, `pages/student/Profile.jsx`
  - `services/studentService.js`, `utils/skills.js`

**Tests**

- backend : `test/skills.test.js`, `test/cvAnalysis.test.js` (service injoignable, timeout, succès, compétence supprimée non réintroduite, réanalyse, PATCH) ;
- frontend : `utils/skills.test.js`.

## US29, US31 et US30 : score de compatibilité

**Fait**

- **Une seule fonction de score** : `computeMatch` dans `backend/services/matching.js`. Elle est calculée à la volée, donc elle suit toujours le profil actuel.
  - 65 % compétences : part des compétences requises que l'étudiant possède (comparaison normalisée) ;
  - 20 % domaine : domaine de l'offre égal au domaine du CV, de la filière ou déduit des compétences ;
  - 15 % ville : ville du profil ou du CV, sans tenir compte de la casse ni des accents. « Télétravail », « à distance » et « remote » comptent toujours comme une correspondance.
- **US29 (étudiant).** `match` est ajouté à la liste des offres, au détail et aux favoris. Une pastille colorée s'affiche sur les cartes et le détail : vert à partir de 70, bleu à partir de 40, orange en dessous.
- **US31.** Le détail d'une offre affiche un panneau « Votre compatibilité » : jauge, décomposition 65/20/15, compétences acquises et manquantes.
- **US30 (entreprise).** La liste des candidatures a une colonne « Compatibilité ». Elle est triée par score décroissant par défaut, et un menu « Trier par » permet de passer à la date. Le score apparaît aussi sur la fiche candidat, avec les compétences manquantes.

**Décisions**

- **Offre sans compétence requise.** La part compétences vaut 65/65, puisque rien ne manque.
- **Égalité de score.** La candidature la plus ancienne passe d'abord (premier arrivé).
- **Paramètre `?sort=date`.** Il garde l'ordre chronologique côté API.
- **Si le profil ne peut pas être chargé**, les offres s'affichent sans score au lieu d'échouer.
- **Pas de tri des offres par score côté étudiant.** La pagination est faite en base, alors que le score est calculé en Node. C'est une amélioration possible.

**Fichiers**

- backend : `services/matching.js`, `controllers/internshipController.js`, `controllers/favoriteController.js`, `controllers/applicationController.js` ;
- frontend :
  - `components/matching/MatchBadge.jsx`, `components/matching/MatchPanel.jsx`
  - `components/offers/OfferCard.jsx`, `pages/student/OfferDetails.jsx`
  - `pages/company/Applications.jsx`, `pages/company/CandidateDetails.jsx`, `utils/matching.js`

**Tests** : `test/matching.test.js` (pondération, accents, profil vide, recalcul, tri, routes liste, détail et candidatures) et `utils/matching.test.js`.

## US32 : résumé IA du candidat

**Fait**

- **Routes.** `POST /api/applications/:id/summary`, réservée à l'entreprise destinataire, appelle `/summarize` du cv-service. `GET` renvoie le dernier résumé.
- **Texte du CV utilisé.** Si la candidature utilise le CV de profil, c'est le texte déjà extrait (`cvText`). Si un autre PDF a été joint, ou si le CV n'a jamais été analysé, le CV de la candidature est d'abord passé à `/analyze` pour en extraire le texte.
- **Texte de l'offre envoyé** : titre, domaine, description sans HTML, missions et prérequis. Les compétences requises sont envoyées à part.
- **Cache.** Le résumé est stocké dans `Application.aiSummary` avec `select: false`, donc jamais renvoyé à l'étudiant.
- **Messages d'erreur.**
  - IA indisponible : 503, 504 ou 502 avec un message propre, sans détail technique. Rien n'est enregistré et le reste de la fiche fonctionne.
  - PDF illisible : 422.
- **Interface.** La carte « Résumé IA » de la fiche candidat affiche le résumé, les points forts, les manques, la date et le badge « Généré par IA », avec un bouton « Régénérer ».

**Limite constatée en direct.** Le LLM enjolive parfois un peu les points forts. Exemple : « a déployé son application avec Docker » alors que le CV cite seulement Docker. Les manques, eux, sont déterministes. La carte précise « à vérifier avec le CV ».

**Fichiers**

- backend : `controllers/summaryController.js`, `routes/applicationRoutes.js`, `models/Application.js` ;
- frontend : `components/ai/CandidateSummaryCard.jsx`, `services/applicationService.js`, `pages/company/CandidateDetails.jsx`.

**Tests** : `test/summary.test.js` (404 autre entreprise, cache, CV joint via /analyze, IA en panne en 503, CV vide en 422) et une route réservée aux entreprises dans `routes.test.js`.

## US34 : compétences les plus demandées

**Fait**

- **Route.** `GET /api/insights/skills?domain=&city=&top=` (étudiant) renvoie :
  - le classement sur les **offres actives** : nombre d'offres, part en %, et si la compétence est déjà dans le profil ;
  - une carte par famille de compétences ;
  - les tendances par mois de publication sur 6 mois, pour les 5 premières compétences ;
  - les listes de domaines et de villes disponibles pour les filtres.
- **Page « Compétences demandées »** (`/etudiant/competences`, ajoutée au menu étudiant) :
  - filtres domaine et ville ;
  - trois chiffres clés ;
  - barres horizontales du top (✓ et vert pour les compétences acquises) ;
  - vue tableau du classement ;
  - treemap « carte des compétences » ;
  - courbes de tendance.

**Décisions**

- **Comptage.** Une offre compte une seule fois par compétence (« Node.js » et « nodejs » dans la même offre ne comptent qu'une fois).
- **Périmètre des tendances.** Elles portent sur toutes les offres publiées pendant ces 6 mois, ouvertes ou clôturées. Avec les seules offres actives, la courbe n'aurait pas de sens. Le classement, lui, ne porte que sur les offres actives, comme le demande le backlog.
- **Palette des séries.** Elle a été vérifiée avec le validateur de palette (daltonisme et contraste ≥ 3:1). Les clés de séries sont `s0…s4`, car un libellé comme « Node.js » casserait la clé Recharts.
- **Refactorisation.** `looseRegex` a été déplacée de `internshipController` vers `utils/regex.js` pour être partagée.

**Fichiers**

- backend : `services/skillInsights.js`, `controllers/insightController.js`, `routes/insightRoutes.js`, `utils/regex.js`, `app.js` ;
- frontend : `pages/student/SkillTrends.jsx`, `utils/insights.js`, `services/offerService.js`, `routes/AppRoutes.jsx`, `utils/constants.js`, `layouts/AppLayout.jsx`.

**Tests** : `test/insights.test.js` (classement, dédoublonnage, carte, tendances, aucune offre, filtres de la route), une route réservée aux étudiants, et `utils/insights.test.js`.

## US35 : ressources de formation

**Fait**

- **Modèle `Resource`** : compétence (nom canonique), titre, source, lien https, niveau (débutant, intermédiaire ou avancé), langue et gratuit. Index unique sur compétence et lien.
- **Données.** `backend/data/resources.json` contient **120 ressources gratuites et réelles**, avec au moins une par compétence du dictionnaire (101/101). Ce sont surtout des documentations officielles, MDN, freeCodeCamp, Kaggle Learn, Microsoft Learn, Cisco NetAcad, l'ANSSI, etc.
  - Les 118 liens distincts ont été testés. 3 ont été remplacés : scikit-learn (404), Laravel Bootcamp (hors ligne) et la page UML d'IBM. Après remplacement, 107 répondent 200.
  - Les 11 autres (Adobe, Oracle, GNU, Root Me, Postman…) refusent les requêtes automatiques (403 ou 500). Ce sont des sites connus, mais ils n'ont pas été ouverts dans un navigateur.
- **Script de seed.** `backend/scripts/seedResources.js` (`npm run seed:resources`) fait un upsert idempotent. L'option `--dry-run` vérifie le fichier sans connexion. **Il n'a pas été exécuté** ; seul `--dry-run` a été lancé.
- **Route.** `GET /api/resources?skills=React,Docker` (étudiant) renvoie au plus 3 ressources par compétence, du niveau débutant à avancé.
- **Affichage :**
  - détail d'une offre : bloc « Pour progresser », avec une ressource par compétence manquante ;
  - page US34 : section « Se former aux compétences qui vous manquent », avec les compétences du top absentes du profil.

**Décision : ordre de recherche des ressources.** Il y a toujours au moins une ressource par compétence :

1. la collection `Resource` ;
2. à défaut, le fichier `data/resources.json`, ce qui fait marcher la fonction **avant même le seed** ;
3. pour une compétence inconnue du dictionnaire, un lien de recherche YouTube « tutoriel débutant ».

**Fichiers**

- backend : `models/Resource.js`, `data/resources.json`, `scripts/seedResources.js`, `services/resourceService.js`, `controllers/resourceController.js`, `routes/resourceRoutes.js`, `package.json` ;
- frontend : `components/resources/ResourceList.jsx`, `pages/student/OfferDetails.jsx`, `pages/student/SkillTrends.jsx`.

**Tests** : `test/resources.test.js` (couverture du dictionnaire, validation du seed, ordre base → fichier → recherche, base indisponible, route) et une route réservée aux étudiants.

## Mock frontend

`frontend/src/api/mock/` n'est importé nulle part, car le frontend appelle le vrai backend. Aucune route n'y a donc été ajoutée.

## Commits (aucun poussé)

```
f811b73 feat(US35): ressources de formation pour les compétences manquantes
ae93c17 feat(US34): compétences les plus demandées dans les offres
1d0f2a5 feat(US32): résumé IA du candidat sur la fiche candidature
9e1dd06 feat(US29/US30/US31): score de compatibilité, compétences acquises et manquantes
10e1590 feat(US28/US06): analyse automatique du CV de profil et gestion des compétences
```

## Comment tester dans le navigateur

Le backend tourne sur 5000 (nodemon a rechargé le code), le frontend sur 8443 et le cv-service sur 8000.

1. **Profil (US28 et US06).** Connecte-toi en étudiant, puis va sur *Profil et CV*.
   - Dépose un CV PDF. Le message indique « CV enregistré et analysé ». La carte *Compétences* affiche les compétences fusionnées, le badge « CV analysé » et les suggestions « Aussi repérées dans votre CV ».
   - Ajoute une suggestion en un clic. Renomme une compétence (crayon), puis supprime-en une extraite (×). Clique sur **Réanalyser mon CV** : la compétence supprimée ne revient pas.
   - Arrête le cv-service et redépose un CV. L'upload réussit avec « L'analyse automatique est indisponible… » et le badge « Analyse indisponible ».
2. **Offres (US29, US31 et US35).**
   - Sur *Offres*, chaque carte affiche une pastille « xx % ».
   - Ouvre une offre. La colonne de droite montre la jauge, la décomposition, les compétences acquises et manquantes, et « Pour progresser » avec des liens de formation.
   - Ajoute une compétence manquante dans le profil puis reviens : le score augmente.
3. **Compétences demandées (US34 et US35).** Ouvre le menu *Compétences demandées*. Vérifie les barres, le tableau, la carte et les tendances, puis change le domaine et la ville. En bas, tu trouves les ressources pour les compétences du top qui te manquent.
4. **Entreprise (US30 et US32).** Connecte-toi en entreprise.
   - Sur *Candidatures*, la colonne *Compatibilité* trie par défaut du meilleur score au plus faible. « Trier par → Date » change l'ordre.
   - Ouvre une candidature, puis clique sur **Résumé IA** dans la carte *Résumé IA*. Le résumé, les points forts et les manques s'affichent. Avec le cv-service arrêté, un message clair s'affiche à la place.
5. **Seed des ressources (facultatif, écrit dans la base partagée)** : `cd backend`, puis `npm run seed:resources`. Lance d'abord `node scripts/seedResources.js --dry-run` pour vérifier.

## Points d'attention

- **Comptes existants.** Les profils créés avant cette version ont `analysisStatus: "none"`. Il faut redéposer le CV ou cliquer sur « Réanalyser » pour remplir les champs.
- **Variable d'environnement.** `CV_SERVICE_URL` n'est pas dans `backend/.env`, et la valeur par défaut `http://127.0.0.1:8000` suffit en local.
- **Fins de ligne.** Git avertit que des fichiers créés en LF seront convertis en CRLF. C'est sans conséquence.
