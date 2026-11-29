/**
 * Pure tournament logic: fixture generators, bracket propagation, standings and scheduling.
 * Nothing in this file touches React or the store, so it is fully unit-testable.
 */
import type { Entry, Fixture, Format, Sched, Tournament } from './types';

/* ---------------------------------------------------------------- utilities */

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);

const pad = (n: number) => String(n).padStart(2, '0');

export const parseISO = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (iso: string, n: number) => {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
};
/** Inclusive number of days from a to b (1 when equal). */
export const daySpan = (a: string, b: string) =>
  Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 864e5) + 1;

export const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};
export const fromMin = (m: number) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;

export function shuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------------------------------------------------------------- stages */

export const KO_STAGES = ['Round of 64', 'Round of 32', 'Round of 16', 'Quarter-final', 'Semi-final', 'Final'];
export const isKO = (f: Pick<Fixture, 'stage'>) => KO_STAGES.includes(f.stage);
export const isLeagueStage = (f: Pick<Fixture, 'stage'>) => f.stage === 'League' || f.stage === 'Group';

export const roundName = (teams: number) =>
  teams <= 2 ? 'Final' : teams === 4 ? 'Semi-final' : teams === 8 ? 'Quarter-final' : `Round of ${teams}`;

export const stageOrder = (stage: string) => {
  if (stage === 'Group' || stage === 'League') return 0;
  const i = KO_STAGES.indexOf(stage);
  return i >= 0 ? 10 + i : 5;
};

/* ---------------------------------------------------------------- round robin */

/** Circle method. Returns rounds of [home, away] pairs; odd counts rest one entry per round. */
export function roundRobin(ids: string[]): [string, string][][] {
  if (ids.length < 2) return [];
  const list: (string | null)[] = [...ids];
  if (list.length % 2) list.push(null);
  const n = list.length;
  const rounds: [string, string][][] = [];
  let cur = list;
  for (let r = 0; r < n - 1; r++) {
    const pairs: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = cur[i];
      const b = cur[n - 1 - i];
      if (a && b) pairs.push(i === 0 && r % 2 ? [b, a] : [a, b]);
    }
    rounds.push(pairs);
    cur = [cur[0], cur[n - 1], ...cur.slice(1, n - 1)];
  }
  return rounds;
}

/* ---------------------------------------------------------------- knockout */

/** Standard bracket seed order, e.g. 8 -> [1,8,4,5,2,7,3,6]. */
export function seedOrder(size: number): number[] {
  let order = [1];
  while (order.length < size) {
    const m = order.length * 2;
    order = order.flatMap((s) => [s, m + 1 - s]);
  }
  return order;
}

export const nextPow2 = (n: number) => {
  let p = 1;
  while (p < n) p *= 2;
  return p;
};

type Side = { id?: string | null; src?: string; bye?: boolean };

/** Build every knockout round from first-round pairs. Later rounds start empty and fill via propagate(). */
export function buildKnockout(pairs: [Side, Side][]): Fixture[] {
  const out: Fixture[] = [];
  const size = pairs.length * 2;
  pairs.forEach(([A, B], s) => {
    const bye = !!(A.bye || B.bye);
    out.push({
      id: uid(), code: '', stage: roundName(size), round: 0, slot: s,
      a: A.bye ? null : A.id ?? null, b: B.bye ? null : B.id ?? null,
      srcA: A.src, srcB: B.src, done: bye, bye: bye || undefined,
    });
  });
  let teams = size / 2;
  for (let r = 1; teams >= 2; r++, teams /= 2) {
    for (let s = 0; s < teams / 2; s++) {
      out.push({ id: uid(), code: '', stage: roundName(teams), round: r, slot: s, a: null, b: null, done: false });
    }
  }
  return out;
}

/** Seeded pairs for a draw of `seeds` (index 0 = seed 1). Missing seeds become BYEs. */
export function seededPairs(seeds: Side[]): [Side, Side][] {
  const size = nextPow2(Math.max(2, seeds.length));
  const order = seedOrder(size);
  const at = (seed: number): Side => seeds[seed - 1] ?? { bye: true };
  const pairs: [Side, Side][] = [];
  for (let i = 0; i < size; i += 2) pairs.push([at(order[i]), at(order[i + 1])]);
  return pairs;
}

export const leagueQualifiers = (n: number) => (n >= 16 ? 8 : n >= 4 ? 4 : 2);
export const GROUP_LETTERS = ['A', 'B', 'C', 'D'];

