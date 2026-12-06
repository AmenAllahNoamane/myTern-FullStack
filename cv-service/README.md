# cv-service

Microservice Python (FastAPI) de myTern pour :

- **US28** : analyser le CV PDF d'un étudiant (compétences, domaine, formation, ville) ;
- **US32** : résumer les points forts et les manques d'un candidat pour une offre.

Le score de compatibilité (US29) reste calculé par le backend Node. Le service est appelé
uniquement par le backend, jamais directement par le navigateur.

Les compétences sont normalisées avec le dictionnaire partagé [`../shared/skills.json`](../shared/skills.json)
(nom canonique, libellé affiché, catégorie, synonymes). La normalisation ignore la casse et les accents :
« Node.js », « nodejs » et « node » donnent `node.js`.

## Installation (Windows, PowerShell)

Python 3.11 ou plus récent.

```powershell
cd cv-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Puis renseigner `GROQ_API_KEY` dans `.env` (clé sur <https://console.groq.com/keys>).
Sans clé, le service fonctionne quand même : `/analyze` passe par le dictionnaire.

Sous macOS ou Linux, activer le venv avec `source .venv/bin/activate` et copier avec `cp .env.example .env`.

## Lancement

```powershell
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

## Tester

- Documentation interactive : <http://127.0.0.1:8000/docs>. Ouvrir `POST /analyze`, cliquer sur
  « Try it out », choisir un PDF puis « Execute ».
- Tests automatiques (aucun appel réel à Groq) :

```powershell
python -m pytest
```

Les CV de test personnels peuvent être rangés dans `cv-service/samples/`, qui est ignoré par Git.

## Routes

### `GET /health`

```json
{ "status": "ok", "llm_configured": true, "model": "openai/gpt-oss-20b", "skills_count": 101 }
```

### `POST /analyze` (multipart, champ `file`)

1. Vérifie le PDF (en-tête `%PDF-`, 5 Mo maximum) et extrait le texte avec pdfplumber (10 pages maximum).
2. Masque les emails, numéros de téléphone et liens LinkedIn/GitHub, puis envoie les 6 000 premiers
   caractères à Groq (`temperature=0`, timeout 20 s, sans nouvelle tentative,
   JSON strict `{skills, domain, education, city}`). Le champ `text` de la réponse reste intact.
3. Normalise les compétences avec `shared/skills.json` et les complète par les correspondances exactes
   trouvées dans le texte (hors lignes de certifications et liens de profil). Les termes composés sont
   découpés sans rien perdre : « Spring Boot (Thymeleaf, MVC) » donne trois compétences,
   « React/Svelte » donne `react` et l'inconnue `Svelte`. Les compétences inconnues du dictionnaire
   sont renvoyées dans `unknown_skills`.
   `education` est la formation en cours (« présent », « en cours »…), sinon celle dont l'année de fin
   est la plus élevée.
4. Si la clé manque ou si Groq échoue (timeout, erreur, JSON invalide), bascule sur l'analyse par
   dictionnaire : `source` vaut alors `"dictionary"` et `warning` en donne la raison.

```json
{
  "source": "llm",
  "skills": ["javascript", "python", "react", "node.js", "docker"],
  "unknown_skills": ["Blockchain"],
  "domain": "Web",
  "education": "Licence en informatique de gestion, ISET Sousse",
  "city": "Sousse",
  "model": "openai/gpt-oss-20b",
  "warning": null,
  "processing_ms": 1840,
  "text_length": 2350,
  "truncated_for_llm": false,
  "text": "…texte extrait…"
}
```

`domain` reprend les libellés des offres (`Web`, `Data`, `IA`, `Mobile`, `Cloud`, `Cybersécurité`,
`Réseaux`, `Design`, `Qualité`). `text` est à conserver côté backend pour appeler `/summarize`
sans relire le PDF.

