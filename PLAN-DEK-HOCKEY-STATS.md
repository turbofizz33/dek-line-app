# DekLineApp — Plan de développement v1

> **Chemin local** : `C:\ProjetsAI\DekLineApp`
> **Repo GitHub** : À créer (ex: `turbofizz33/dek-line-app`)
> **Déploiement** : Vercel (auto-deploy sur `git push`)

---

## Contexte

Application mobile-first (PWA) pour suivre les statistiques d'équipes de dek hockey (ball hockey) pendant les matchs. Le sport se joue 3 contre 3 (possibilité de 4 si le gardien est sorti). L'utilisateur est un coach qui gère 8-10 joueurs par équipe et potentiellement plusieurs équipes.

Un prototype React fonctionnel existe comme référence de design et de logique : `dek-hockey-stats.jsx`. **Utilise-le comme référence visuelle et fonctionnelle**, mais le code sera réécrit from scratch en Next.js.

---

## Stack technique

Même stack que le projet `purchase-tracker` déjà en production.

| Technologie | Rôle |
|-------------|------|
| **Next.js 15** (App Router) | Framework principal |
| **React 19** | Interface utilisateur |
| **TypeScript** | Typage |
| **Tailwind CSS 4** | Styles utilitaires |
| **shadcn/ui** | Composants UI (button, input, dialog, etc.) |
| **tw-animate-css** | Animations |
| **Supabase** | PostgreSQL + Auth (futur) + Storage (logos) |
| **@supabase/supabase-js** + **@supabase/ssr** | SDK Supabase pour Next.js |
| **lucide-react** | Icônes |
| **@ducanh2912/next-pwa** | PWA installable sur mobile |
| **Vercel** | Hébergement |

### Police typographique
**Barlow Condensed** (Google Fonts) — italic bold pour le style sportif. C'est l'identité visuelle de l'app.

---

## Palette de couleurs (équipe par défaut : Cyclones)

```
Primary (fond)     : #132f38  (bleu-noir profond)
Secondary          : #2a7b88  (teal)
Accent             : #7ecfd6  (cyan clair)
Text accent        : #a8e4ea  (cyan très clair)
Background gradient: linear-gradient(170deg, #132f38 0%, #070d10 100%)
```

Chaque équipe a ses propres couleurs (primary_color, secondary_color, accent_color). L'interface s'adapte dynamiquement via CSS variables définies dans le layout en fonction de l'équipe sélectionnée.

---

## Variables d'environnement

Fichier `.env.local` (NE PAS committer) :

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

Mêmes variables à ajouter dans **Vercel → Settings → Environment Variables** pour la production.

> Pas besoin de clé Anthropic pour ce projet (pas d'IA pour l'instant).

---

## Base de données Supabase (PostgreSQL)

### Table `teams`
```sql
CREATE TABLE teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  primary_color TEXT DEFAULT '#132f38',
  secondary_color TEXT DEFAULT '#2a7b88',
  accent_color TEXT DEFAULT '#7ecfd6',
  logo_url TEXT,
  calendar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### Table `players`
```sql
CREATE TABLE players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  number INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### Table `matches`
```sql
CREATE TABLE matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  opponent TEXT,
  date TIMESTAMPTZ DEFAULT now(),
  score_us INTEGER DEFAULT 0,
  score_them INTEGER DEFAULT 0,
  status TEXT DEFAULT 'in_progress',
  created_at TIMESTAMPTZ DEFAULT now()
);
-- status: 'in_progress' | 'completed'
```

### Table `match_events`
```sql
CREATE TABLE match_events (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  player_id UUID REFERENCES players(id),
  penalty_minutes INTEGER,
  on_ice_player_ids UUID[],
  created_at TIMESTAMPTZ DEFAULT now()
);
-- type: 'goal_for' | 'goal_against' | 'assist' | 'penalty'
-- on_ice_player_ids: array des UUID des joueurs sur la surface au moment de l'événement
```

### Storage (fichiers)

| Bucket | Contenu |
|--------|---------|
| `logos` | Logos d'équipes. Chemin : `{team_id}/logo.png` |

### Sécurité (RLS)
Pour l'instant, pas d'authentification. Les tables sont publiques en lecture/écriture.
En v2, on ajoutera l'auth Supabase et les règles RLS comme dans purchase-tracker.

---

## Structure des dossiers

