# CLAUDE.md — DekLineApp

## Projet
Application mobile-first (PWA) de suivi de statistiques de dek hockey (ball hockey).
Sport 3v3 (possibilité 4 si gardien sorti). Coach gère 8-10 joueurs par équipe.

## Stack
- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS 4 + shadcn/ui + tw-animate-css
- Supabase (PostgreSQL + Storage)
- Barlow Condensed (Google Fonts) — italic bold pour le style sportif
- lucide-react pour les icônes
- @ducanh2912/next-pwa
- Déployé sur Vercel

## Commandes
- `npm run dev` — serveur de développement (http://localhost:3000)
- `npx tsc --noEmit` — vérifier les erreurs TypeScript
- `git push` — déclenche le déploiement automatique sur Vercel

## Structure
- `app/` — pages et routes API (App Router)
- `components/` — composants réutilisables (ui/, layout/, match/, teams/, players/, schedule/)
- `hooks/` — custom hooks pour accès données Supabase (use-teams, use-players, use-match, use-schedule)
- `lib/` — utilitaires (types.ts, supabase/client.ts, supabase/server.ts, ical-parser.ts)
- `public/` — manifest PWA, icônes

## Base de données Supabase
Tables : teams, players, matches, match_events
Storage bucket : logos

## Conventions
- Langue de l'interface : français
- Formatage dates : fr-CA
- Mobile-first : max-width 480px centré
- Dark mode par défaut
- Couleurs dynamiques par équipe via CSS variables (--team-primary, --team-secondary, --team-accent)
- Boutons touch-friendly minimum 40px
- Pattern hooks : même style que purchase-tracker (useTeams, usePlayers, etc.)

## Fichiers de référence
- `PLAN-DEK-HOCKEY-STATS.md` — specs détaillées, schéma DB, écrans, logique de match
- `dek-hockey-stats.jsx` — prototype React fonctionnel (référence visuelle et logique, ne pas copier tel quel)
