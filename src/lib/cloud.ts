import { createClient, type Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import type { AppState } from './types';
import { toISO } from './tournament';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const cloudConfigured = Boolean(url && key);
export const supabase = cloudConfigured ? createClient(url!, key!) : (null as unknown as ReturnType<typeof createClient>);

/** Days an event stays available (read-only) after it ends before the daily job deletes it. */
export const GRACE_DAYS = 7;

export type EventRow = {
  id: string;
  slug: string;
  owner: string;
  company: string;
  name: string;
  start_date: string;
  end_date: string;
  state: AppState;
  updated_at: string;
};

export type EventSummary = Omit<EventRow, 'state' | 'owner'>;

/** Paths that can't be used as an event link. */
const RESERVED = new Set(['new', 'login', 'auth', 'api', 'assets', 'settings', 'game', 'admin', 'index', 'favicon']);

export function slugify(name: string) {
  const base = name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');
  const s = base.length >= 2 ? base : `event-${base || 'x'}`;
  return RESERVED.has(s) ? `${s}-event` : s;
}

export const isEnded = (endISO: string, today = toISO(new Date())) => today > endISO;

export const deletionDate = (endISO: string) => {
  const d = new Date(`${endISO}T00:00:00`);
  d.setDate(d.getDate() + GRACE_DAYS + 1);
  return toISO(d);
};

const columns = (s: AppState) => ({
  company: s.brand.company,
  name: s.brand.event,
  start_date: s.brand.start,
  end_date: s.brand.end,
  state: s,
});

export async function listMyEvents(): Promise<EventSummary[]> {
  const { data, error } = await supabase
    .from('events')
    .select('id, slug, company, name, start_date, end_date, updated_at')
    .order('start_date', { ascending: false });
  if (error) throw error;
  return data as EventSummary[];
}

export async function getEvent(slug: string): Promise<EventRow | null> {
  const { data, error } = await supabase.from('events').select('*').eq('slug', slug).maybeSingle();
  if (error) throw error;
  return data as EventRow | null;
}

/** Creates the event under the first free link: company-name, company-name-2, … */
export async function createEvent(state: AppState): Promise<EventRow> {
  const base = slugify(state.brand.company);
  for (let i = 1; i <= 30; i++) {
    const slug = i === 1 ? base : `${base}-${i}`;
    const { data, error } = await supabase.from('events').insert({ slug, ...columns(state) }).select('*').single();
    if (!error) return data as EventRow;
    if (error.code !== '23505') throw error; // anything other than "slug taken"
  }
  throw new Error('Could not find a free link for this company. Try a slightly different company name.');
}

export async function saveEvent(id: string, state: AppState) {
  const { error } = await supabase.from('events').update(columns(state)).eq('id', id);
  if (error) throw error;
}

export async function deleteEvent(id: string) {
  const { error } = await supabase.from('events').delete().eq('id', id);
  if (error) throw error;
}

export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    if (!cloudConfigured) return setSession(null);
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return session; // undefined while loading
}

export function downloadJSON(state: AppState) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${(state.brand.event || 'fixturely').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** Organiser's display name from sign-up, if they gave one. */
export const displayName = (user: { user_metadata?: Record<string, unknown> } | null | undefined) => {
  const n = user?.user_metadata?.full_name;
  return typeof n === 'string' && n.trim() ? n.trim() : null;
};

export async function updateDisplayName(name: string) {
  const { error } = await supabase.auth.updateUser({ data: { full_name: name.trim() } });
  if (error) throw error;
  await supabase.auth.refreshSession();
}
