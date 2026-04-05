# PLAN-CORRECTIONS.md — DekLineApp

> Ce fichier décrit 6 corrections et améliorations à faire dans l'ordre.
> Implémenter dans l'ordre 1 → 6. Attendre confirmation entre chaque.
> Référence : CLAUDE.md et PLAN-MODIFICATIONS-V2.md pour le contexte.

---

# Correction 1 — Score non persisté en fin de match

## Problème
Quand un match se termine, `score_us` et `score_them` dans la table `matches` restent à 0–0. Le score est calculé côté client depuis les `match_events` mais n'est jamais écrit dans `matches`. Dans la liste de l'horaire, tous les matchs terminés affichent 0–0.

## Correction
Dans `hooks/use-match.ts` (ou là où la fonction "Terminer le match" est implémentée), ajouter un update Supabase qui persiste le score final AVANT de changer le status du match :

```ts
async function endMatch(matchId: string, scoreUs: number, scoreThem: number) {
  await supabase
    .from('matches')
    .update({
      score_us: scoreUs,
      score_them: scoreThem,
      status: 'completed',
    })
    .eq('id', matchId);
}
```

## Vérifications
- Le score affiché pendant le match (calculé depuis les events) doit correspondre à ce qui est sauvegardé
- Passer `scoreUs` et `scoreThem` depuis l'état local du match, pas recalculer
- Vérifier que la liste des matchs dans l'horaire affiche le score sauvegardé pour les matchs terminés
- Si le score est déjà affiché dans l'horaire via un composant, s'assurer qu'il lit `matches.score_us` et `matches.score_them`

## Test
1. Démarrer un match → marquer 3 buts pour, 1 but contre → terminer le match
2. Aller dans l'horaire → le match terminé doit afficher 3–1
3. Vérifier dans Supabase Table Editor que `score_us = 3` et `score_them = 1`

---

# Correction 2 — Lineup non rechargé après navigation

## Problème
Dans `hooks/use-match.ts`, la variable `lineupLoaded` reste `true` après qu'on quitte l'écran de match. Si on revient sur le même match ou un autre, le lineup ne se recharge pas depuis Supabase.

## Correction
Réinitialiser l'état du lineup quand le composant se démonte ou quand le `matchId` change :

```ts
// Dans le hook use-match ou dans le composant de la page match :
useEffect(() => {
  // Reset quand matchId change ou au démontage
  return () => {
    setLineupLoaded(false);
    setActiveLineup([]);
    // Reset tout état lié au lineup
  };
}, [matchId]);
```

Alternativement, si `lineupLoaded` est un ref, le remettre à `false` dans le cleanup du useEffect.

## Vérifications
- S'assurer que TOUS les états liés au match sont réinitialisés : lineup, events, score, onIce
- Ne pas casser le flow normal : démarrer un match → le lineup se charge → naviguer away → revenir → le lineup se recharge

## Test
1. Ouvrir le match A → vérifier que le lineup est là
2. Naviguer vers le roster (bouton retour)
3. Revenir sur le match A → le lineup doit être rechargé (pas vide, pas stale)
4. Ouvrir le match B → le lineup de B doit apparaître (pas celui de A)

---

# Correction 3 — onIce désynchronisé au démarrage

## Problème
Il y a deux sources de vérité pour "qui est sur le jeu" :
- `activeLineup` (depuis Supabase `match_lineup.status`)  
- `onIcePlayers` ou `onIce` (état local dans le hook)

