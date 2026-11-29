export type Brand = {
  company: string;
  logo?: string;
  event: string;
  start: string; // yyyy-mm-dd
  end: string; // yyyy-mm-dd
  primary: string;
  secondary: string;
};

export type Entry = {
  id: string;
  name: string;
  dept: string;
  players: string[];
  captain?: string;
  vice?: string;
};

/** Extra, game-specific detail captured on the score sheet. */
export type ScoreDetail = {
  setsA?: number[];
  setsB?: number[];
  wktA?: number;
  wktB?: number;
};

export type Fixture = {
  id: string;
  code: string;
  stage: string;
  group?: string;
  a: string | null;
  b: string | null;
  date?: string;
  time?: string;
  venue?: number;
  scoreA?: number;
  scoreB?: number;
  winnerOverride?: string;
  done: boolean;
  bye?: boolean;
  /** Knockout bracket position (round 0 = first KO round). */
  round?: number;
  slot?: number;
  /** Seed source labels for knockout slots filled from standings, e.g. "A1", "L2". */
  srcA?: string;
  srcB?: string;
  detail?: ScoreDetail;
};

export type Format = 'rr' | 'ko' | 'lko' | 'gko';

export type Sched = { start: string; time: string; gap: number; perDay: number; venues: number };

export type Tournament = {
  gameId: string;
  mode: 'single' | 'team';
  format: Format;
  groups: 2 | 4;
  entries: Entry[];
  fixtures: Fixture[];
  pts: { w: number; d: number; l: number };
  sched: Sched;
  shuffle?: boolean;
  /** Set when the roster changes after fixtures were generated. */
  rosterDirty?: boolean;
  /** Group assignment (entry id -> group letter) used by gko. */
  groupOf?: Record<string, string>;
};

export type AppState = {
  brand: Brand;
  games: string[];
  tournaments: Record<string, Tournament>;
};
