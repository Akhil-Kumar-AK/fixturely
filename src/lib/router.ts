import { useEffect, useState } from 'react';

export const TABS = ['teams', 'fixtures', 'scores', 'table', 'bracket', 'schedule', 'podium'] as const;
export type Tab = (typeof TABS)[number];

/** A page inside one event (the part after /:slug). */
export type Route = { page: 'overview' } | { page: 'settings' } | { page: 'game'; id: string; tab: Tab };

/** Top-level location: /, /new, or /:slug/... */
export type Place = { kind: 'home' } | { kind: 'new' } | { kind: 'event'; slug: string; route: Route };

export function parsePath(path: string): Place {
  const parts = path.split('?')[0].split('/').filter(Boolean).map(decodeURIComponent);
  if (!parts.length) return { kind: 'home' };
  if (parts[0] === 'new') return { kind: 'new' };
  const slug = parts[0].toLowerCase();
  const rest = parts.slice(1);
  if (rest[0] === 'settings') return { kind: 'event', slug, route: { page: 'settings' } };
  if (rest[0] === 'game' && rest[1]) {
    const tab = (TABS as readonly string[]).includes(rest[2]) ? (rest[2] as Tab) : 'teams';
    return { kind: 'event', slug, route: { page: 'game', id: rest[1], tab } };
  }
  return { kind: 'event', slug, route: { page: 'overview' } };
}

/** Slug of the event currently open; set by the event shell so in-event links stay short. */
let currentSlug = '';
export const setCurrentSlug = (s: string) => { currentSlug = s; };

export const href = (r: Route, slug = currentSlug) =>
  `/${slug}` + (r.page === 'game' ? `/game/${r.id}/${r.tab}` : r.page === 'settings' ? '/settings' : '');

const EVT = 'fixturely:navigate';

export function go(path: string, replace = false, state: unknown = {}) {
  if (path === window.location.pathname && !replace) return;
  window.history[replace ? 'replaceState' : 'pushState'](state, '', path);
  window.dispatchEvent(new Event(EVT));
}

export const navigate = (r: Route) => go(href(r));

export function usePlace(): Place {
  const [place, setPlace] = useState(() => parsePath(window.location.pathname));
  useEffect(() => {
    const on = () => {
      setPlace(parsePath(window.location.pathname));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener(EVT, on);
    window.addEventListener('popstate', on);
    return () => { window.removeEventListener(EVT, on); window.removeEventListener('popstate', on); };
  }, []);
  return place;
}

/** Route inside the current event (overview when outside one). */
export function useRoute(): Route {
  const p = usePlace();
  return p.kind === 'event' ? p.route : { page: 'overview' };
}

/** Turn plain same-origin <a href="/..."> clicks into client-side navigation. */
export function interceptLinks() {
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('a');
    if (!a || a.target || a.hasAttribute('download')) return;
    const h = a.getAttribute('href');
    if (!h || !h.startsWith('/') || h.startsWith('//')) return;
    e.preventDefault();
    go(h);
  });
}
