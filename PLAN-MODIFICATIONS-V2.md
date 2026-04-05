# PLAN-MODIFICATIONS-V2.md — DekLineApp

> Ce fichier décrit les 6 modifications à implémenter dans l'ordre.
> Chaque étape dépend des précédentes. Implémenter dans l'ordre 1 → 6.
> Stack : Next.js 15 (App Router) + Supabase + Tailwind 4 + shadcn/ui + Barlow Condensed
> Repo : turbofizz33/dek-line-app | Local : C:\ProjetsAI\DekLineApp
> Live : https://deklineup.vercel.app

## Concepts clés du modèle

### Écran de match — 2 zones (pas de trios rigides en match)
L'écran de match utilise 2 zones au lieu de trios fixes :
- **SUR LE JEU** (haut) : max 3 joueurs (4 si gardien sorti)
- **BANC** (bas) : tous les autres joueurs

Les joueurs sont glissés entre les zones par drag vertical. Les couleurs individuelles servent d'identifiant visuel de groupe.

### Couleurs individuelles
Chaque joueur a une couleur de background personnelle. Les joueurs d'un même trio partagent typiquement la même couleur, ce qui permet de les repérer visuellement d'un coup d'œil sans en-têtes de trio.

### Position A/D
Chaque joueur a une position par défaut (Attaquant ou Défenseur) au roster, mais elle peut être overridée pour un match spécifique dans le lineup.

---

# Étape 1 — Trios et couleurs dans le roster

## Prérequis
- Table `players` existante avec CRUD complet (nom, numéro, team_id)
- Le roster est actuellement affiché en liste plate triée par numéro

## Contexte
En dek hockey 3v3, les joueurs jouent par blocs de 3 (trios). Le coach veut organiser son roster en trios permanents (Trio 1, Trio 2, Trio 3, etc.) plutôt qu'une liste plate. C'est la formation de base de l'équipe — les ajustements ponctuels par match viendront plus tard (étapes 2-3).

Chaque joueur a aussi :
- Une **couleur individuelle** (background de son bouton/rangée). Les joueurs d'un même trio ont typiquement la même couleur, ce qui permet de les identifier visuellement en un coup d'œil pendant un match.
- Une **position par défaut** : Attaquant (A) ou Défenseur (D). Cette position peut changer d'un match à l'autre (étape 3), mais le roster stocke la valeur par défaut.

## Modifications à la base de données

### Ajouter des colonnes à la table `players`
```sql
ALTER TABLE players ADD COLUMN trio_number INTEGER;
ALTER TABLE players ADD COLUMN trio_position INTEGER DEFAULT 0;
ALTER TABLE players ADD COLUMN color TEXT DEFAULT '#2a7b88';
ALTER TABLE players ADD COLUMN player_role TEXT DEFAULT 'A' CHECK (player_role IN ('A', 'D'));
```
- `trio_number` : numéro du trio (1, 2, 3, etc.). NULL = joueur non assigné à un trio
- `trio_position` : ordre du joueur à l'intérieur du trio (0, 1, 2) — pour garder un ordre stable lors de l'affichage
- `color` : couleur hex du background du bouton/rangée du joueur. Valeur par défaut : secondary Cyclones
- `player_role` : 'A' (attaquant) ou 'D' (défenseur). Valeur par défaut pour ce joueur — peut être overridée par match dans `match_lineup`

### Pas besoin d'une table séparée pour les trios
Un trio n'a pas de données propres au-delà de son numéro. Stocker `trio_number` directement sur le joueur est plus simple et suffisant.

## Frontend — Modifier la page Roster

### Affichage par trios

