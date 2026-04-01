// ─── Types métier ────────────────────────────────────────────────────────────

export interface Team {
  id: string;
  name: string;
  logo_url: string | null;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  created_at: string;
}

export interface Player {
  id: string;
  team_id: string;
  name: string;
  number: number;
  position: string | null;
  active: boolean;
  created_at: string;
}

export type MatchStatus = "upcoming" | "live" | "finished";

export interface Match {
  id: string;
  team_id: string;
  opponent: string;
  date: string;
  location: string | null;
  score_us: number;
  score_them: number;
  period: number;
  status: MatchStatus;
  created_at: string;
}

export type EventType = "goal" | "assist" | "opponent_goal" | "penalty";

export interface MatchEvent {
  id: string;
  match_id: string;
  type: EventType;
  player_id: string | null;
  assist_player_id: string | null;
  on_ice_player_ids: string[];
  penalty_duration: number | null;
  opponent_goal: boolean;
  timestamp: string;
  created_at: string;
}

// ─── Types Supabase Database ──────────────────────────────────────────────────

export interface Database {
  public: {
    Tables: {
      teams: {
        Row: Team;
        Insert: Omit<Team, "id" | "created_at">;
        Update: Partial<Omit<Team, "id" | "created_at">>;
      };
      players: {
        Row: Player;
        Insert: Omit<Player, "id" | "created_at">;
        Update: Partial<Omit<Player, "id" | "created_at">>;
      };
      matches: {
        Row: Match;
        Insert: Omit<Match, "id" | "created_at">;
        Update: Partial<Omit<Match, "id" | "created_at">>;
      };
      match_events: {
        Row: MatchEvent;
        Insert: Omit<MatchEvent, "id" | "created_at">;
        Update: Partial<Omit<MatchEvent, "id" | "created_at">>;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
