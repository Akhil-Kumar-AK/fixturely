import { describe, expect, it } from 'vitest';
import type { Entry, Tournament } from './types';
import {
  clashes, computeTable, daySpan, formOf, deriveSched, estimateMatches, generateFixtures, isDuplicate,
  podium, propagate, roundRobin, scheduleFixtures, seedOrder, winnerOf,
} from './tournament';

const mk = (n: number): Entry[] =>
  Array.from({ length: n }, (_, i) => ({ id: `e${i + 1}`, name: `Team ${String.fromCharCode(65 + i)}`, dept: 'Ops', players: [] }));

const seq = () => {
  let s = 42;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
};

const tour = (over: Partial<Tournament>): Tournament => ({
  gameId: 'football', mode: 'team', format: 'rr', groups: 2, entries: [], fixtures: [],
  pts: { w: 3, d: 1, l: 0 }, sched: { start: '2026-12-01', time: '09:00', gap: 30, perDay: 6, venues: 2 },
  ...over,
});

describe('roundRobin (circle method)', () => {
  it.each([2, 3, 4, 5, 8, 9])('pairs every entry exactly once for %i entries', (n) => {
    const ids = mk(n).map((e) => e.id);
    const rounds = roundRobin(ids);
    const pairs = rounds.flat();
    expect(pairs.length).toBe((n * (n - 1)) / 2);
    const keys = new Set(pairs.map(([a, b]) => [a, b].sort().join('-')));
    expect(keys.size).toBe(pairs.length);
    pairs.forEach(([a, b]) => expect(a).not.toBe(b));
    // nobody plays twice in a round
    rounds.forEach((r) => {
      const seen = r.flat();
      expect(new Set(seen).size).toBe(seen.length);
    });
  });
});

describe('seedOrder', () => {
  it('builds a standard bracket', () => {
    expect(seedOrder(4)).toEqual([1, 4, 2, 3]);
    expect(seedOrder(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6]);
  });
});

describe('knockout with BYEs', () => {
  it('gives byes to top seeds and advances them', () => {
    const entries = mk(5);
    const t = tour({ format: 'ko', entries });
    const { fixtures } = generateFixtures('ko', entries, { groups: 2, shuffle: false, rng: seq() });
    const r0 = fixtures.filter((f) => f.round === 0);
    expect(r0.length).toBe(4);
    expect(r0.filter((f) => f.bye).length).toBe(3);
    expect(fixtures.filter((f) => !f.bye).length).toBe(entries.length - 1);
    const next = propagate({ ...t, fixtures });
    const r1 = next.filter((f) => f.round === 1);
    // two semis; byes already advanced into them
    const filled = r1.flatMap((f) => [f.a, f.b]).filter(Boolean);
    expect(filled.length).toBe(3);
  });

  it('advances winners to the final and crowns a champion', () => {
    const entries = mk(4);
    let t = tour({ format: 'ko', entries });
    t.fixtures = generateFixtures('ko', entries, { groups: 2, shuffle: false, rng: seq() }).fixtures;
    t.fixtures = t.fixtures.map((f) => (f.round === 0 ? { ...f, scoreA: 2, scoreB: 1, done: true } : f));
    t.fixtures = propagate(t);
    const final = t.fixtures.find((f) => f.stage === 'Final')!;
    expect(final.a && final.b).toBeTruthy();
    t.fixtures = t.fixtures.map((f) => (f.stage === 'Final' ? { ...f, scoreA: 0, scoreB: 0, winnerOverride: f.b!, done: true } : f));
    const p = podium(t);
    expect(p.final).toBe(true);
    expect(p.gold).toBe(final.b);
    expect(p.silver).toBe(final.a);
    expect(p.bronze).toBeTruthy();
  });

  it('clears downstream result when an earlier score changes', () => {
    const entries = mk(4);
    let t = tour({ format: 'ko', entries });
    t.fixtures = generateFixtures('ko', entries, { groups: 2, shuffle: false, rng: seq() }).fixtures;
    t.fixtures = propagate({ ...t, fixtures: t.fixtures.map((f) => (f.round === 0 ? { ...f, scoreA: 1, scoreB: 0, done: true } : f)) });
    t.fixtures = t.fixtures.map((f) => (f.stage === 'Final' ? { ...f, scoreA: 3, scoreB: 1, done: true } : f));
    const semi = t.fixtures.find((f) => f.round === 0 && f.slot === 0)!;
    t.fixtures = propagate({ ...t, fixtures: t.fixtures.map((f) => (f.id === semi.id ? { ...f, scoreA: 0, scoreB: 1 } : f)) });
    const final = t.fixtures.find((f) => f.stage === 'Final')!;
    expect(final.a).toBe(semi.b);
    expect(final.done).toBe(false);
  });
});