#### Structure visuelle
```
┌─────────────────────────────────┐
│  TRIO 1                        │
│  ┌──────────────────────────┐  │
│  │██ #9  Alex Tremblay   A  │  │  ← background bleu
│  │██ #12 Sam Bouchard    D  │  │  ← background bleu
│  │██ #7  Charlie Dubois  A  │  │  ← background bleu
│  └──────────────────────────┘  │
├─────────────────────────────────┤
│  TRIO 2                        │
│  ┌──────────────────────────┐  │
│  │██ #4  Jordan Lavoie   A  │  │  ← background vert
│  │██ #15 Riley Gagnon    D  │  │  ← background vert
│  │██ #22 Morgan Côté     A  │  │  ← background vert
│  └──────────────────────────┘  │
├─────────────────────────────────┤
│  TRIO 3                        │
│  ┌──────────────────────────┐  │
│  │██ #3  Taylor Martin   A  │  │  ← background orange
│  │██ #11 Jamie Roy       D  │  │  ← background orange
│  │██ #18 Casey Lefebvre  A  │  │  ← background orange
│  └──────────────────────────┘  │
├─────────────────────────────────┤
│  NON ASSIGNÉS                  │
│  ┌──────────────────────────┐  │
│  │██ #25 Drew Pelletier  A  │  │  ← couleur par défaut
│  └──────────────────────────┘  │
└─────────────────────────────────┘
```

- Chaque joueur est affiché comme un bouton/rangée dont le **background est sa couleur personnelle**
- Le texte sur le background doit rester lisible (texte blanc ou noir auto selon luminosité du background)
- Badge A ou D visible à droite du nom
- Chaque trio est un bloc visuel avec un en-tête "Trio X"
- Les joueurs sans `trio_number` apparaissent dans une section "Non assignés" en bas
- Utiliser les composants shadcn `Card` pour chaque trio

#### Modifier la couleur d'un joueur
- Au tap/clic sur un joueur dans le roster : ouvre un menu d'édition (Dialog ou Popover)
- Ce menu contient :
  - Un **color picker** (palette de 8-12 couleurs prédéfinies + custom hex optionnel)
  - Un toggle **A / D** pour changer la position
  - Optionnel : bouton "Appliquer cette couleur à tout le trio"
- Au changement : update `color` et/ou `player_role` dans Supabase immédiatement

##### Palette de couleurs suggérée (8 couleurs lisibles avec texte blanc)
```ts
const PLAYER_COLORS = [
  '#2a7b88', // teal (défaut Cyclones)
  '#2563eb', // bleu
  '#16a34a', // vert
  '#ea580c', // orange
  '#dc2626', // rouge
  '#9333ea', // violet
  '#ca8a04', // jaune foncé
  '#64748b', // gris ardoise
];
```

#### Appliquer une couleur à tout le trio
- Raccourci : quand le coach change la couleur d'un joueur, proposer "Appliquer à tout le Trio X ?"
- Si accepté : mettre à jour la couleur de tous les joueurs du même `trio_number`

#### Assigner un joueur à un trio
Deux approches possibles (choisir la plus simple à implémenter) :

**Option A — Drag and drop (recommandé si faisable)**
- Le joueur peut être glissé d'un trio à un autre ou depuis "Non assignés"
- Utiliser `@dnd-kit/core` (compatible React)
- Au drop : mettre à jour `trio_number` et `trio_position` dans Supabase

**Option B — Menu contextuel / Select**
- Sur chaque joueur, un petit bouton ou select permet de choisir le trio
- Plus simple à implémenter, moins intuitif visuellement
- Peut servir de fallback mobile si le drag est compliqué sur tactile

#### Créer / supprimer un trio
- Bouton "+" pour ajouter un trio vide (incrémente le numéro max)
- Un trio vide (sans joueurs) peut être supprimé
- Un trio avec des joueurs ne peut pas être supprimé — il faut d'abord déplacer les joueurs
- Le nombre de trios n'est PAS limité

#### Validation visuelle
- Un trio avec moins de 3 joueurs affiche un indicateur subtil (bordure pointillée, ou slot vide)
- Un trio avec plus de 3 joueurs est techniquement possible mais affiche un avertissement léger
- Le nombre idéal est 3 joueurs par trio

### Garder le CRUD existant
- L'ajout d'un nouveau joueur se fait toujours via le même formulaire (nom + numéro)
- Ajouter au formulaire : sélection de la position (A/D) et de la couleur
- Un nouveau joueur est créé avec `trio_number = NULL` (dans "Non assignés")
- La suppression d'un joueur fonctionne comme avant