/* ---------------------------------------------------------------- generate */

export type GenOptions = { groups: 2 | 4; shuffle: boolean; rng?: () => number; prefix?: string };
export type GenResult = { fixtures: Fixture[]; groupOf?: Record<string, string>; error?: string };

export function estimateMatches(format: Format, n: number, groups: 2 | 4 = 2): number {
  if (n < 2) return 0;
  const rr = (k: number) => (k * (k - 1)) / 2;
  if (format === 'rr') return rr(n);
  if (format === 'ko') return n - 1;
  if (format === 'lko') return rr(n) + leagueQualifiers(n) - 1;
  const sizes = GROUP_LETTERS.slice(0, groups).map((_, g) => Math.floor(n / groups) + (g < n % groups ? 1 : 0));
  return sizes.reduce((s, k) => s + rr(k), 0) + groups * 2 - 1;
}

export function minEntries(format: Format, groups: 2 | 4) {
  return format === 'gko' ? groups * 2 : format === 'lko' ? 3 : 2;
}

export function generateFixtures(format: Format, entries: Entry[], opt: GenOptions): GenResult {
  const rng = opt.rng ?? Math.random;
  const need = minEntries(format, opt.groups);
  if (entries.length < need) return { fixtures: [], error: `Add at least ${need} entries for this format.` };
  const ids = entries.map((e) => e.id);
  const ordered = opt.shuffle ? shuffle(ids, rng) : ids;
  let fixtures: Fixture[] = [];
  let groupOf: Record<string, string> | undefined;

  const league = (list: string[], stage: string, group?: string) =>
    roundRobin(list).map((round) =>
      round.map(([a, b]): Fixture => ({ id: uid(), code: '', stage, group, a, b, done: false })),
    );

  if (format === 'rr' || format === 'lko') {
    fixtures = league(ordered, 'League').flat();
    if (format === 'lko') {
      const q = leagueQualifiers(ids.length);
      const seeds = Array.from({ length: q }, (_, i) => ({ src: `L${i + 1}` }));
      fixtures.push(...buildKnockout(seededPairs(seeds)));
    }
  } else if (format === 'ko') {
    // Knockout seeding is always a random draw.
    const draw = shuffle(ids, rng).map((id) => ({ id }));
    fixtures = buildKnockout(seededPairs(draw));
  } else {
    const letters = GROUP_LETTERS.slice(0, opt.groups);
    const draw = opt.shuffle ? ordered : ids;
    groupOf = {};
    const buckets: string[][] = letters.map(() => []);
    draw.forEach((id, i) => {
      buckets[i % letters.length].push(id);
      groupOf![id] = letters[i % letters.length];
    });
    const perGroup = buckets.map((b, g) => league(b, 'Group', letters[g]));
    const maxRounds = Math.max(...perGroup.map((r) => r.length));
    for (let r = 0; r < maxRounds; r++) perGroup.forEach((rounds) => fixtures.push(...(rounds[r] ?? [])));
    const s = (x: string) => ({ src: x });
    const pairs: [Side, Side][] =
      opt.groups === 2
        ? [[s('A1'), s('B2')], [s('B1'), s('A2')]]
        : [[s('A1'), s('B2')], [s('C1'), s('D2')], [s('B1'), s('A2')], [s('D1'), s('C2')]];
    fixtures.push(...buildKnockout(pairs));
  }
  return { fixtures: assignCodes(fixtures, opt.prefix ?? 'M'), groupOf };
}

export function assignCodes(fixtures: Fixture[], prefix: string): Fixture[] {
  let n = 0;
  return fixtures.map((f) => ({ ...f, code: f.bye ? 'BYE' : `${prefix}-${pad(++n)}` }));
}

/* ---------------------------------------------------------------- results */

export function winnerOf(f: Fixture): string | null {
  if (f.bye) return f.a ?? f.b;
  if (!f.done || !f.a || !f.b) return null;
  const sa = f.scoreA ?? 0;
  const sb = f.scoreB ?? 0;
  if (sa > sb) return f.a;
  if (sb > sa) return f.b;
  if (f.winnerOverride === f.a || f.winnerOverride === f.b) return f.winnerOverride;
  return null;
}
export function loserOf(f: Fixture): string | null {
  const w = winnerOf(f);
  if (!w || f.bye) return null;
  return w === f.a ? f.b : f.a;
}

/* ---------------------------------------------------------------- standings */

