// ─── Types métier ────────────────────────────────────────────────────────────

export interface Team {
  id: string;
  name: string;
  logo_url: string | null;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  calendar_url: string | null;
  created_at: string;
}

export interface Player {
  id: string;
  team_id: string;
  name: string;
  number: number;
  trio_number: number | null;
  trio_position: number;
  color: string;
  player_role: 'A' | 'D' | 'G';
  is_substitute: boolean;
  created_at: string;
}

export type MatchStatus = "upcoming" | "live" | "finished";

export interface Match {
  id: string;
  team_id: string;
  opponent: string;
  date: string;
  end_date: string | null;
  score_us: number;
  score_them: number;
  status: MatchStatus;
  location: string | null;
  notes: string | null;
  source: string;
  ical_uid: string | null;
  created_at: string;
}

export interface ICalEvent {
  uid: string;
  summary: string;
  dtstart: string;  // ISO
  dtend: string | null;
  location: string;
  description: string;
}

export type EventType = "goal" | "assist" | "opponent_goal" | "penalty";

export interface MatchEvent {
  id: string;
  match_id: string;
  type: EventType;
  player_id: string | null;
  penalty_minutes: number | null;
  on_ice_player_ids: string[];
  created_at: string;
}

export interface MatchLineup {
  id: string;
  match_id: string;
  player_id: string;
  status: 'on_ice' | 'bench';
  player_role: 'A' | 'D' | 'G';
  sort_order: number;
  created_at: string;
}

export interface ScheduleEvent {
  start: Date;
  end: Date | null;
  summary: string;
  location: string;
  description: string;
}

// ─── Types Supabase Database ──────────────────────────────────────────────────
// Doit correspondre au format exact de GenericSchema / GenericTable de @supabase/supabase-js

export interface Database {
  public: {
    Tables: {
      teams: {
        Row: Team;
        Insert: Omit<Team, "id" | "created_at">;
        Update: Partial<Omit<Team, "id" | "created_at">>;
        Relationships: [];
      };
      players: {
        Row: Player;
        Insert: Omit<Player, "id" | "created_at">;
        Update: Partial<Omit<Player, "id" | "created_at">>;
        Relationships: [];
      };
      matches: {
        Row: Match;
        Insert: Omit<Match, "id" | "created_at"> & { end_date?: string | null; location?: string | null; notes?: string | null; source?: string };
        Update: Partial<Omit<Match, "id" | "created_at">>;
        Relationships: [];
      };
      match_events: {
        Row: MatchEvent;
        Insert: Omit<MatchEvent, "id" | "created_at">;
        Update: Partial<Omit<MatchEvent, "id" | "created_at">>;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
}
