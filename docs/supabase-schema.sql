-- ============================================================
-- DekLineApp — Schéma Supabase
-- À exécuter dans le SQL Editor du dashboard Supabase
-- ============================================================

-- Extension UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── Table : teams ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS teams (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          TEXT NOT NULL,
  logo_url      TEXT,
  primary_color   TEXT NOT NULL DEFAULT '#132f38',
  secondary_color TEXT NOT NULL DEFAULT '#2a7b88',
  accent_color    TEXT NOT NULL DEFAULT '#7ecfd6',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Table : players ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS players (
  id        UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id   UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  name      TEXT NOT NULL,
  number    INT NOT NULL,
  position  TEXT,
  active    BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Table : matches ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS matches (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id     UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  opponent    TEXT NOT NULL,
  date        TIMESTAMPTZ NOT NULL,
  location    TEXT,
  score_us    INT NOT NULL DEFAULT 0,
  score_them  INT NOT NULL DEFAULT 0,
  period      INT NOT NULL DEFAULT 1,
  status      TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'live', 'finished')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Table : match_events ────────────────────────────────────
CREATE TABLE IF NOT EXISTS match_events (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id            UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  type                TEXT NOT NULL CHECK (type IN ('goal', 'assist', 'opponent_goal', 'penalty')),
  player_id           UUID REFERENCES players(id),
  assist_player_id    UUID REFERENCES players(id),
  on_ice_player_ids   UUID[] NOT NULL DEFAULT '{}',
  penalty_duration    INT,
  opponent_goal       BOOLEAN NOT NULL DEFAULT FALSE,
  timestamp           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Index pour les requêtes fréquentes ──────────────────────
CREATE INDEX IF NOT EXISTS idx_players_team_id ON players(team_id);
CREATE INDEX IF NOT EXISTS idx_matches_team_id ON matches(team_id);
CREATE INDEX IF NOT EXISTS idx_match_events_match_id ON match_events(match_id);
CREATE INDEX IF NOT EXISTS idx_match_events_player_id ON match_events(player_id);

-- ─── Storage bucket : logos ───────────────────────────────────
-- À créer dans Dashboard > Storage > New Bucket
-- Nom : logos
-- Public : true
-- Max file size : 5MB
-- Allowed MIME types : image/*

-- ─── Row Level Security (optionnel pour MVP) ──────────────────
-- Pour le MVP, désactiver RLS sur toutes les tables
ALTER TABLE teams DISABLE ROW LEVEL SECURITY;
ALTER TABLE players DISABLE ROW LEVEL SECURITY;
ALTER TABLE matches DISABLE ROW LEVEL SECURITY;
ALTER TABLE match_events DISABLE ROW LEVEL SECURITY;