describe('groups + knockout', () => {
  it('fills semis from group standings once groups finish', () => {
    const entries = mk(8);
    let t = tour({ format: 'gko', entries, groups: 2 });
    const g = generateFixtures('gko', entries, { groups: 2, shuffle: false });
    t = { ...t, fixtures: g.fixtures, groupOf: g.groupOf };
    expect(t.fixtures.filter((f) => f.stage === 'Group').length).toBe(12);
    expect(t.fixtures.filter((f) => f.stage === 'Semi-final').every((f) => !f.a)).toBe(true);
    // lower id always wins
    t.fixtures = t.fixtures.map((f) =>
      f.stage === 'Group' ? { ...f, done: true, scoreA: f.a! < f.b! ? 2 : 0, scoreB: f.a! < f.b! ? 0 : 2 } : f,
    );
    t.fixtures = propagate(t);
    const semis = t.fixtures.filter((f) => f.stage === 'Semi-final');
    expect(semis.every((f) => f.a && f.b)).toBe(true);
    expect(semis[0].a).toBe('e1'); // A1
    expect(semis[0].b).toBe('e4'); // B2
  });

  it('estimates match counts', () => {
    expect(estimateMatches('rr', 6)).toBe(15);
    expect(estimateMatches('ko', 6)).toBe(5);
    expect(estimateMatches('lko', 6)).toBe(15 + 3);
    expect(estimateMatches('gko', 8, 2)).toBe(12 + 3);
  });

  it('rejects too few entries', () => {
    expect(generateFixtures('gko', mk(5), { groups: 4, shuffle: false }).error).toBeTruthy();
  });
});

describe('computeTable', () => {
  const pts = { w: 3, d: 1, l: 0 };
  const f = (a: string, b: string, sa: number, sb: number) => ({ id: a + b, code: '', stage: 'League', a, b, scoreA: sa, scoreB: sb, done: true });

  it('awards points and sorts by points, wins, diff', () => {
    const rows = computeTable(['x', 'y', 'z'], [f('x', 'y', 2, 0), f('y', 'z', 1, 1), f('z', 'x', 0, 3)], pts);
    expect(rows.map((r) => r.id)).toEqual(['x', 'y', 'z']);
    expect(rows[0]).toMatchObject({ p: 2, w: 2, pts: 6, diff: 5 });
    expect(rows[1]).toMatchObject({ d: 1, l: 1, pts: 1 });
  });

  it('breaks full ties by head-to-head then name', () => {
    // x and y identical on points, wins, diff — x beat y
    const rows = computeTable(['y', 'x', 'z', 'w'], [f('x', 'y', 1, 0), f('y', 'z', 1, 0), f('z', 'x', 1, 0), f('w', 'w2', 0, 0)], pts);
    const ids = rows.map((r) => r.id).filter((id) => id !== 'w');
    expect(ids.slice(0, 3).sort()).toEqual(['x', 'y', 'z']);
    const two = computeTable(['b', 'a'], [], pts, (id) => id);
    expect(two.map((r) => r.id)).toEqual(['a', 'b']);
  });

  it('respects tie-break winners on level scores', () => {
    const fx = { ...f('x', 'y', 1, 1), winnerOverride: 'y' };
    expect(winnerOf(fx)).toBe('y');
    const rows = computeTable(['x', 'y'], [fx], pts);
    expect(rows[0].id).toBe('y');
  });

  it('recalculates with a custom points system', () => {
    const rows = computeTable(['x', 'y'], [f('x', 'y', 1, 1)], { w: 1, d: 0.5, l: 0 });
    expect(rows[0].pts).toBe(0.5);
  });
});