```
C:\ProjetsAI\DekLineApp\
│
├── app/                              ← Pages (1 dossier = 1 URL)
│   ├── page.tsx                      ← Liste des équipes (/)
│   ├── layout.tsx                    ← Layout global : fonts, metadata PWA, ThemeProvider
│   ├── globals.css                   ← Styles globaux + CSS variables couleurs d'équipe
│   ├── team/[teamId]/
│   │   ├── page.tsx                  ← Roster de l'équipe (/team/[teamId])
│   │   ├── match/page.tsx            ← Écran de match en cours (/team/[teamId]/match)
│   │   ├── stats/page.tsx            ← Statistiques (/team/[teamId]/stats)
│   │   └── schedule/page.tsx         ← Horaire des matchs (/team/[teamId]/schedule)
│   └── api/
│       └── proxy-ical/route.ts       ← Proxy serveur pour fetch webcal → JSON
│
├── components/                       ← Composants réutilisables
│   ├── ui/                           ← Composants shadcn/ui (button, input, dialog…)
│   ├── layout/
│   │   └── Header.tsx                ← En-tête avec logo, titre, bouton retour
│   ├── teams/
│   │   └── TeamForm.tsx              ← Formulaire création/modification d'équipe
│   ├── players/
│   │   └── PlayerForm.tsx            ← Formulaire ajout/modification de joueur
│   ├── match/
│   │   ├── Scoreboard.tsx            ← Affichage du score compact
│   │   ├── PlayerRow.tsx             ← Ligne joueur dans le tableau de match
│   │   ├── PenaltyPanel.tsx          ← Overlay sélection joueur + incrément minutes
│   │   ├── OnIceIndicator.tsx        ← Barre des joueurs actuellement sur le jeu
│   │   └── EventLog.tsx              ← Journal collapsible des événements
│   └── schedule/
│       ├── NextMatch.tsx             ← Card prochain match (highlight)
│       └── ScheduleList.tsx          ← Liste des matchs à venir et passés
│
├── hooks/                            ← Logique données / état
│   ├── use-teams.ts                  ← CRUD équipes (Supabase)
│   ├── use-players.ts                ← CRUD joueurs (Supabase)
│   ├── use-match.ts                  ← Logique de match : events, score, +/-, undo
│   └── use-schedule.ts               ← Fetch et cache du calendrier iCal
│
├── lib/                              ← Code utilitaire partagé
│   ├── types.ts                      ← Types TypeScript (Team, Player, Match, MatchEvent)
│   ├── utils.ts                      ← cn() pour combiner classes Tailwind
│   ├── supabase/
│   │   ├── client.ts                 ← Client Supabase côté navigateur
│   │   └── server.ts                 ← Client Supabase côté serveur (API routes)
│   ├── ical-parser.ts                ← Parser de fichiers .ics (voir prototype)
│   └── utils/
│       └── format.ts                 ← Formatage dates (fr-CA)
│
├── public/
│   ├── manifest.json                 ← Manifest PWA
│   └── icons/                        ← Icônes PWA (192x192, 512x512)
│
├── CLAUDE.md                         ← Instructions pour Claude Code
├── AIDE-MEMOIRE.md                   ← Ce fichier de référence (à créer après)
├── .env.local                        ← Variables d'environnement (NE PAS COMMITTER)
├── next.config.ts                    ← Configuration Next.js + PWA
├── tailwind.config.ts                ← Configuration Tailwind
└── tsconfig.json
```

---

## Écrans et fonctionnalités détaillées

### 1. Liste des équipes (`/`)
- Affiche toutes les équipes avec nom, logo (rond), nombre de joueurs, pastilles couleurs
- Bouton "Ajouter une équipe" en bas
- Formulaire d'ajout dans un `Dialog` shadcn : nom, couleur primaire (color picker), couleur secondaire
- Chaque carte d'équipe est cliquable → navigue vers `/team/[teamId]`

### 2. Roster de l'équipe (`/team/[teamId]`)
- Header avec logo + nom de l'équipe (dynamique selon couleurs de l'équipe)
- **3 boutons d'action** en haut : **Match** | **Stats** | **Horaire**
- Liste des joueurs triés par numéro
  - Chaque ligne : numéro (pastille ronde colorée) + nom + boutons edit/delete
  - Delete avec confirmation inline ("Oui" / "Non")
- Bouton "Ajouter un joueur" en bas
- Formulaire joueur dans un `Dialog` : nom (text) + numéro (number)

### 3. Écran de match (`/team/[teamId]/match`) — **ÉCRAN LE PLUS CRITIQUE**

Tout est sur **une seule page**, pas d'onglets. Optimisé pour être utilisé pendant un match réel avec des gants de coach.

