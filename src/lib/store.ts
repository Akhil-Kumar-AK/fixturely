import { create } from 'zustand';
import type { AppState, Brand, Entry, Fixture, Tournament } from './types';
import { gameById } from './games';
import { propagate, toISO } from './tournament';

export const emptyBrand = (): Brand => {
  const today = toISO(new Date());
  return { company: '', event: '', start: today, end: today, primary: '#c2410c', secondary: '#1f6feb' };
};

export function newTournament(gameId: string, brand: Brand): Tournament {
  const g = gameById(gameId);
  return {
    gameId,
    mode: g.entry === 'individual' ? 'single' : 'team',
    format: 'rr',
    groups: 2,
    entries: [],
    fixtures: [],
    pts: { ...g.pts },
    sched: { start: brand.start, time: '09:00', gap: 45, perDay: 8, venues: 2 },
    shuffle: true,
  };
}

type Store = AppState & {
  onboarded: boolean;
  completeSetup: (brand: Brand, games: string[]) => void;
  patchTournament: (gameId: string, fn: (t: Tournament) => Partial<Tournament>) => void;
  setFixtures: (gameId: string, fixtures: Fixture[], extra?: Partial<Tournament>) => void;
  updateFixture: (gameId: string, id: string, patch: Partial<Fixture>) => void;
  addEntry: (gameId: string, e: Entry) => void;
  updateEntry: (gameId: string, e: Entry) => void;
  removeEntry: (gameId: string, id: string) => void;
  importState: (s: AppState) => void;
  reset: () => void;
};

const initial: AppState & { onboarded: boolean } = { brand: emptyBrand(), games: [], tournaments: {}, onboarded: false };

const nameLookup = (t: Tournament) => (id: string) => t.entries.find((e) => e.id === id)?.name ?? id;
const withPropagation = (t: Tournament): Tournament => ({ ...t, fixtures: propagate(t, nameLookup(t)) });

export const useStore = create<Store>()(
    (set) => ({
      ...initial,
      completeSetup: (brand, games) =>
        set((s) => {
          // Keep data for games that were switched off, so re-enabling restores it.
          const tournaments: Record<string, Tournament> = { ...s.tournaments };
          for (const id of games) {
            const prev = tournaments[id];
            if (!prev) tournaments[id] = newTournament(id, brand);
            else if (!prev.fixtures.length) tournaments[id] = { ...prev, sched: { ...prev.sched, start: brand.start } };
          }
          return { brand, games, tournaments, onboarded: true };
        }),
      patchTournament: (gameId, fn) =>
        set((s) => {
          const t = s.tournaments[gameId];
          if (!t) return {};
          const next = withPropagation({ ...t, ...fn(t) });
          return { tournaments: { ...s.tournaments, [gameId]: next } };
        }),
      setFixtures: (gameId, fixtures, extra) =>
        set((s) => {
          const t = s.tournaments[gameId];
          const next = withPropagation({ ...t, ...extra, fixtures });
          return { tournaments: { ...s.tournaments, [gameId]: next } };
        }),
      updateFixture: (gameId, id, patch) =>
        set((s) => {
          const t = s.tournaments[gameId];
          const fixtures = t.fixtures.map((f) => (f.id === id ? { ...f, ...patch } : f));
          return { tournaments: { ...s.tournaments, [gameId]: withPropagation({ ...t, fixtures }) } };
        }),
      addEntry: (gameId, e) =>
        set((s) => {
          const t = s.tournaments[gameId];
          return { tournaments: { ...s.tournaments, [gameId]: { ...t, entries: [...t.entries, e], rosterDirty: t.fixtures.length > 0 || t.rosterDirty } } };
        }),
      updateEntry: (gameId, e) =>
        set((s) => {
          const t = s.tournaments[gameId];
          return { tournaments: { ...s.tournaments, [gameId]: { ...t, entries: t.entries.map((x) => (x.id === e.id ? e : x)), rosterDirty: t.fixtures.length > 0 || t.rosterDirty } } };
        }),
      removeEntry: (gameId, id) =>
        set((s) => {
          const t = s.tournaments[gameId];
          return { tournaments: { ...s.tournaments, [gameId]: { ...t, entries: t.entries.filter((x) => x.id !== id), rosterDirty: t.fixtures.length > 0 || t.rosterDirty } } };
        }),
      importState: (data) => set({ brand: data.brand, games: data.games, tournaments: data.tournaments, onboarded: true }),
      reset: () => set({ ...initial, brand: emptyBrand(), games: [], tournaments: {} }),
    }),
);

/** Save status of the open event, shown in the header. */
export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error';
export const useSync = create<{ status: SyncStatus; error?: string; set: (status: SyncStatus, error?: string) => void }>()((set) => ({
  status: 'idle',
  set: (status, error) => set({ status, error }),
}));

export function exportState(): AppState {
  const { brand, games, tournaments } = useStore.getState();
  return { brand, games, tournaments };
}

export function validateImport(raw: unknown): AppState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<AppState>;
  if (!r.brand || typeof r.brand.company !== 'string' || !Array.isArray(r.games) || typeof r.tournaments !== 'object') return null;
  return r as AppState;
}

export const useTournament = (gameId: string) => useStore((s) => s.tournaments[gameId]);

export const entryName = (t: Tournament | undefined, id: string | null | undefined) =>
  (id && t?.entries.find((e) => e.id === id)?.name) || (id ? 'Removed entry' : 'TBD');