| Code | Cas |
| ---- | --- |
| 400  | Fichier vide, qui n'est pas un PDF, ou PDF illisible |
| 413  | PDF de plus de 5 Mo |
| 422  | Moins de 50 caractères de texte (PDF scanné) |

### `POST /summarize` (JSON)

```json
{
  "cv_text": "texte renvoyé par /analyze",
  "offer_description": "description de l'offre",
  "offer_skills": ["React", "Node.js"]
}
```

Fonctionnement (pour éviter que le LLM n'invente des compétences) :

1. **Comparaison déterministe** avec `shared/skills.json` : `acquises` = compétences de l'offre
   présentes dans le CV, `manquantes` = celles qui en sont absentes. Sans `offer_skills`, elles sont
   extraites de `offer_description`. Une compétence d'offre inconnue du dictionnaire est cherchée
   telle quelle dans le CV.
2. **Le LLM ne fait que rédiger** `points_forts` (2 à 4) et `resume` à partir de ces deux listes.
3. **`manques` = `manquantes`**, sans passer par le LLM.
4. **Contrôle final** : un point fort qui cite une compétence manquante ou absente du CV est retiré ;
   s'il en reste moins de 2, un point factuel listant les compétences acquises est ajouté.

Réponse :

```json
{
  "points_forts": ["Le candidat maîtrise React et Node.js…", "Compétences demandées présentes dans le CV : React, Node.js, MongoDB."],
  "manques": ["TypeScript", "Docker", "CI/CD"],
  "acquises": ["React", "Node.js", "MongoDB"],
  "manquantes": ["TypeScript", "Docker", "CI/CD"],
  "resume": "…",
  "model": "openai/gpt-oss-20b",
  "processing_ms": 822
}
```

| Code | Cas |
| ---- | --- |
| 422  | Entrée invalide (CV de moins de 50 caractères, description absente…) |
| 502  | Erreur Groq ou réponse invalide |
| 503  | `GROQ_API_KEY` non configurée |
| 504  | Groq n'a pas répondu dans le délai |

Toutes les erreurs renvoient `{"detail": "message lisible"}`.

## Configuration (`.env`)

| Variable | Défaut | Rôle |
| -------- | ------ | ---- |
| `GROQ_API_KEY` | (vide) | Clé Groq ; sans clé, repli sur le dictionnaire |
| `GROQ_MODEL` | `openai/gpt-oss-20b` | Modèle Groq |
| `GROQ_TIMEOUT` | `20` | Délai maximal d'un appel, en secondes |
| `LLM_MAX_CHARS` | `6000` | Caractères du CV envoyés au LLM |
| `MAX_PDF_SIZE` | `5242880` | Taille maximale du PDF, en octets |

Les modèles Llama de Groq ne sont plus proposés aux comptes gratuits et développeur depuis 2026
(voir <https://console.groq.com/docs/deprecations>). Avec un modèle `openai/gpt-oss-*`, le service
utilise le mode JSON Schema strict ; avec un autre modèle, le mode JSON simple, validé par Pydantic.

## Données personnelles

Avant chaque appel à Groq (`/analyze` et `/summarize`), les emails, numéros de téléphone et liens
LinkedIn/GitHub sont remplacés par `[EMAIL]`, `[TELEPHONE]` et `[LIEN]` (voir `app/privacy.py`).
Le reste du texte (dont le nom du candidat) est envoyé tel quel. Le service ne stocke rien et ne
journalise jamais le contenu des CV, seulement le nombre de compétences trouvées et la durée.

## Structure

```
app/
  main.py      routes FastAPI
  config.py    lecture du .env
  pdf_text.py  extraction du texte (pdfplumber)
  skills.py    normalisation et recherche dans shared/skills.json
  fallback.py  analyse sans LLM (compétences, domaine, ville, formation)
  privacy.py   masquage des coordonnées avant l'envoi au LLM
  llm.py       appels Groq et formats JSON attendus
  schemas.py   formats d'entrée et de sortie
tests/         tests pytest (Groq simulé)
```