## Requête Supabase — Chargement du roster par trios
```ts
const { data: players } = await supabase
  .from('players')
  .select('*')
  .eq('team_id', teamId)
  .order('trio_number', { ascending: true, nullsFirst: false })
  .order('trio_position', { ascending: true });

// Grouper côté client :
const trios = new Map<number, Player[]>();
const unassigned: Player[] = [];

players?.forEach(p => {
  if (p.trio_number != null) {
    if (!trios.has(p.trio_number)) trios.set(p.trio_number, []);
    trios.get(p.trio_number)!.push(p);
  } else {
    unassigned.push(p);
  }
});
```

## Fonctions Supabase
```ts
async function assignToTrio(playerId: string, trioNumber: number, position: number) {
  await supabase.from('players')
    .update({ trio_number: trioNumber, trio_position: position })
    .eq('id', playerId);
}

async function removeFromTrio(playerId: string) {
  await supabase.from('players')
    .update({ trio_number: null, trio_position: 0 })
    .eq('id', playerId);
}

async function updatePlayerColor(playerId: string, color: string) {
  await supabase.from('players').update({ color }).eq('id', playerId);
}

async function updatePlayerRole(playerId: string, role: 'A' | 'D') {
  await supabase.from('players').update({ player_role: role }).eq('id', playerId);
}

async function applyColorToTrio(trioNumber: number, teamId: string, color: string) {
  await supabase.from('players').update({ color })
    .eq('team_id', teamId).eq('trio_number', trioNumber);
}
```

## Helper : texte lisible sur fond coloré
```ts
function getContrastTextColor(bgHex: string): 'white' | 'black' {
  const r = parseInt(bgHex.slice(1, 3), 16);
  const g = parseInt(bgHex.slice(3, 5), 16);
  const b = parseInt(bgHex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? 'black' : 'white';
}
```

## Tests à faire
1. Créer une équipe avec 9 joueurs → les assigner en 3 trios de 3
2. Changer la couleur d'un joueur → le background se met à jour immédiatement
3. Appliquer une couleur à tout le trio → les 3 joueurs changent
4. Changer A/D d'un joueur → le badge se met à jour
5. Le texte reste lisible sur toutes les couleurs (contraste auto)
6. Déplacer un joueur d'un trio à un autre → vérifier la persistence
7. Ajouter un nouveau joueur → "Non assignés" avec couleur par défaut
8. Roster avec 0 trios configurés → backward compatible
9. Tester sur mobile

## Ordre d'implémentation
1. Migration SQL (ajouter `trio_number`, `trio_position`, `color`, `player_role`)
2. Modifier la requête de chargement du roster (grouper par trio)
3. Modifier l'affichage du roster (blocs de trios + couleurs + badge A/D)
4. Ajouter le color picker et le toggle A/D dans le menu d'édition
5. Fonction "Appliquer couleur au trio"
6. Mécanisme d'assignation aux trios (drag-and-drop ou select)
7. Bouton ajouter/supprimer un trio
8. Tester backward compatibility

---

# Étape 2 — Gestion des remplaçants

## Prérequis
- Étape 1 complétée (trios, couleurs et positions dans le roster)

## Contexte
L'équipe a un noyau de joueurs permanents, mais à chaque match il y a des absents et des remplaçants. Le coach veut gérer ces remplaçants via le menu de l'équipe, séparément des joueurs permanents, pour ensuite les insérer dans le lineup d'un match spécifique (étape 3).

## Modifications à la base de données
```sql
ALTER TABLE players ADD COLUMN is_substitute BOOLEAN DEFAULT false;
```

### Pourquoi pas une table séparée ?
Un remplaçant a les mêmes données qu'un joueur (nom, numéro, couleur, position A/D). Un simple flag booléen est plus propre et simplifie les requêtes du lineup.

## Frontend — Modifier la page Roster

### Affichage
```
┌─────────────────────────────────┐
│  TRIO 1 ... TRIO 2 ... TRIO 3  │
│  (joueurs permanents)          │
├─────────────────────────────────┤
│  NON ASSIGNÉS                  │
│  ...                           │
├─────────────────────────────────┤
│  REMPLAÇANTS             [+ ▾] │
│  ┌──────────────────────────┐  │
│  │██ #99 Pat Bélanger  A 🔄│  │
│  │██ #44 Lou Mercier   D 🔄│  │
│  └──────────────────────────┘  │
└─────────────────────────────────┘
```

