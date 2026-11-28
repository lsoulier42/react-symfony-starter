# Plan d'évolution — Montée de version React 19.3 (frontend)

> Document de travail — **phases 1 à 4 traitées ; aucune adoption d'API retenue en phase 4**.
> Version : 1.0 — 28/11/2026

## 1. Contexte et cible

| | Avant | Après |
|---|---|---|
| `react` / `react-dom` | `^19.2.8` | **`^19.3.1`** |
| `@types/react` | `^19.2.18` | **`^19.3.3`** |
| `@types/react-dom` | `^19.2.5` | **`^19.3.0`** |
| Dépendances transitives | `scheduler` 0.27.0 | `scheduler` 0.28.0 (exigé par `react-dom` 19.3.1) |
| Autres deps directes | react-router 8.3.0, TanStack Query 5.102.5, Vite 8.2.2, Tailwind 4.3.3, TS 6.0.3, ESLint 10 | inchangées |

React 19.3.0 est sorti le 09/09/2026 (19.3.1 le 14/10/2026), onze mois après 19.2. Mineure **sans
breaking change** : pas de guide de migration ni de codemod, le risque était donc limité à la
vérification des gates et au choix d'adoption des nouvelles API.

L'application concernée est une SPA **client-only** (Vite, `StrictMode`, `BrowserRouter`,
`react-router` 8) avec quatre écrans : login, inscription, profil, gestion des utilisateurs (admin).

## 2. Ce que change React 19.3

### Applicable en théorie

- **`<ViewTransition>` + `addTransitionType`** : stabilisés (plus besoin de la canary).
- **Refs de Fragment** : un `FragmentInstance` expose event/focus/observer/measure sur les enfants, sans `<div>` wrapper.
- **Transitions indépendantes** : une transition lente ne bloque plus les transitions non liées.

### Non applicable

- **`browser()`** (`react-dom`) : opt-out du rendu serveur — sans objet, la SPA n'est jamais rendue côté serveur.
- **Trusted Types** : pertinent seulement sous CSP `require-trusted-types-for 'script'`.
- **`<Context>` en Server Component** : pas de RSC dans ce projet.

## 3. Déroulé et résultats

| Phase | Contenu | Résultat | Commit |
|---|---|---|---|
| 1 | Bump ciblé (`npm install react@19.3.1 …`), pas de `npm update` | 5 paquets modifiés dans le lock : les 4 visés + `scheduler` ; une seule instance de `react` (peer deps de react-router, TanStack Query et lucide satisfaites) | `380b79f` |
| 2 | Gates + parcours réel des quatre écrans | `npm run lint` ✓, `npm run build` (`tsc --noEmit` + `vite build`) ✓ ; login admin → `/admin/users` (5 comptes, rôles et statuts, pagination) → `/profile` (`/api/me`) → `/register` : **zéro erreur console**, appels réseau tous en 200 | — (aucun correctif nécessaire) |
| 3 | Documentation | README aligné (React 19.3, React Router **8** au lieu de 7), titre de page `index.html` en 19.3, ce plan | _(ce commit)_ |
| 4 | Étude d'adoption des nouvelles API | **Aucune adoption retenue** (voir §4) | — (aucun code modifié) |

Correctif annexe issu de la même passe : `follow-redirects` 1.16.0 → 1.16.3 (avis npm, dépendance transitive d'axios) dans le commit `b4a0abc`.

## 4. Décisions (phase 4)

| API | Décision | Motif |
|---|---|---|
| `<ViewTransition>` | **Non adopté** | Animer les changements de route est un choix de design, pas une étape de migration. En mode déclaratif (`BrowserRouter`), les navigations de react-router ne sont pas dans une `startTransition` : il faudrait envelopper chaque navigation, et définir le rendu visuel (`::view-transition-*`) — à traiter comme une évolution UI dédiée. |
| Refs de Fragment | **Non applicables** | Aucun wrapper `<div>` ne sert uniquement à porter une ref dans `src/`. |
| Transitions indépendantes | **Rien à faire** | Gain automatique ; aucun code ne dépend du blocage entre transitions. |
| `browser()` / Trusted Types / Context en RSC | **Sans objet** | SPA client-only, pas de SSR, pas de CSP strict, pas de RSC. |
| `StrictMode` | **Conservé** | Reste la référence pour détecter les effets non idempotents ; React 19.3 ne change pas son comportement. |

## 5. Suivi

- `npm audit` : **0 vulnérabilité**, en production comme en développement.
- Les 13 avis qui restaient en `devDependencies` (Vite, `zod`, `brace-expansion`, `source-map-js`,
  chaîne `eslint` / `typescript-eslint` / `minimatch`) **ne sont plus d'actualité** : ils ont été
  corrigés par des mineures dans les ranges `^` existants — `vite` 8.4.0, `eslint` 10.16.0,
  `typescript-eslint` 8.74.0, puis `zod` 4.6.7, `source-map-js` 1.2.4 et `brace-expansion` 5.1.0
  (`minimatch` 10 → 11 via `eslint` / `typescript-eslint`) — commit `9ba9460`. Il n'a fallu ni
  montée majeure, ni `overrides`.
- CI GitHub Actions : jobs `backend` (PHP 8.6), `frontend` (Node 24, lint + build) et `docker`
  (image FrankenPHP) verts sur les commits `380b79f`, `b4a0abc` et `9ba9460`.

## 6. Références

- React 19.3 — annonce officielle : https://react.dev/blog/2026/09/09/react-19-3
- Changelog React : https://github.com/react/react/blob/main/CHANGELOG.md
- Versions React : https://react.dev/versions
