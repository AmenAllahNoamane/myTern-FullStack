# MyTern — frontend React

Frontend React/Vite de MyTern, connecté au contrat Node/Express/MongoDB/Supabase fourni.

## Installation

```bash
npm install
cp .env.example .env
npm run dev
```

Variable publique :

```env
VITE_API_URL=http://localhost:5000/api
```

Ne placez aucune clé Supabase ou autre secret backend dans le frontend.

## Architecture

```text
src/
├── api/client.js       # unique client HTTP, JWT et erreurs
├── components/         # composants visuels existants adaptés
├── context/            # session token + user
├── hooks/              # accès auth et chargement asynchrone
├── layouts/            # navigation conditionnée par rôle
├── pages/              # écrans publics, étudiant et entreprise
├── routes/             # routes lazy et gardes student/company
├── services/           # fonctions métier basées sur api/client.js
└── styles/             # palette et styles du design
```

## Authentification

La réponse de connexion/inscription `{ token, user }` est conservée dans
`localStorage` sous `mytern_session`. Le client ajoute :

```http
Authorization: Bearer <token>
```

Une réponse `401` supprime la session locale et redirige ensuite vers la
connexion via les routes protégées.

## Upload de CV

Les routes `/cv` et `/applications` utilisent `FormData`. Le client ne définit
jamais manuellement `Content-Type`, afin que le navigateur ajoute la boundary
multipart correcte.

## Vérification

```bash
npm run build
```

Le détail des adaptations et la matrice écran/API se trouvent dans
[`BACKEND_INTEGRATION.md`](./BACKEND_INTEGRATION.md).

## Mode démo sans backend

Le simulateur en mémoire s'active uniquement avec :

```env
VITE_USE_MOCK=true
```

Comptes disponibles :

- étudiant : `etudiant@demo.com` / `Demo1234`
- entreprise : `entreprise@demo.com` / `Demo1234`

Consultez [`MOCK_MODE.md`](./MOCK_MODE.md) pour la persistance, la
réinitialisation et la désactivation du mode démo.