describe('scheduling', () => {
  it('never clashes a venue or an entry and respects matches per day', () => {
    const entries = mk(6);
    const { fixtures } = generateFixtures('rr', entries, { groups: 2, shuffle: false });
    const sched = { start: '2026-12-01', time: '09:00', gap: 30, perDay: 5, venues: 2 };
    const out = scheduleFixtures(fixtures, sched, '2026-12-03');
    expect(clashes(out.fixtures).size).toBe(0);
    const byDay = new Map<string, number>();
    const bySlot = new Map<string, string[]>();
    out.fixtures.forEach((f) => {
      byDay.set(f.date!, (byDay.get(f.date!) ?? 0) + 1);
      const k = `${f.date}${f.time}`;
      bySlot.set(k, [...(bySlot.get(k) ?? []), f.a!, f.b!]);
    });
    byDay.forEach((n) => expect(n).toBeLessThanOrEqual(5));
    bySlot.forEach((ids) => expect(new Set(ids).size).toBe(ids.length));
    expect(out.overflow.length).toBe(0);
  });

  it('flags overflow beyond the event end', () => {
    const { fixtures } = generateFixtures('rr', mk(6), { groups: 2, shuffle: false });
    const out = scheduleFixtures(fixtures, { start: '2026-12-01', time: '09:00', gap: 30, perDay: 4, venues: 1 }, '2026-12-01');
    expect(out.overflow.length).toBe(11);
  });

  it('derives matches/day and venues from the event days', () => {
    expect(deriveSched(30, 3, '09:00', 60)).toEqual({ perDay: 10, venues: 1 });
    expect(deriveSched(60, 2, '09:00', 60)).toEqual({ perDay: 30, venues: 3 });
    expect(daySpan('2026-12-01', '2026-12-03')).toBe(3);
  });

  it('starts each knockout round after the previous one', () => {
    const { fixtures } = generateFixtures('ko', mk(8), { groups: 2, shuffle: false });
    const out = scheduleFixtures(fixtures, { start: '2026-12-01', time: '09:00', gap: 30, perDay: 8, venues: 4 }, '2026-12-05');
    const t = (stage: string) => out.fixtures.filter((f) => f.stage === stage).map((f) => f.date! + f.time!);
    const qf = t('Quarter-final').sort().at(-1)!;
    const sf = t('Semi-final').sort()[0];
    const fin = t('Final')[0];
    expect(sf > qf).toBe(true);
    expect(fin > sf).toBe(true);
  });
});

describe('duplicates', () => {
  it('detects reversed duplicate pairings in a stage', () => {
    const fx = [{ id: '1', code: '', stage: 'League', a: 'x', b: 'y', done: false }];
    expect(isDuplicate(fx, 'y', 'x', 'League')).toBe(true);
    expect(isDuplicate(fx, 'y', 'x', 'Final')).toBe(false);
    expect(isDuplicate(fx, 'y', 'x', 'League', '1')).toBe(false);
  });
});

describe('formOf', () => {
  it('lists the latest results oldest first', () => {
    const f = (id: string, a: string, b: string, sa: number, sb: number, date: string) => ({ id, code: '', stage: 'League', a, b, scoreA: sa, scoreB: sb, done: true, date });
    const fx = [f('1', 'x', 'y', 2, 0, '2026-12-01'), f('2', 'z', 'x', 1, 1, '2026-12-02'), f('3', 'x', 'z', 0, 3, '2026-12-03')];
    expect(formOf('x', fx)).toEqual(['W', 'D', 'L']);
    expect(formOf('x', fx, 2)).toEqual(['D', 'L']);
  });
});