export type Row = { id: string; p: number; w: number; d: number; l: number; sf: number; sa: number; diff: number; pts: number };

export function computeTable(
  ids: string[],
  fixtures: Fixture[],
  pts: { w: number; d: number; l: number },
  nameOf: (id: string) => string = (id) => id,
): Row[] {
  const rows = new Map<string, Row>(ids.map((id) => [id, { id, p: 0, w: 0, d: 0, l: 0, sf: 0, sa: 0, diff: 0, pts: 0 }]));
  const played = fixtures.filter((f) => f.done && !f.bye && f.a && f.b && rows.has(f.a) && rows.has(f.b));
  for (const f of played) {
    const A = rows.get(f.a!)!;
    const B = rows.get(f.b!)!;
    const sa = f.scoreA ?? 0;
    const sb = f.scoreB ?? 0;
    A.p++; B.p++;
    A.sf += sa; A.sa += sb; B.sf += sb; B.sa += sa;
    const w = winnerOf(f);
    if (w === f.a) { A.w++; B.l++; A.pts += pts.w; B.pts += pts.l; }
    else if (w === f.b) { B.w++; A.l++; B.pts += pts.w; A.pts += pts.l; }
    else { A.d++; B.d++; A.pts += pts.d; B.pts += pts.d; }
  }
  rows.forEach((r) => (r.diff = r.sf - r.sa));

  const h2h = (x: string, y: string) => {
    let px = 0, py = 0;
    for (const f of played) {
      if (!((f.a === x && f.b === y) || (f.a === y && f.b === x))) continue;
      const w = winnerOf(f);
      if (w === x) px += pts.w;
      else if (w === y) py += pts.w;
      else { px += pts.d; py += pts.d; }
    }
    return py - px;
  };

  return [...rows.values()].sort(
    (a, b) =>
      b.pts - a.pts ||
      b.w - a.w ||
      b.diff - a.diff ||
      h2h(a.id, b.id) ||
      nameOf(a.id).localeCompare(nameOf(b.id)),
  );
}

/** Group letters in play, derived from fixtures and stored assignment. */
export function groupsOf(t: Pick<Tournament, 'fixtures' | 'groupOf'>): string[] {
  const set = new Set<string>();
  t.fixtures.forEach((f) => f.stage === 'Group' && f.group && set.add(f.group));
  Object.values(t.groupOf ?? {}).forEach((g) => set.add(g));
  return [...set].sort();
}

export type Standing = { key: string; title: string; rows: Row[]; qualify: number };

export function standings(t: Tournament, nameOf: (id: string) => string): Standing[] {
  const leagueFx = t.fixtures.filter(isLeagueStage);
  const groups = groupsOf(t);
  if (groups.length) {
    return groups.map((g) => {
      const fx = leagueFx.filter((f) => f.group === g);
      const ids = new Set<string>();
      Object.entries(t.groupOf ?? {}).forEach(([id, gg]) => gg === g && ids.add(id));
      fx.forEach((f) => { f.a && ids.add(f.a); f.b && ids.add(f.b); });
      const valid = [...ids].filter((id) => t.entries.some((e) => e.id === id));
      return { key: g, title: `Group ${g}`, rows: computeTable(valid, fx, t.pts, nameOf), qualify: t.format === 'gko' ? 2 : 0 };
    });
  }
  const ids = t.entries.map((e) => e.id);
  const fx = leagueFx.length ? leagueFx : t.fixtures.filter((f) => !isKO(f));
  const qualify = t.format === 'lko' ? leagueQualifiers(ids.length) : 0;
  return [{ key: 'L', title: 'League table', rows: computeTable(ids, fx, t.pts, nameOf), qualify }];
}

/* ---------------------------------------------------------------- propagation */

/**
 * Fill knockout slots: first-round sources from completed standings, later rounds from
 * winners. If a slot's occupant changes, that match's result is cleared.
 */