- Section collapsible "Remplaçants" en bas du roster
- Badge "Sub" ou icône 🔄, bordure pointillée
- Les remplaçants ont couleur et badge A/D comme les permanents
- Les remplaçants n'ont PAS de `trio_number`

### Ajouter un remplaçant
- Même formulaire (nom + numéro + couleur + A/D) avec toggle "Remplaçant"
- Ou : bouton "Ajouter un remplaçant" séparé

### Convertir un joueur
- Menu contextuel : "Passer en permanent" / "Passer en remplaçant"
- Update `is_substitute` dans Supabase

## Requête Supabase
```ts
const { data: players } = await supabase
  .from('players').select('*').eq('team_id', teamId)
  .order('trio_number', { ascending: true, nullsFirst: false })
  .order('trio_position', { ascending: true });

const permanents = players?.filter(p => !p.is_substitute) || [];
const substitutes = players?.filter(p => p.is_substitute) || [];
```

## Tests à faire
1. Ajouter un remplaçant → section "Remplaçants" (pas les trios)
2. Le remplaçant a sa couleur et badge A/D
3. Convertir remplaçant ↔ permanent → déplacement correct
4. Backward compatible

## Ordre d'implémentation
1. Migration SQL (`is_substitute`)
2. Modifier formulaire d'ajout (toggle remplaçant)
3. Modifier affichage (section Remplaçants)
4. Conversion permanent ↔ remplaçant
5. Tester

---

# Étape 3 — Lineup pré-match

## Prérequis
- Étapes 1 et 2 complétées
- Table `matches` existante dans Supabase

## Contexte
Avant chaque match, le coach confirme qui est présent, ajoute des remplaçants, et peut changer la position A/D d'un joueur pour ce match. Le Trio 1 du roster commence sur le jeu par défaut. L'écran de match (étape 4) charge ensuite seulement les joueurs confirmés.

## Modifications à la base de données

### Nouvelle table `match_lineup`
```sql
CREATE TABLE match_lineup (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
  player_id UUID REFERENCES players(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'bench' CHECK (status IN ('on_ice', 'bench')),
  player_role TEXT DEFAULT 'A' CHECK (player_role IN ('A', 'D')),
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(match_id, player_id)
);
CREATE INDEX idx_match_lineup_match ON match_lineup(match_id);
```
- `status` : 'on_ice' ou 'bench' — état pendant le match
- `player_role` : A/D pour CE match (copié depuis le roster, modifiable)
- `sort_order` : position dans la liste pour garder l'ordre après les drags

## Frontend — Écran de lineup

### Initialisation
```ts
async function initLineup(matchId: string, teamId: string) {
  const { data: permanents } = await supabase
    .from('players').select('*')
    .eq('team_id', teamId).eq('is_substitute', false);

  const lineupEntries = permanents
    ?.filter(p => p.trio_number != null)
    .map((p, index) => ({
      match_id: matchId,
      player_id: p.id,
      status: p.trio_number === 1 ? 'on_ice' : 'bench',
      player_role: p.player_role || 'A',
      sort_order: index,
    }));

  if (lineupEntries?.length) {
    await supabase.from('match_lineup').insert(lineupEntries);
  }
}
```

### UI
```
┌─────────────────────────────────┐
│  MATCH : Cyclones vs Thunder    │
│  Sam 12 juil. 18h30             │
├─────────────────────────────────┤
│  JOUEURS CONFIRMÉS              │
│  ☑ ██ #9  Alex Tremblay   [A]  │
│  ☑ ██ #12 Sam Bouchard    [D]  │
│  ☐ ██ #7  Charlie Dubois  [A]  │  ← ABSENT
│  ☑ ██ #4  Jordan Lavoie   [A]  │
│  ☑ ██ #15 Riley Gagnon    [D▼] │  ← tap pour changer A/D
│  ...                            │
├─────────────────────────────────┤
│  REMPLAÇANTS DISPONIBLES        │
│  [+ Ajouter] ██ #99 Pat   [A]  │
├─────────────────────────────────┤
│  [Démarrer le match →]          │
└─────────────────────────────────┘
```

