import { describe, expect, it, vi } from 'vitest';

vi.stubEnv('VITE_SUPABASE_URL', '');
vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');

const { slugify, isEnded, deletionDate } = await import('./cloud');
const { parsePath, href } = await import('./router');

describe('event links', () => {
  it('turns company names into short url-safe slugs', () => {
    expect(slugify('Northwind Labs')).toBe('northwind-labs');
    expect(slugify('  Acme & Co. (India) ')).toBe('acme-co-india');
    expect(slugify('Café Müller')).toBe('cafe-muller');
    expect(slugify('A')).toBe('event-a');
    expect(slugify('New')).toBe('new-event');
    expect(slugify('x'.repeat(80)).length).toBeLessThanOrEqual(48);
  });

  it('parses event paths', () => {
    expect(parsePath('/')).toEqual({ kind: 'home' });
    expect(parsePath('/new')).toEqual({ kind: 'new' });
    expect(parsePath('/Northwind-Labs')).toEqual({ kind: 'event', slug: 'northwind-labs', route: { page: 'overview' } });
    expect(parsePath('/acme/settings')).toEqual({ kind: 'event', slug: 'acme', route: { page: 'settings' } });
    expect(parsePath('/acme/game/chess/table')).toEqual({ kind: 'event', slug: 'acme', route: { page: 'game', id: 'chess', tab: 'table' } });
    expect(parsePath('/acme/game/chess/nope')).toEqual({ kind: 'event', slug: 'acme', route: { page: 'game', id: 'chess', tab: 'teams' } });
  });

  it('builds links inside an event', () => {
    expect(href({ page: 'overview' }, 'acme')).toBe('/acme');
    expect(href({ page: 'game', id: 'football', tab: 'scores' }, 'acme')).toBe('/acme/game/football/scores');
  });

  it('expires links after the end date', () => {
    expect(isEnded('2026-11-30', '2026-11-30')).toBe(false);
    expect(isEnded('2026-11-30', '2026-12-01')).toBe(true);
    expect(deletionDate('2026-11-30')).toBe('2026-12-08');
  });
});
