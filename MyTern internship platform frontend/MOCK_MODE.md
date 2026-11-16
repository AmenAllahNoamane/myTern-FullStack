# Mode démo MyTern

Le mode démo remplace le backend par un simulateur entièrement exécuté dans le
navigateur. Aucune requête réseau n'est effectuée lorsqu'il est actif.

## Activer le mode démo

Dans `.env.local` :

```env
VITE_USE_MOCK=true
```

Le mode est actif uniquement lorsque la valeur est exactement `true`.

La console du navigateur affiche une seule fois :

```text
Mode démo actif : aucune requête réseau
```

## Désactiver le mode démo

Supprimer la variable de `.env.local` ou utiliser :

```env
VITE_USE_MOCK=false
```

Le frontend reprend alors son comportement normal et utilise :

```env
VITE_API_URL=http://localhost:5000/api
```

## Comptes de démonstration

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Étudiant | `etudiant@demo.com` | `Demo1234` |
| Entreprise | `entreprise@demo.com` | `Demo1234` |

Une seconde entreprise, « Autre SA », est présente pour vérifier les refus
d'accès aux offres et candidatures d'une autre entreprise.

## Persistance et réinitialisation

Les données sont sauvegardées dans `localStorage` sous la clé
`mytern_mock_db`. Les fichiers PDF restent uniquement en mémoire sous forme de
`Blob`.

Pour restaurer les données initiales depuis la console du navigateur :

```js
await window.__resetMock()
```

Rechargez ensuite la page pour repartir de la session souhaitée.

## Données disponibles

- 3 comptes ;
- 12 offres dans plusieurs villes et domaines ;
- des durées en semaines et en mois ;
- une offre fermée et une offre expirée ;
- 5 candidatures couvrant les statuts `pending`, `preselected`, `accepted`,
  `rejected` et `cancelled` ;
- un CV de profil simulé pour le compte étudiant.