#### Layout de haut en bas :
1. **Header sticky** : bouton retour, logo, "Match en cours", bouton Undo (jaune)
2. **Scoreboard compact** : `[NomÉquipe] score  vs  score [Adversaire]`
3. **Tableau vertical des joueurs** — colonnes : `# | Joueur | Sur jeu | 🥅 | 🏒`
   - Chaque joueur = 1 ligne (composant `PlayerRow`) :
     - **Numéro** : italic bold, couleur accent si sur le jeu
     - **Nom** + mini stats live sous le nom (ex: "2B 1A +1 2pim") — apparaissent seulement si > 0
     - **Checkbox "Sur le jeu"** : toggle, max 4 joueurs simultanés (3 normal + 1 si gardien sorti)
     - **Bouton 🥅** : enregistre un but ET applique +1 à tous les joueurs "sur le jeu"
     - **Bouton 🏒** : enregistre une passe (n'affecte PAS le +/-)
   - Joueur "sur le jeu" = background highlight + bordure gauche accent
   - Joueurs triés par numéro
4. **Indicateur "Sur le jeu"** (composant `OnIceIndicator`) : barre compacte avec numéros des joueurs actifs
5. **Boutons d'action** côte à côte :
   - `🚨 But contre` (rouge) — applique -1 à tous les joueurs "sur le jeu"
   - `📋 Punition` (orange) — ouvre le panneau punition
6. **Panneau punition** (composant `PenaltyPanel`, overlay) :
   - Étape 1 : grille de joueurs (sélectionner qui)
   - Étape 2 : compteur **−** / **+** (incrément de 1 minute, minimum 1) + bouton **Confirmer**
7. **Journal collapsible** (composant `EventLog`) : toggle ▸/▾ avec compteur
   - Chronologique inversé (plus récent en haut)
   - Types : 🥅 But pour (vert), 🚨 But contre (rouge), 🏒 Passe (bleu), 📋 Punition (orange)

#### Logique du +/- automatique (dans `use-match.ts`) :
- **But pour** (🥅) → +1 goal au marqueur, +1 différentiel à TOUS les joueurs "sur le jeu"
- **But contre** (🚨) → +1 score adversaire, -1 différentiel à TOUS les joueurs "sur le jeu"
- **Passe** (🏒) → +1 assist au passeur, PAS d'impact sur le +/-
- **Punition** (📋) → +N minutes PIM au joueur puni
- **Undo** → annule le dernier événement et inverse TOUTES ses conséquences (score, stats, +/-)

### 4. Statistiques (`/team/[teamId]/stats`)
- Tableau avec colonnes : `# | Joueur | B | A | PTS | +/- | PIM`
- Trié par points (B + A) décroissant
- PTS en couleur accent, +/- en vert/rouge, PIM en orange
- **v1** : stats du dernier match seulement
- **v2 future** : stats cumulées de tous les matchs, sélecteur de match

### 5. Horaire (`/team/[teamId]/schedule`)
- Champ input pour l'URL webcal/iCal + bouton "Sync"
- URL sauvegardée dans la colonne `calendar_url` de la table `teams`
- **Prochain match** mis en évidence (card avec fond gradient, plus grande)
- Liste des matchs à venir avec format calendrier (jour + mois en colonne gauche)
- Matchs passés en opacité réduite

#### API Route proxy iCal (`/api/proxy-ical`)
```typescript
// GET /api/proxy-ical?url=webcal://admin.nbhpa.com/...
// 1. Remplacer "webcal://" par "https://"
// 2. Fetch le contenu .ics côté serveur (pas de problème CORS)
// 3. Parser les blocs VEVENT avec lib/ical-parser.ts
// 4. Retourner un JSON array d'événements triés par date
```

Le prototype contient un parser iCal fonctionnel dans la fonction `parseICalData`. Réutilise cette logique dans `lib/ical-parser.ts`.

---

## Types TypeScript (`lib/types.ts`)

```typescript
export interface Team {
  id: string;
  name: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  logo_url: string | null;
  calendar_url: string | null;
  created_at: string;
}

export interface Player {
  id: string;
  team_id: string;
  name: string;
  number: number;
  created_at: string;
}

export interface Match {
  id: string;
  team_id: string;
  opponent: string | null;
  date: string;
  score_us: number;
  score_them: number;
  status: 'in_progress' | 'completed';
  created_at: string;
}

export interface MatchEvent {
  id: number;
  match_id: string;
  type: 'goal_for' | 'goal_against' | 'assist' | 'penalty';
  player_id: string | null;
  penalty_minutes: number | null;
  on_ice_player_ids: string[];
  created_at: string;
}

export interface PlayerStats {
  player_id: string;
  goals: number;
  assists: number;
  plus_minus: number;
  pim: number;
}

export interface ScheduleEvent {
  start: Date;
  end: Date | null;
  summary: string;
  location: string;
  description: string;
}
```

---

## PWA Configuration

### manifest.json
```json
{
  "name": "DekLine — Dek Hockey Stats",
  "short_name": "DekLine",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#132f38",
  "theme_color": "#2a7b88",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

---

## Design et UX

### Principes
- **Touch-first** : boutons interactifs minimum 40x40px (44px idéal)
- **Dark mode** par défaut (fond sombre, texte clair)
- **Typographie sportive** : Barlow Condensed, italic bold (titres, numéros)
- **Feedback visuel** : joueurs "sur le jeu" ont un highlight + glow
- **Animations** : `tw-animate-css` pour slide-up, fade-in
- **Couleurs dynamiques** : CSS variables `--team-primary`, `--team-secondary`, `--team-accent` — appliquées dans le layout en fonction de l'équipe

### Composants shadcn/ui à initialiser
- `button`, `input`, `dialog`, `card`, `badge`, `separator`, `scroll-area`

---

## Hooks (même pattern que purchase-tracker)

### `use-teams.ts`
```typescript
// Retourne : { teams, loading, addTeam, updateTeam, deleteTeam }
// Utilise supabase client côté navigateur
// SELECT/INSERT/UPDATE/DELETE sur table "teams"
```

### `use-players.ts`
```typescript
// Retourne : { players, loading, addPlayer, updatePlayer, deletePlayer }
// Filtré par team_id
```

### `use-match.ts`
```typescript
// Retourne : { 
//   matchStats, score, onIce, eventLog,
//   toggleOnIce, recordGoalFor, recordAssist,
//   recordGoalAgainst, recordPenalty, undoLast,
//   startMatch, endMatch
// }
// C'est le hook le plus complexe — toute la logique de match est ici
// Les événements sont persistés dans match_events via Supabase
// Le score et les stats sont calculés côté client depuis les événements
```

### `use-schedule.ts`
```typescript
// Retourne : { events, loading, error, refresh }
// Appelle /api/proxy-ical?url=... 
// Met les résultats en cache dans le state
```

---

## Ordre d'implémentation

### Étape 1 — Setup projet
- `npx create-next-app@latest DekLineApp --typescript --tailwind --app --src-dir=false`
- Installer les dépendances : `@supabase/supabase-js @supabase/ssr lucide-react tw-animate-css @ducanh2912/next-pwa`
- Initialiser shadcn : `npx shadcn@latest init` puis ajouter les composants nécessaires
- Configurer Google Fonts (Barlow Condensed) dans `layout.tsx`
- Configurer le client Supabase (`lib/supabase/client.ts` et `server.ts`)
- Créer les tables dans Supabase (SQL ci-dessus)
- Créer `.env.local` avec les variables
- Créer le CLAUDE.md
- Git init + push vers GitHub + connecter Vercel

### Étape 2 — Équipes
- Page `/` : liste des équipes
- Hook `use-teams.ts`
- Composant `TeamForm.tsx` (dans un Dialog)
- CSS variables dynamiques pour les couleurs d'équipe

### Étape 3 — Joueurs
- Page `/team/[teamId]` : roster
- Hook `use-players.ts`
- Composant `PlayerForm.tsx`
- Boutons d'action (Match / Stats / Horaire)

### Étape 4 — Match (le cœur de l'app)
- Page `/team/[teamId]/match`
- Hook `use-match.ts` (logique complète)
- Composants : `Scoreboard`, `PlayerRow`, `OnIceIndicator`, `PenaltyPanel`, `EventLog`
- Tester le flow complet : placer joueurs → but → passe → but contre → punition → undo

### Étape 5 — Stats
- Page `/team/[teamId]/stats`
- Calcul des stats depuis `match_events`
- Tableau trié par points

### Étape 6 — Horaire
- API route `/api/proxy-ical`
- Parser `lib/ical-parser.ts`
- Page `/team/[teamId]/schedule`
- Hook `use-schedule.ts`
- Composants `NextMatch`, `ScheduleList`

### Étape 7 — PWA + Polish
- `manifest.json`, icônes, meta tags
- Configuration PWA dans `next.config.ts`
- Animations et transitions
- Test sur mobile réel

---

## Fichier de référence

Le prototype React `dek-hockey-stats.jsx` contient :
- La logique complète de gestion de match (but, passe, +/-, punitions, undo)
- Le parser iCal
- Le design complet avec toutes les couleurs et le style
- La structure de tous les écrans
- Les emojis et icônes utilisés (🥅 but, 🏒 passe, 🚨 but contre, 📋 punition)

**Ne pas copier le code tel quel** — il est écrit pour un artifact React (tout dans un seul fichier, pas de persistance). Le réécrire proprement en composants Next.js séparés avec la persistance Supabase, en suivant les mêmes patterns que purchase-tracker.
