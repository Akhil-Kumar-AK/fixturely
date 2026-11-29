import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { ArrowUpRight, CalendarDays, FileUp, Link2, LogOut, Plus, Trophy } from 'lucide-react';
import { createEvent, deletionDate, isEnded, listMyEvents, supabase, type EventSummary } from '../lib/cloud';
import { validateImport } from '../lib/store';
import { go } from '../lib/router';
import { toISO } from '../lib/tournament';
import type { AppState } from '../lib/types';
import { Crest, Empty, cx, fmtDate } from '../components/ui';

/** An import whose dates have passed travels to /new in the history entry, so the user can pick new dates. */
export const pendingImport = (): AppState | null => (window.history.state as { import?: AppState } | null)?.import ?? null;

/** Imports a file as a new event, or sends it to /new to pick fresh dates when it has ended. */
export async function importAsNewEvent(data: AppState) {
  if (isEnded(data.brand.end)) {
    go('/new', window.location.pathname === '/new', { import: data });
    return;
  }
  const row = await createEvent(data);
  go(`/${row.slug}`);
}

export function HomePage({ email }: { email?: string }) {
  const [events, setEvents] = useState<EventSummary[] | null>(null);
  const [err, setErr] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listMyEvents().then(setEvents).catch((e) => setErr(e.message || 'Could not load your events.'));
  }, []);

  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const data = validateImport(JSON.parse(await f.text()));
      if (!data) throw new Error('That file is not a Fixturely event export.');
      await importAsNewEvent(data);
    } catch (x) {
      setErr(x instanceof SyntaxError ? 'That file is not a Fixturely event export.' : (x as Error).message);
    }
  };

  const today = toISO(new Date());
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1100px] items-center gap-3 px-4 sm:px-6">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink text-white"><Trophy size={20} aria-hidden /></span>
          <span className="font-display text-lg font-extrabold">Fixturely</span>
          <div className="flex-1" />
          <span className="hidden truncate text-sm text-muted sm:inline">{email}</span>
          <button type="button" className="btn btn-ghost h-10 px-3" onClick={() => supabase.auth.signOut()}><LogOut size={16} aria-hidden /><span className="hidden sm:inline">Sign out</span></button>
        </div>
      </header>

      <main className="mx-auto max-w-[1100px] space-y-6 px-4 pb-16 pt-6 sm:px-6">
        <section className="relative overflow-hidden rounded-[28px] bg-[#0d0f14] p-6 text-white shadow-lift sm:p-8">
          <div className="absolute inset-0" style={{ background: 'radial-gradient(70% 90% at 100% 100%, rgba(228,87,46,.5), transparent 70%)' }} aria-hidden />
          <div className="pat pat-dots text-white opacity-[0.06]" aria-hidden />
          <div className="relative flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/60">Your events</div>
              <h1 className="mt-2 text-[34px] font-extrabold leading-[0.95] tracking-[-0.03em] sm:text-[46px]">Every event gets<br />its own link.</h1>
              <p className="mt-3 max-w-lg text-sm text-white/70">Links look like <span className="font-mono text-white">{window.location.host}/your-company</span> and stay open until the event's end date.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/20" onClick={() => fileRef.current?.click()}><FileUp size={16} aria-hidden />Import</button>
              <a href="/new" className="btn btn-primary"><Plus size={16} aria-hidden />New event</a>
              <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={onImport} aria-label="Import event file" />
            </div>
          </div>
        </section>

        {err && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800 ring-1 ring-red-200">{err}</p>}

        {events === null && !err && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-44 animate-pulse rounded-[24px] bg-white ring-1 ring-line" />)}</div>}

        {events?.length === 0 && (
          <Empty icon={<CalendarDays size={26} />} title="No events yet" body="Create your first event, or import a Fixturely export file." action={<a href="/new" className="btn btn-primary"><Plus size={16} aria-hidden />New event</a>} />
        )}

        {!!events?.length && (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => {
              const ended = isEnded(ev.end_date, today);
              const status = ended ? 'Ended' : today < ev.start_date ? 'Upcoming' : 'Running';
              return (
                <li key={ev.id}>
                  <a href={`/${ev.slug}`} className="lift group flex h-full flex-col overflow-hidden rounded-[24px] bg-white shadow-card ring-1 ring-line/70">
                    <div className="flex items-start gap-3 p-4">
                      <Crest name={ev.company} size={44} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-display text-lg font-extrabold leading-tight">{ev.name}</div>
                        <div className="truncate text-sm text-muted">{ev.company}</div>
                      </div>
                      <span className={cx('pill shrink-0', status === 'Running' ? 'bg-emerald-50 text-emerald-800' : status === 'Upcoming' ? 'bg-sky-50 text-sky-800' : 'bg-paper text-muted')}>{status}</span>
                    </div>
                    <div className="mt-auto space-y-2 border-t border-dashed border-line px-4 py-3 text-sm">
                      <div className="flex items-center gap-2 text-muted"><CalendarDays size={14} aria-hidden />{fmtDate(ev.start_date, { day: 'numeric', month: 'short' })} – {fmtDate(ev.end_date)}</div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-mono text-xs font-semibold"><Link2 size={13} aria-hidden />/{ev.slug}</span>
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ink text-white transition group-hover:rotate-45"><ArrowUpRight size={15} aria-hidden /></span>
                      </div>
                      {ended && <div className="text-xs font-medium text-amber-800">Read-only · deleted on {fmtDate(deletionDate(ev.end_date))}</div>}
                    </div>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