Les deux sont maintenus en parallèle. Si le lineup est chargé depuis Supabase mais que l'état local `onIce` n'est pas mis à jour au même moment, les deux divergent. Ça peut causer des erreurs de +/- (le +/- utilise onIce pour savoir qui est sur le jeu au moment d'un but).

## Correction
Il faut une seule source de vérité. Le plus simple :

**Option A — Dériver onIce depuis activeLineup (recommandé)**
```ts
// Au lieu de maintenir un état séparé onIce :
const onIcePlayers = useMemo(() => 
  activeLineup.filter(entry => entry.status === 'on_ice').map(entry => entry.player_id),
  [activeLineup]
);
```
Supprimer `setOnIce` / `setOnIcePlayers` si c'est un état séparé. Le rendre dérivé de `activeLineup`.

**Option B — Si l'état séparé est nécessaire pour la performance**
S'assurer que chaque fois que `activeLineup` est mis à jour (chargement initial, changement de joueur), `onIce` est aussi mis à jour dans le même bloc :
```ts
// Chaque fois qu'on update activeLineup :
setActiveLineup(newLineup);
setOnIce(newLineup.filter(e => e.status === 'on_ice').map(e => e.player_id));
```

## Vérifications
- Quand un joueur monte sur le jeu (bouton ↑), il doit immédiatement être dans onIce
- Quand un joueur descend au banc (bouton ↓), il doit immédiatement sortir de onIce
- Le +/- doit être calculé UNIQUEMENT à partir des joueurs dans onIce au moment du but
- Pas de double state — une seule source de vérité

## Test
1. Démarrer un match → 3 joueurs sur le jeu
2. Marquer un but pour → les 3 joueurs sur le jeu doivent avoir +1
3. Descendre le joueur A au banc, monter le joueur B
4. Marquer un but contre → le joueur B doit avoir -1, le joueur A ne doit PAS avoir -1
5. Quitter et revenir sur le match → les bons joueurs sont sur le jeu et le +/- est correct

---

# Correction 4 — Position G (gardien) dans le frontend

## Problème
La base de données accepte `player_role = 'G'` (on a ajouté la contrainte), et les gardiens Thomas Chaput #35 et Mathieu Fiset #33 sont insérés avec `player_role = 'G'`. Mais le frontend ne connaît que 'A' et 'D' — le badge, le toggle, et le select de position ne supportent pas 'G'.

## Corrections à faire

### 1. Types TypeScript
Dans `lib/types.ts`, modifier le type `Player` :
```ts
// Changer :
player_role: 'A' | 'D';
// En :
player_role: 'A' | 'D' | 'G';
```
Faire la même chose pour `MatchLineup` si `player_role` y est typé.

### 2. Badge dans le roster
Le badge qui affiche A ou D doit aussi afficher G. Le style du badge G pourrait être différent (ex: couleur gris ardoise ou couleur spéciale).

### 3. Menu d'édition du joueur
Le toggle A/D dans le formulaire d'édition doit devenir un select à 3 options : A (Attaquant), D (Défenseur), G (Gardien).

### 4. Formulaire d'ajout de joueur
Même chose : le select de position doit inclure G.

### 5. Lineup pré-match
Le toggle A/D par match dans l'écran de lineup doit aussi supporter G.

### 6. Écran de match
Le badge A/D affiché sur chaque joueur pendant le match doit aussi montrer G.

### 7. Comportement spécial du gardien (optionnel mais recommandé)
- Le gardien ne devrait PAS avoir de bouton ↑/↓ (il est toujours sur le jeu, il ne change pas de ligne)
- Ou : le gardien est affiché dans une section séparée "Gardien" au-dessus de "Sur le jeu"
- Le gardien ne compte PAS dans la limite de 3 joueurs sur le jeu (c'est 3 joueurs + 1 gardien)
- Le gardien n'est PAS affecté par le +/- (optionnel — dans certaines ligues le gardien a un +/-, dans d'autres non)

Pour l'instant, le plus simple : afficher le badge G, ne pas changer le comportement de ↑/↓. Le gardien reste un joueur normal côté logique mais identifiable visuellement.

## Test
1. Ouvrir le roster d'une équipe → le gardien affiche le badge G (pas A)
2. Éditer un joueur → le select offre A, D et G
3. Créer un nouveau joueur avec position G → il est sauvegardé correctement
4. Ouvrir un match → le gardien affiche G dans le lineup et sur l'écran de match

---

# Correction 5 — Page stats fonctionnelle

## Problème
La page `/teams/[teamId]/stats` existe mais est vide ou minimale. Le coach a besoin de voir les statistiques de ses joueurs pour évaluer la performance.

## Implémentation

### Données
Calculer les stats depuis la table `match_events` pour le dernier match terminé de l'équipe :

```ts
// Charger le dernier match terminé
const { data: lastMatch } = await supabase
  .from('matches')
  .select('*')
  .eq('team_id', teamId)
  .eq('status', 'completed')
  .order('date', { ascending: false })
  .limit(1)
  .single();

// Charger les events de ce match
const { data: events } = await supabase
  .from('match_events')
  .select('*')
  .eq('match_id', lastMatch.id);
```

### Calcul des stats par joueur
```ts
interface PlayerStats {
  player_id: string;
  goals: number;      // count events type='goal_for' pour ce joueur
  assists: number;    // count events type='assist' pour ce joueur
  points: number;     // goals + assists
  plus_minus: number; // +1 pour chaque goal_for où le joueur est dans on_ice_player_ids
                      // -1 pour chaque goal_against où le joueur est dans on_ice_player_ids
  pim: number;        // sum penalty_minutes pour ce joueur
}
```

### UI
Tableau avec colonnes : `# | Joueur | B | A | PTS | +/- | PIM`
- Trié par PTS décroissant
- PTS en couleur accent
- +/- en vert (positif) ou rouge (négatif)
- PIM en orange
- En-tête : "Stats — [Adversaire] [Score]" avec la date du match
- Si aucun match terminé : message "Aucun match terminé pour le moment"

### Future (pas maintenant)
- Sélecteur de match (dropdown) pour voir les stats de n'importe quel match
- Stats cumulées de la saison

## Test
1. Terminer un match avec quelques buts et assists
2. Aller dans Stats → le tableau affiche les bonnes stats
3. Le tri par PTS fonctionne
4. Le +/- est correct (vérifié manuellement)
5. Sans aucun match terminé → message approprié

---

# Correction 6 — Timezone iCal

## Problème potentiel
Le parser iCal (`lib/ical-parser.ts`) peut mal interpréter les dates selon le format :
- `DTSTART:20250712T183000` (floating, heure locale) 
- `DTSTART:20250712T183000Z` (UTC)
- `DTSTART;TZID=America/Toronto:20250712T183000` (timezone explicite)

Le flux NBHPA (`webcal://admin.nbhpa.com/sites/calendar.php?nbhpa_player_id=168608`) utilise probablement l'heure locale Eastern, mais si le parser traite les dates comme UTC, les matchs afficheront une heure décalée de 4-5h.

## Diagnostic
Avant de corriger, tester avec le flux réel :
1. Importer un match depuis le webcal
2. Comparer l'heure affichée dans l'app avec l'heure réelle sur le site NBHPA
3. S'il y a un décalage → appliquer la correction

## Correction (si nécessaire)
Dans `lib/ical-parser.ts`, s'assurer que :

```ts
function parseICalDate(dateStr: string, tzid?: string): Date {
  // Si le format est "floating" (pas de Z, pas de TZID) :
  // → traiter comme heure locale (ne pas ajouter Z)
  if (!dateStr.endsWith('Z') && !tzid) {
    // Format: 20250712T183000 → 2025-07-12T18:30:00 (local)
    const year = dateStr.slice(0, 4);
    const month = dateStr.slice(4, 6);
    const day = dateStr.slice(6, 8);
    const hour = dateStr.slice(9, 11);
    const min = dateStr.slice(11, 13);
    const sec = dateStr.slice(13, 15) || '00';
    return new Date(`${year}-${month}-${day}T${hour}:${min}:${sec}`);
  }

  // Si UTC (Z) : traiter comme UTC
  if (dateStr.endsWith('Z')) {
    return new Date(dateStr.replace(
      /(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/,
      '$1-$2-$3T$4:$5:$6Z'
    ));
  }

  // Si TZID explicite : pour l'instant, traiter comme local
  // (plus complexe à gérer proprement — nécessiterait une lib de timezone)
  return new Date(dateStr.replace(
    /(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/,
    '$1-$2-$3T$4:$5:$6'
  ));
}
```

## Test
1. Importer depuis `webcal://admin.nbhpa.com/sites/calendar.php?nbhpa_player_id=168608`
2. Vérifier que les heures des matchs correspondent à la réalité
3. Vérifier les dates (pas de décalage de jour à cause du midnight UTC)