#### Fonctionnalités
1. **Checkbox présences** : décocher = retirer du lineup
2. **Ajouter remplaçant** : insérer dans `match_lineup` avec status 'bench'
3. **Toggle A/D** : changer la position POUR CE MATCH seulement (dans `match_lineup`, pas dans `players`)
4. **Bouton "Démarrer le match"** : visible quand ≥3 joueurs confirmés

## Impact sur l'écran de match
```ts
// Charger depuis match_lineup au lieu de players :
const lineup = await supabase
  .from('match_lineup')
  .select('*, player:players(*)')
  .eq('match_id', matchId)
  .order('sort_order', { ascending: true });

// Fallback si pas de lineup :
if (!lineup?.length) {
  const players = await supabase.from('players').select('*').eq('team_id', teamId);
}
```

## Tests à faire
1. Ouvrir un match sans lineup → initialisé depuis le roster (Trio 1 = on_ice)
2. Décocher un joueur → retiré du lineup
3. Ajouter remplaçant → apparaît avec sa couleur
4. Changer A/D pour ce match → sauvé dans `match_lineup`, PAS dans `players`
5. Démarrer le match → seuls les joueurs du lineup apparaissent
6. Ré-ouvrir → lineup rechargé
7. Match sans lineup → fallback liste complète

## Ordre d'implémentation
1. Migration SQL (créer `match_lineup`)
2. Initialisation du lineup depuis le roster
3. UI de l'écran de lineup
4. Sauvegarde en temps réel
5. Modifier l'écran de match pour charger depuis `match_lineup`
6. Tester fallback

---

# Étape 4 — Écran de match avec 2 zones et drag

## Prérequis
- Étapes 1 et 3 complétées
- L'écran de match charge depuis `match_lineup`

## Contexte
Pendant un match, les changements sont fréquents et parfois sur le fly. Le coach glisse les joueurs entre 2 zones : SUR LE JEU (haut) et BANC (bas). Les couleurs permettent de repérer les groupes habituels d'un coup d'œil.

## Pas de modification à la base de données
Le drag met à jour `match_lineup.status` et `match_lineup.sort_order`.

## Frontend — Écran de match

### Structure visuelle
```
┌─────────────────────────────────────────┐
│  🟢 SUR LE JEU                          │
│  ┌────────────────────────────────────┐ │
│  │██ #9  Alex Tremblay  A  │ 🥅 │ 🏒 │ │  ← bg bleu
│  │██ #12 Sam Bouchard   D  │ 🥅 │ 🏒 │ │  ← bg bleu
│  │██ #99 Pat Bélanger   A  │ 🥅 │ 🏒 │ │  ← bg vert (sub)
│  └────────────────────────────────────┘ │
├─────────────────────────────────────────┤
│  ⬜ BANC                                │
│  ┌────────────────────────────────────┐ │
│  │██ #7  Charlie Dubois A  │ 🥅 │ 🏒 │ │  ← bg bleu
│  │██ #4  Jordan Lavoie  A  │ 🥅 │ 🏒 │ │  ← bg vert
│  │██ #15 Riley Gagnon   D  │ 🥅 │ 🏒 │ │  ← bg vert
│  │██ #22 Morgan Côté    A  │ 🥅 │ 🏒 │ │  ← bg vert
│  │██ #11 Jamie Roy      D  │ 🥅 │ 🏒 │ │  ← bg orange
│  │██ #18 Casey Lefebvre A  │ 🥅 │ 🏒 │ │  ← bg orange
│  └────────────────────────────────────┘ │
├─────────────────────────────────────────┤
│  [📋 Journal]  [⏸ Pénalités]           │
└─────────────────────────────────────────┘
```

### Drag-and-drop
- **Librairie** : `@dnd-kit/core` + `@dnd-kit/sortable`
- **Zone de drag** : nom/numéro/couleur/badge (côté gauche). Les boutons 🥅 et 🏒 à droite ne déclenchent PAS de drag
- **Du banc → Sur le jeu** : le joueur monte en haut
- **De Sur le jeu → Banc** : le joueur descend en bas

