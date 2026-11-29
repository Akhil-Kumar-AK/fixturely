import { useEffect, useState } from 'react';
import { CalendarX2, Download, Home, Loader2, SearchX, Trash2 } from 'lucide-react';
import { createEvent, deleteEvent, deletionDate, downloadJSON, getEvent, isEnded, saveEvent, type EventRow } from '../lib/cloud';
import { emptyBrand, exportState, useStore, useSync } from '../lib/store';
import { go, navigate, setCurrentSlug, type Route } from '../lib/router';
import { inkOn, readableOnLight } from '../lib/theme';
import type { AppState, Brand } from '../lib/types';
import { Dialog, fmtDate } from '../components/ui';
import { Header } from '../components/Header';
import { Overview } from './Overview';
import { GamePage } from './GamePage';
import { Onboarding } from './Onboarding';
import { pendingImport, importAsNewEvent } from './Home';

export function applyBrand(brand: Pick<Brand, 'primary' | 'secondary'>, title = 'Fixturely') {
  const r = document.documentElement.style;
  r.setProperty('--brand', brand.primary);
  r.setProperty('--brand-ink', inkOn(brand.primary));
  r.setProperty('--brand-text', readableOnLight(brand.primary));
  r.setProperty('--secondary', brand.secondary);
  r.setProperty('--secondary-ink', inkOn(brand.secondary));
  document.title = title;
}

const DEFAULT_COLOURS = { primary: '#c2410c', secondary: '#1f6feb' };
export const useDefaultBrand = () => useEffect(() => applyBrand(DEFAULT_COLOURS), []);

/* ------------------------------------------------------------------ /new */

export function CreateEventPage() {
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState<string>();
  const imported = pendingImport();
  const importKey = imported ? JSON.stringify(imported.brand) : '';
  useEffect(() => {
    setNotice(undefined);
    const store = useStore.getState();
    store.reset();
    if (imported) {
      const today = new Date().toISOString().slice(0, 10);
      store.importState({ ...imported, brand: { ...imported.brand, start: today, end: today } });
      setNotice(`“${imported.brand.event}” has already ended. Pick new dates to bring it back with all its teams and results.`);
    }
    useStore.setState({ onboarded: false });
    setCurrentSlug('');
    setReady(true);
  }, [importKey]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ready) return null;
  return (
    <Onboarding
      key={imported ? 'import' : 'new'}
      startStep={notice ? 1 : 0}
      notice={notice}
      onCreate={async (state) => { const row = await createEvent(state); go(`/${row.slug}`); }}
      onImportFile={importAsNewEvent}
    />
  );
}

/* ------------------------------------------------------------------ /:slug */

type Load = { s: 'loading' } | { s: 'missing' } | { s: 'error'; msg: string } | { s: 'ready'; row: EventRow };