export function propagate(t: Tournament, nameOf: (id: string) => string = (id) => id): Fixture[] {
  const fixtures = t.fixtures.map((f) => ({ ...f }));
  const leagueFx = fixtures.filter(isLeagueStage);
  const leagueDone = leagueFx.length > 0 && leagueFx.every((f) => f.done);
  let lookup: Record<string, string> = {};
  if (leagueDone) {
    for (const s of standings({ ...t, fixtures }, nameOf)) {
      const prefix = s.key === 'L' ? 'L' : s.key;
      s.rows.forEach((r, i) => (lookup[`${prefix}${i + 1}`] = r.id));
    }
  }
  const bracket = fixtures.filter((f) => f.round !== undefined && f.slot !== undefined);
  const at = (r: number, s: number) => bracket.find((f) => f.round === r && f.slot === s);
  const rounds = Math.max(-1, ...bracket.map((f) => f.round!));
  for (let r = 0; r <= rounds; r++) {
    for (const f of bracket.filter((x) => x.round === r)) {
      let a = f.a;
      let b = f.b;
      if (r === 0) {
        if (f.srcA) a = leagueDone ? lookup[f.srcA] ?? null : null;
        if (f.srcB) b = leagueDone ? lookup[f.srcB] ?? null : null;
      } else {
        const fa = at(r - 1, f.slot! * 2);
        const fb = at(r - 1, f.slot! * 2 + 1);
        a = fa ? winnerOf(fa) : null;
        b = fb ? winnerOf(fb) : null;
      }
      if (a !== f.a || b !== f.b) {
        f.a = a;
        f.b = b;
        if (!f.bye) {
          f.done = false;
          f.scoreA = f.scoreB = undefined;
          f.winnerOverride = undefined;
          f.detail = undefined;
        }
      }
    }
  }
  return fixtures;
}

/* ---------------------------------------------------------------- podium & status */

export type Podium = { gold?: string; silver?: string; bronze?: string; final: boolean; source: 'final' | 'table' | 'none' };

export function podium(t: Tournament, nameOf: (id: string) => string = (id) => id): Podium {
  const final = t.fixtures.find((f) => f.stage === 'Final');
  if (final) {
    const gold = winnerOf(final) ?? undefined;
    const silver = loserOf(final) ?? undefined;
    const semis = t.fixtures.filter((f) => f.stage === 'Semi-final');
    const semiLosers = semis.map((f) => ({ l: loserOf(f), w: winnerOf(f) })).filter((x) => x.l);
    const bronze = (semiLosers.find((x) => x.w === gold) ?? semiLosers[0])?.l ?? undefined;
    if (gold) return { gold, silver, bronze, final: true, source: 'final' };
    const st = standings(t, nameOf);
    if (st.length === 1 && st[0].rows.some((r) => r.p > 0)) {
      const [g, s, b] = st[0].rows;
      return { gold: g?.id, silver: s?.id, bronze: b?.id, final: false, source: 'table' };
    }
    return { final: false, source: 'none' };
  }
  const st = standings(t, nameOf)[0];
  if (!st || !st.rows.some((r) => r.p > 0)) return { final: false, source: 'none' };
  const real = t.fixtures.filter((f) => !f.bye);
  const [g, s, b] = st.rows;
  return { gold: g?.id, silver: s?.id, bronze: b?.id, final: real.length > 0 && real.every((f) => f.done), source: 'table' };
}

export type Status = 'Setup' | 'Live' | 'Completed';
export function statusOf(t: Tournament): Status {
  const real = t.fixtures.filter((f) => !f.bye);
  if (!real.length) return 'Setup';
  return real.every((f) => f.done) ? 'Completed' : 'Live';
}
export function progressOf(t: Tournament) {
  const real = t.fixtures.filter((f) => !f.bye);
  return { done: real.filter((f) => f.done).length, total: real.length };
}

/* ---------------------------------------------------------------- scheduling */

/** Fit `total` matches into `days`, deriving matches/day and venue count. */
export function deriveSched(total: number, days: number, time: string, gap: number) {
  const slotsAvail = Math.max(1, Math.floor((20 * 60 - toMin(time)) / gap));
  const perDay = Math.max(1, Math.ceil(total / Math.max(1, days)));
  const venues = Math.min(8, Math.max(1, Math.ceil(perDay / slotsAvail)));
  return { perDay, venues };
}

export function fixtureOrder(f: Fixture) {
  return stageOrder(f.stage) * 1000 + (f.round ?? 0) * 100;
}

export type ScheduleResult = { fixtures: Fixture[]; overflow: string[] };

/**
 * Greedy slot filler. Pending matches are placed in order; each venue holds one match per
 * slot, an entry never plays twice in one slot, and each knockout round starts after the
 * previous phase ends. Completed matches keep their slot.
 */