```ts
async function movePlayer(matchId: string, playerId: string, newStatus: 'on_ice' | 'bench') {
  await supabase.from('match_lineup')
    .update({ status: newStatus })
    .eq('match_id', matchId).eq('player_id', playerId);
}
```

### Limite sur le jeu
- Max 3 joueurs 'on_ice' (4 si gardien sorti)
- Si le coach glisse un 4ème sans sortir quelqu'un :
  - **Recommandé** : proposer "Quel joueur sort ?" avec choix parmi les 3 sur le jeu
  - Alternative : bloquer + toast "Maximum 3 joueurs"

### Boutons de stats sur tous les joueurs
Les boutons 🥅 et 🏒 sont visibles sur TOUS les joueurs (sur le jeu ET au banc). Raison : un but peut être attribué à un joueur qui vient juste de sortir.

### +/- automatique
Basé sur `status = 'on_ice'` au moment du but. Le drag met à jour le status immédiatement, donc le +/- est toujours correct.

### Contraintes UX mobile
- Press-and-hold ~300ms avant de déclencher le drag (éviter confusion avec scroll)
- Fallback si drag trop complexe : bouton ↑ (mettre sur le jeu) et ↓ (envoyer au banc)

## Tests à faire
1. Glisser joueur Banc → Sur le jeu → `status` = 'on_ice'
2. Glisser joueur Sur le jeu → Banc → `status` = 'bench'
3. 4ème joueur → comportement correct
4. Boutons 🥅 et 🏒 fonctionnels pendant/après drag
5. +/- correct après déplacements
6. Couleurs visibles, texte lisible
7. Mobile : drag ≠ scroll
8. Fallback sans lineup → liste plate

## Ordre d'implémentation
1. Installer `@dnd-kit/core` + `@dnd-kit/sortable`
2. Affichage 2 zones (Sur le jeu / Banc) avec couleurs et badges A/D
3. Drag-and-drop entre zones
4. Limite joueurs sur le jeu
5. Press-and-hold mobile
6. Tester interactions stats
7. Tester fallback

---

# Étape 5 — Horaire modifiable (CRUD matchs)

## Prérequis
- Table `matches` existante dans Supabase

## Contexte
Passer d'un affichage lecture seule (flux iCal) à un CRUD complet sur les matchs dans Supabase. Le flux iCal devient un outil d'import (étape 6).

## Modifications à la base de données
```sql
ALTER TABLE matches ADD COLUMN IF NOT EXISTS opponent TEXT;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS location TEXT;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS end_date TIMESTAMPTZ;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'manual';
CREATE INDEX IF NOT EXISTS idx_matches_team ON matches(team_id);
CREATE INDEX IF NOT EXISTS idx_matches_date ON matches(date);
```

## Frontend — Page Horaire

### Lire depuis Supabase
```ts
const { data: matches } = await supabase
  .from('matches').select('*').eq('team_id', teamId)
  .order('date', { ascending: true });
```

### Ajouter un match
- Bouton "Ajouter un match" → Dialog avec : date/heure (obligatoire), adversaire, lieu, notes
- Insert avec `source = 'manual'`

### Modifier un match
- Tap sur un match → Dialog pré-rempli → update Supabase

### Supprimer un match
- Bouton supprimer + confirmation AlertDialog
- `ON DELETE CASCADE` supprime aussi lineup et stats

## Tests à faire
1. Ajouter → apparaît à la bonne date
2. Modifier → persiste
3. Supprimer → disparaît + cascade
4. Tri correct, prochain match en highlight
5. Formulaire mobile-friendly

## Ordre d'implémentation
1. Migrer table `matches`
2. Lire depuis Supabase
3. Formulaire ajout
4. Formulaire édition
5. Suppression + confirmation
6. Tester

---

# Étape 6 — Import webcal avec approbation sélective

## Prérequis
- Étape 5 complétée
- Proxy iCal existant fonctionne

## Contexte
Import sélectif : fetch le calendrier, cocher les matchs voulus, importer dans Supabase.

## Modifications à la base de données
```sql
ALTER TABLE matches ADD COLUMN ical_uid TEXT;
CREATE INDEX idx_matches_ical_uid ON matches(ical_uid);
```

