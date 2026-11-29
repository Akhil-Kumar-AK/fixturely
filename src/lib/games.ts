import type { LucideIcon } from 'lucide-react';
import {
  CircleDot, Goal, Feather, CircleBounce, Disc3, ChessKnight, Volleyball,
  BicepsFlexed, SportShoe, Hand, Shirt, Gamepad2,
} from 'lucide-react';

export type ScoringKind = 'plain' | 'sets' | 'chess' | 'cricket';
export type Pattern = 'stripes' | 'dots' | 'grid' | 'chevron' | 'checker' | 'rings' | 'waves' | 'zig';
export type Field = 'pitch' | 'court' | 'board' | 'table' | 'arena' | 'oval';

export type GameDef = {
  id: string;
  name: string;
  short: string; // fixture code prefix
  entry: 'individual' | 'team' | 'both';
  squad: number;
  unit: string;
  draws: boolean;
  pts: { w: number; d: number; l: number };
  venue: string;
  accent: string;
  icon: LucideIcon;
  scoring: ScoringKind;
  /** sets: best-of N */
  bestOf?: number;
  /** football / foosball: pick a winner on a level score (penalties / tie-break) */
  tieBreak?: string;
  field: Field;
  pattern: Pattern;
  /** short tagline for hero banners */
  tag: string;
};

export const GAMES: GameDef[] = [
  { id: 'cricket', name: 'Cricket', short: 'CR', entry: 'team', squad: 11, unit: 'runs', draws: true, pts: { w: 2, d: 1, l: 0 }, venue: 'Pitch', accent: '#166534', icon: CircleDot, scoring: 'cricket', field: 'oval', tieBreak: 'Super over', pattern: 'stripes', tag: 'Runs, wickets, glory' },
  { id: 'football', name: 'Football', short: 'FB', entry: 'team', squad: 7, unit: 'goals', draws: true, pts: { w: 3, d: 1, l: 0 }, venue: 'Pitch', accent: '#0369a1', icon: Goal, scoring: 'plain', tieBreak: 'Penalties', field: 'pitch', pattern: 'stripes', tag: 'Ninety minutes of chaos' },
  { id: 'badminton', name: 'Badminton', short: 'BD', entry: 'both', squad: 2, unit: 'sets', draws: false, pts: { w: 2, d: 0, l: 0 }, venue: 'Court', accent: '#0d9488', icon: Feather, scoring: 'sets', bestOf: 3, field: 'court', pattern: 'grid', tag: 'Smash, drop, repeat' },
  { id: 'tabletennis', name: 'Table Tennis', short: 'TT', entry: 'both', squad: 2, unit: 'sets', draws: false, pts: { w: 2, d: 0, l: 0 }, venue: 'Table', accent: '#1d4ed8', icon: CircleBounce, scoring: 'sets', bestOf: 5, field: 'table', pattern: 'dots', tag: 'Spin to win' },
  { id: 'carrom', name: 'Carrom', short: 'CM', entry: 'both', squad: 2, unit: 'games', draws: false, pts: { w: 2, d: 0, l: 0 }, venue: 'Board', accent: '#b45309', icon: Disc3, scoring: 'sets', bestOf: 3, field: 'board', pattern: 'rings', tag: 'Flick it in' },
  { id: 'chess', name: 'Chess', short: 'CH', entry: 'individual', squad: 1, unit: 'points', draws: true, pts: { w: 1, d: 0.5, l: 0 }, venue: 'Board', accent: '#292524', icon: ChessKnight, scoring: 'chess', field: 'board', pattern: 'checker', tag: 'Every move matters' },
  { id: 'volleyball', name: 'Volleyball', short: 'VB', entry: 'team', squad: 6, unit: 'sets', draws: false, pts: { w: 2, d: 0, l: 0 }, venue: 'Court', accent: '#eab308', icon: Volleyball, scoring: 'sets', bestOf: 3, field: 'court', pattern: 'grid', tag: 'Bump, set, spike' },
  { id: 'tugofwar', name: 'Tug of War', short: 'TW', entry: 'team', squad: 8, unit: 'rounds', draws: false, pts: { w: 2, d: 0, l: 0 }, venue: 'Arena', accent: '#be123c', icon: BicepsFlexed, scoring: 'plain', field: 'arena', pattern: 'chevron', tag: 'Pull together' },
  { id: 'basketball', name: 'Basketball', short: 'BB', entry: 'team', squad: 5, unit: 'points', draws: false, pts: { w: 2, d: 0, l: 0 }, venue: 'Court', accent: '#ea580c', icon: SportShoe, scoring: 'plain', field: 'court', pattern: 'rings', tag: 'Nothing but net' },
  { id: 'throwball', name: 'Throwball', short: 'TB', entry: 'team', squad: 7, unit: 'points', draws: false, pts: { w: 2, d: 0, l: 0 }, venue: 'Court', accent: '#a21caf', icon: Hand, scoring: 'plain', field: 'court', pattern: 'grid', tag: 'Catch and fire' },
  { id: 'foosball', name: 'Foosball', short: 'FS', entry: 'both', squad: 2, unit: 'goals', draws: false, pts: { w: 2, d: 0, l: 0 }, venue: 'Table', accent: '#4d7c0f', icon: Shirt, scoring: 'plain', tieBreak: 'Golden goal', field: 'table', pattern: 'stripes', tag: 'Spin the rods' },
  { id: 'esports', name: 'E-sports (FIFA)', short: 'ES', entry: 'individual', squad: 1, unit: 'goals', draws: true, pts: { w: 3, d: 1, l: 0 }, venue: 'Arena', accent: '#6d28d9', icon: Gamepad2, scoring: 'plain', tieBreak: 'Penalties', field: 'arena', pattern: 'grid', tag: 'Press start' },
];

export const gameById = (id: string): GameDef => GAMES.find((g) => g.id === id) ?? GAMES[0];

export const entryWord = (g: GameDef, mode: 'single' | 'team') =>
  mode === 'team' ? 'Team' : 'Player';