export function scheduleFixtures(fixtures: Fixture[], sched: Sched, end: string): ScheduleResult {
  const venues = Math.max(1, sched.venues);
  const perDay = Math.max(1, sched.perDay);
  const slotsPerDay = Math.max(1, Math.ceil(perDay / venues));
  const startMin = toMin(sched.time);
  const occ = new Map<number, { used: Set<number>; teams: Set<string> }>();
  const dayCount = new Map<number, number>();
  const cell = (i: number) => {
    if (!occ.has(i)) occ.set(i, { used: new Set(), teams: new Set() });
    return occ.get(i)!;
  };

  // Reserve slots used by completed matches.
  for (const f of fixtures) {
    if (!f.done || f.bye || !f.date || !f.time) continue;
    const day = daySpan(sched.start, f.date) - 1;
    const k = (toMin(f.time) - startMin) / sched.gap;
    if (day < 0 || !Number.isInteger(k) || k < 0 || k >= slotsPerDay) continue;
    const c = cell(day * slotsPerDay + k);
    c.used.add(f.venue ?? 1);
    f.a && c.teams.add(f.a);
    f.b && c.teams.add(f.b);
    dayCount.set(day, (dayCount.get(day) ?? 0) + 1);
  }

  const order = fixtures
    .map((f, i) => ({ f, i }))
    .filter(({ f }) => !f.done && !f.bye)
    .sort((x, y) => fixtureOrder(x.f) - fixtureOrder(y.f) || x.i - y.i);

  const placed = new Map<string, Partial<Fixture>>();
  let phaseKey = '';
  let phaseMin = 0;
  let lastIdx = -1;
  for (const { f } of order) {
    const key = `${stageOrder(f.stage)}:${f.round ?? 0}`;
    if (key !== phaseKey) {
      if (phaseKey && (isKO(f) || f.round !== undefined)) phaseMin = lastIdx + 1;
      phaseKey = key;
    }
    let idx = phaseMin;
    for (;;) {
      const day = Math.floor(idx / slotsPerDay);
      const c = cell(idx);
      const busy = (f.a && c.teams.has(f.a)) || (f.b && c.teams.has(f.b));
      if ((dayCount.get(day) ?? 0) < perDay && c.used.size < venues && !busy) break;
      idx++;
    }
    const day = Math.floor(idx / slotsPerDay);
    const c = cell(idx);
    let v = 1;
    while (c.used.has(v)) v++;
    c.used.add(v);
    f.a && c.teams.add(f.a);
    f.b && c.teams.add(f.b);
    dayCount.set(day, (dayCount.get(day) ?? 0) + 1);
    lastIdx = Math.max(lastIdx, idx);
    placed.set(f.id, {
      date: addDays(sched.start, day),
      time: fromMin(startMin + (idx % slotsPerDay) * sched.gap),
      venue: v,
    });
  }
  const out = fixtures.map((f) => (placed.has(f.id) ? { ...f, ...placed.get(f.id) } : f.bye ? { ...f, date: undefined, time: undefined, venue: undefined } : f));
  return { fixtures: out, overflow: out.filter((f) => !f.bye && f.date && f.date > end).map((f) => f.id) };
}

/** Ids of fixtures sharing date + time + venue with another fixture. */
export function clashes(fixtures: Fixture[]): Set<string> {
  const seen = new Map<string, string>();
  const out = new Set<string>();
  for (const f of fixtures) {
    if (f.bye || !f.date || !f.time) continue;
    const k = `${f.date}|${f.time}|${f.venue ?? 1}`;
    if (seen.has(k)) { out.add(f.id); out.add(seen.get(k)!); }
    else seen.set(k, f.id);
  }
  return out;
}

export function isDuplicate(fixtures: Fixture[], a: string, b: string, stage: string, exceptId?: string) {
  return fixtures.some(
    (f) => f.id !== exceptId && f.stage === stage &&
      ((f.a === a && f.b === b) || (f.a === b && f.b === a)),
  );
}

/** Recent results for an entry, oldest first: 'W' | 'D' | 'L'. */
export function formOf(id: string, fixtures: Fixture[], limit = 5): ('W' | 'D' | 'L')[] {
  return fixtures
    .filter((f) => f.done && !f.bye && (f.a === id || f.b === id))
    .sort((x, y) => `${x.date ?? ''}${x.time ?? ''}`.localeCompare(`${y.date ?? ''}${y.time ?? ''}`))
    .slice(-limit)
    .map((f) => {
      const w = winnerOf(f);
      return w === id ? 'W' : w ? 'L' : 'D';
    });
}