export function EventShell({ slug, route }: { slug: string; route: Route }) {
  const [load, setLoad] = useState<Load>({ s: 'loading' });
  const brand = useStore((s) => s.brand);
  const games = useStore((s) => s.games);

  useEffect(() => {
    let live = true;
    setLoad({ s: 'loading' });
    getEvent(slug)
      .then((row) => {
        if (!live) return;
        if (!row) return setLoad({ s: 'missing' });
        setCurrentSlug(row.slug);
        useStore.getState().importState(row.state);
        useSync.getState().set('idle');
        setLoad({ s: 'ready', row });
      })
      .catch((e) => live && setLoad({ s: 'error', msg: e.message || 'Could not load this event.' }));
    return () => { live = false; };
  }, [slug]);

  const row = load.s === 'ready' ? load.row : null;
  const ended = row ? isEnded(row.end_date) : false;

  useEffect(() => {
    if (row) applyBrand(brand, brand.event ? `${brand.event} · Fixturely` : 'Fixturely');
  }, [row, brand]);

  // Autosave: debounce store changes and write the whole event to Supabase.
  useEffect(() => {
    if (!row || ended) return;
    let timer: number | undefined;
    let last = JSON.stringify(exportState());
    const sync = useSync.getState();
    const flush = async () => {
      const state = exportState();
      const json = JSON.stringify(state);
      if (json === last) return sync.set('saved');
      sync.set('saving');
      try {
        await saveEvent(row.id, state);
        last = json;
        sync.set('saved');
      } catch (e) {
        sync.set('error', (e as Error).message);
        timer = window.setTimeout(flush, 5000);
      }
    };
    const unsub = useStore.subscribe((s, p) => {
      if (s.brand === p.brand && s.games === p.games && s.tournaments === p.tournaments) return;
      window.clearTimeout(timer);
      sync.set('saving');
      timer = window.setTimeout(flush, 700);
    });
    const warn = (e: BeforeUnloadEvent) => { if (useSync.getState().status !== 'saved' && useSync.getState().status !== 'idle') e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => { unsub(); window.clearTimeout(timer); window.removeEventListener('beforeunload', warn); void flush(); };
  }, [row, ended]);

  useEffect(() => {
    if (row && !ended && route.page === 'game' && !games.includes(route.id)) navigate({ page: 'overview' });
  }, [row, ended, route, games]);

  if (load.s === 'loading') return <Centered><Loader2 size={28} className="animate-spin text-muted" aria-label="Loading event" /></Centered>;
  if (load.s === 'missing') return <Missing slug={slug} />;
  if (load.s === 'error') return <Missing slug={slug} error={load.msg} />;
  if (ended) return <Ended row={load.row} />;
  if (route.page === 'settings') return <Onboarding editing />;

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
      <Header route={route} eventId={load.row.id} />
      <main id="main" className="mx-auto max-w-[1280px] px-4 pb-16 pt-5 sm:px-6">
        {route.page === 'game' && games.includes(route.id) ? <GamePage id={route.id} tab={route.tab} /> : <Overview />}
      </main>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="grid min-h-screen place-items-center px-4">{children}</div>;
}

function Missing({ slug, error }: { slug: string; error?: string }) {
  useDefaultBrand();
  return (
    <Centered>
      <div className="w-full max-w-md text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white shadow-card ring-1 ring-line"><SearchX size={28} aria-hidden /></span>
        <h1 className="mt-5 text-2xl font-extrabold">{error ? 'Something went wrong' : 'Event not found'}</h1>
        <p className="mt-2 text-sm text-muted">
          {error ?? <>There's no event at <b className="font-mono text-ink">/{slug}</b> on this account. It may belong to another organiser, or it was deleted after it ended.</>}
        </p>
        <a href="/" className="btn btn-primary mt-6"><Home size={16} aria-hidden />My events</a>
      </div>
    </Centered>
  );
}

function Ended({ row }: { row: EventRow }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const state: AppState = row.state ?? { brand: emptyBrand(), games: [], tournaments: {} };
  useEffect(() => applyBrand(state.brand, `${row.name} has ended · Fixturely`), [row]); // eslint-disable-line react-hooks/exhaustive-deps
  const remove = async () => {
    setBusy(true);
    try { await deleteEvent(row.id); go('/'); } finally { setBusy(false); }
  };
  return (
    <Centered>
      <div className="w-full max-w-lg overflow-hidden rounded-[28px] bg-white shadow-lift ring-1 ring-line">
        <div className="relative bg-[#0d0f14] p-7 text-white">
          <div className="absolute inset-0" style={{ background: 'radial-gradient(80% 90% at 100% 0%, var(--brand), transparent 70%)', opacity: 0.6 }} aria-hidden />
          <CalendarX2 size={30} className="relative" aria-hidden />
          <h1 className="relative mt-4 text-3xl font-extrabold leading-tight">{row.name} has ended</h1>
          <p className="relative mt-1 text-sm text-white/70">{row.company} · {fmtDate(row.start_date, { day: 'numeric', month: 'short' })} – {fmtDate(row.end_date)}</p>
        </div>
        <div className="space-y-4 p-6">
          <p className="text-sm text-muted">
            This link closed after the end date. Export the event to keep all teams, fixtures and results. It will be deleted on <b className="text-ink">{fmtDate(deletionDate(row.end_date))}</b>. You can import the file later as a new event with new dates.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={() => downloadJSON(state)}><Download size={16} aria-hidden />Export event (JSON)</button>
            <a href="/" className="btn btn-ghost"><Home size={16} aria-hidden />My events</a>
            <button type="button" className="btn btn-danger ml-auto" onClick={() => setConfirm(true)}><Trash2 size={16} aria-hidden />Delete now</button>
          </div>
        </div>
      </div>
      <Dialog
        open={confirm}
        title="Delete this event now?"
        onClose={() => setConfirm(false)}
        actions={<>
          <button type="button" className="btn btn-ghost" onClick={() => setConfirm(false)}>Cancel</button>
          <button type="button" className="btn bg-red-700 text-white hover:bg-red-800" disabled={busy} onClick={remove}>Delete event</button>
        </>}
      >
        This permanently removes {row.name} and its results from Fixturely. It can't be undone, so export it first if you might need it.
      </Dialog>
    </Centered>
  );
}