## Backend — `/api/ical/parse/route.ts`
- GET avec `teamId` en query param
- Récupère `webcal_url` depuis `teams`
- Parse VEVENT → JSON `ICalEvent[]`

```ts
interface ICalEvent {
  uid: string;
  summary: string;
  dtstart: string;
  dtend: string;
  location?: string;
  description?: string;
}
```

## Frontend — `ImportWebcalModal.tsx`
- Dialog avec liste d'événements + checkboxes
- Badge "Déjà importé" (grisé) si `ical_uid` existe
- Boutons "Tout cocher" / "Tout décocher"
- Compteur + bouton "Importer la sélection"

### Détection doublons
```ts
const existingUids = await supabase.from('matches')
  .select('ical_uid').eq('team_id', teamId)
  .not('ical_uid', 'is', null);
const existingSet = new Set(existingUids.data?.map(m => m.ical_uid));
```

### Import
```ts
async function importSelected(selectedEvents: ICalEvent[]) {
  const matchesToInsert = selectedEvents.map(e => ({
    team_id: teamId,
    date: e.dtstart,
    end_date: e.dtend,
    opponent: extractOpponent(e.summary, teamName),
    location: e.location || null,
    notes: e.description || null,
    ical_uid: e.uid,
    source: 'webcal',
  }));
  await supabase.from('matches').insert(matchesToInsert);
}
```

### Helper : extraire l'adversaire
```ts
function extractOpponent(summary: string, teamName: string): string {
  const separators = [' vs ', ' VS ', ' vs. ', ' @ ', ' contre '];
  for (const sep of separators) {
    if (summary.includes(sep)) {
      const parts = summary.split(sep);
      return parts.find(p => !p.toLowerCase().includes(teamName.toLowerCase()))?.trim() || summary;
    }
  }
  return summary;
}
```

## Tests à faire
1. Importer → matchs dans l'horaire
2. Ré-ouvrir → déjà importés grisés
3. Pas de doublons
4. Matchs manuels non affectés
5. Flux réel : `webcal://admin.nbhpa.com/sites/calendar.php?nbhpa_player_id=168608`

## Ordre d'implémentation
1. Migration SQL (`ical_uid`)
2. API route `/api/ical/parse`
3. Composant `ImportWebcalModal`
4. Bouton dans la page horaire
5. Tester

---

# Résumé des migrations SQL (toutes les étapes)

```sql
-- ÉTAPE 1 : Trios, couleurs et positions
ALTER TABLE players ADD COLUMN trio_number INTEGER;
ALTER TABLE players ADD COLUMN trio_position INTEGER DEFAULT 0;
ALTER TABLE players ADD COLUMN color TEXT DEFAULT '#2a7b88';
ALTER TABLE players ADD COLUMN player_role TEXT DEFAULT 'A' CHECK (player_role IN ('A', 'D'));

-- ÉTAPE 2 : Remplaçants
ALTER TABLE players ADD COLUMN is_substitute BOOLEAN DEFAULT false;

-- ÉTAPE 3 : Lineup pré-match (2 zones)
CREATE TABLE IF NOT EXISTS match_lineup (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
  player_id UUID REFERENCES players(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'bench' CHECK (status IN ('on_ice', 'bench')),
  player_role TEXT DEFAULT 'A' CHECK (player_role IN ('A', 'D')),
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(match_id, player_id)
);
CREATE INDEX IF NOT EXISTS idx_match_lineup_match ON match_lineup(match_id);

-- ÉTAPE 5 : Horaire modifiable
ALTER TABLE matches ADD COLUMN IF NOT EXISTS opponent TEXT;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS location TEXT;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS end_date TIMESTAMPTZ;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'manual';
CREATE INDEX IF NOT EXISTS idx_matches_team ON matches(team_id);
CREATE INDEX IF NOT EXISTS idx_matches_date ON matches(date);

-- ÉTAPE 6 : Import webcal
ALTER TABLE matches ADD COLUMN IF NOT EXISTS ical_uid TEXT;
CREATE INDEX IF NOT EXISTS idx_matches_ical_uid ON matches(ical_uid);
```

# Dépendances NPM

```bash
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
npm install ical.js  # ou node-ical (étape 6)
```
