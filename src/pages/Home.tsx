import { createPortal } from 'react-dom';
import { useEffect, useRef, useState, type ChangeEvent, type CSSProperties, type PointerEvent } from 'react';
import { ArrowUpRight, CalendarDays, Check, Copy, FileUp, LogOut, Pencil, Plus, Radio, Sparkles, Timer, UserPlus } from 'lucide-react';
import { createEvent, deletionDate, displayName, isEnded, listMyEvents, supabase, updateDisplayName, type EventSummary } from '../lib/cloud';
import type { User } from '@supabase/supabase-js';
import { validateImport } from '../lib/store';
import { go } from '../lib/router';
import { addDays, daySpan, toISO } from '../lib/tournament';
import { crestGradient, initials } from '../lib/theme';
import type { AppState } from '../lib/types';
import { GAMES } from '../lib/games';
import { IconOrb } from '../components/game-ui';
import { Crest, Dialog, TextField, cx, fmtDate } from '../components/ui';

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

type Status = 'Running' | 'Upcoming' | 'Ended';
const statusOf = (ev: EventSummary, today: string): Status => (isEnded(ev.end_date, today) ? 'Ended' : today < ev.start_date ? 'Upcoming' : 'Running');
const TONE: Record<Status, { dot: string; pill: string; bar: string }> = {
  Running: { dot: 'bg-emerald-400', pill: 'bg-emerald-50 text-emerald-800 ring-emerald-200', bar: '#34d399' },
  Upcoming: { dot: 'bg-sky-400', pill: 'bg-sky-50 text-sky-800 ring-sky-200', bar: '#38bdf8' },
  Ended: { dot: 'bg-white/40', pill: 'bg-paper text-muted ring-line', bar: 'rgba(255,255,255,.35)' },
};

function countdown(ev: EventSummary, today: string) {
  const s = statusOf(ev, today);
  if (s === 'Upcoming') { const n = daySpan(today, ev.start_date) - 1; return n === 1 ? 'Starts tomorrow' : `Starts in ${n} days`; }
  if (s === 'Running') { const n = daySpan(today, ev.end_date) - 1; return n === 0 ? 'Final day today' : n === 1 ? 'Ends tomorrow' : `${n} days to go`; }
  return `Deleted on ${fmtDate(deletionDate(ev.end_date), { day: 'numeric', month: 'short' })}`;
}

export function HomePage({ user }: { user: User }) {
  const name = displayName(user);
  const [events, setEvents] = useState<EventSummary[] | null>(null);
  const [err, setErr] = useState('');
  const [hot, setHot] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const hero = useRef<HTMLElement>(null);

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

  // cursor spotlight in the hero
  const spot = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  const today = toISO(new Date());
  const counts = { Running: 0, Upcoming: 0, Ended: 0 } as Record<Status, number>;
  events?.forEach((ev) => counts[statusOf(ev, today)]++);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1100px] items-center gap-3 px-4 sm:px-6">
          <img src="/favicon.svg" alt="" className="h-10 w-10 rounded-xl" />
          <span className="font-display text-lg font-extrabold">Fixturely</span>
          <div className="flex-1" />
          <NameChip user={user} name={name} />
          <button type="button" className="btn btn-ghost h-10 px-3" onClick={() => supabase.auth.signOut()}><LogOut size={16} aria-hidden /><span className="hidden sm:inline">Sign out</span></button>
        </div>
      </header>

      <main className="mx-auto max-w-[1100px] space-y-6 px-4 pb-16 pt-6 sm:px-6">
        {/* ---------- hero with cursor spotlight + season rail ---------- */}
        <section
          ref={hero}
          onPointerMove={spot}
          className="group/hero relative isolate overflow-hidden rounded-[32px] bg-[#0b0d12] text-white shadow-lift [--mx:70%] [--my:20%]"
        >
          <div className="pointer-events-none absolute inset-0 transition-opacity" style={{ background: 'radial-gradient(420px circle at var(--mx) var(--my), rgba(249,115,22,.28), transparent 60%)' }} aria-hidden />
          <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(60% 80% at 100% 100%, rgba(194,65,12,.45), transparent 70%)' }} aria-hidden />
          <div className="pat pat-dots text-white opacity-[0.06]" aria-hidden />
          {/* game orbs drifting along the top-right */}
          <div className="pointer-events-none absolute right-6 top-6 hidden gap-2 md:flex" aria-hidden>
            {GAMES.slice(0, 6).map((g, i) => <span key={g.id} className="floaty" style={{ animationDelay: `${i * 0.4}s`, ['--r' as string]: `${i % 2 ? 8 : -8}deg` } as CSSProperties}><IconOrb game={g} size={34} invert /></span>)}
          </div>

          <div className="relative p-6 sm:p-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] ring-1 ring-white/15"><Sparkles size={13} className="text-orange-300" aria-hidden />{name ? `Hey ${name.split(' ')[0]}, your season` : 'Your season'}</div>
            <h1 className="mt-4 text-[34px] font-extrabold leading-[0.92] tracking-[-0.04em] sm:text-[54px]">
              Every event,<br /><span className="text-outline text-orange-300">its own link.</span>
            </h1>
            <p className="mt-3 max-w-lg text-sm text-white/65">
              Links look like <span className="font-mono text-white">{window.location.host}/your-company</span> and stay open until the event's end date.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <a href="/new" className="btn btn-primary shine"><Plus size={16} aria-hidden />New event</a>
              <button type="button" className="btn bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/20" onClick={() => fileRef.current?.click()}><FileUp size={16} aria-hidden />Import</button>
              <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={onImport} aria-label="Import event file" />
              <div className="ml-auto flex gap-1.5 text-xs font-bold">
                {(['Running', 'Upcoming', 'Ended'] as Status[]).map((s) => (
                  <span key={s} className="inline-flex items-center gap-1.5 rounded-full bg-white/[.07] px-2.5 py-1.5 ring-1 ring-white/10">
                    <span className={cx('h-1.5 w-1.5 rounded-full', TONE[s].dot, s === 'Running' && counts.Running > 0 && 'animate-pulse')} />{counts[s]} {s.toLowerCase()}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {events && events.length > 0 && <SeasonRail events={events} today={today} hot={hot} setHot={setHot} />}
        </section>

        {err && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800 ring-1 ring-red-200">{err}</p>}

        {events === null && !err && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-52 animate-pulse rounded-[26px] bg-white ring-1 ring-line" />)}</div>}

        {events && (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => <EventPass key={ev.id} ev={ev} today={today} hot={hot === ev.id} setHot={setHot} />)}
            <li>
              <a href="/new" className="group flex h-full min-h-[230px] flex-col items-center justify-center gap-3 rounded-[26px] border-2 border-dashed border-line bg-white/50 p-6 text-center transition hover:-translate-y-1 hover:border-[var(--brand)] hover:bg-white">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-ink text-white shadow-lift transition duration-500 group-hover:rotate-180 group-hover:bg-[var(--brand)]"><Plus size={28} aria-hidden /></span>
                <span className="font-display text-lg font-extrabold">New event</span>
                <span className="text-sm text-muted">Four quick steps: company, dates, games and colours.</span>
                <span className="flex -space-x-2 pt-1" aria-hidden>{GAMES.slice(0, 5).map((g) => <span key={g.id} className="transition group-hover:-translate-y-1"><IconOrb game={g} size={26} /></span>)}</span>
              </a>
            </li>
          </ul>
        )}
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ organiser name */

function NameChip({ user, name }: { user: User; name: string | null }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(name ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const save = async () => {
    if (draft.trim().length < 2) return setErr('Enter your name');
    setBusy(true);
    try { await updateDisplayName(draft); setOpen(false); setErr(''); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <>
      {name ? (
        <button type="button" onClick={() => { setDraft(name); setOpen(true); }} title={user.email} className="group flex min-w-0 items-center gap-2 rounded-full py-1 pl-1 pr-3 transition hover:bg-paper" aria-label={`Signed in as ${name}. Edit name`}>
          <Crest name={name} size={32} />
          <span className="hidden max-w-[180px] truncate text-sm font-semibold sm:inline">{name}</span>
          <Pencil size={13} className="hidden text-muted opacity-0 transition group-hover:opacity-100 sm:block" aria-hidden />
        </button>
      ) : (
        <button type="button" onClick={() => setOpen(true)} title={user.email} className="btn btn-ghost h-10 px-3"><UserPlus size={16} aria-hidden /><span className="hidden sm:inline">Add your name</span></button>
      )}
      {createPortal(<Dialog
        open={open}
        title={name ? 'Edit your name' : 'What should we call you?'}
        onClose={() => setOpen(false)}
        actions={<>
          <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
        </>}
      >
        <p className="mb-3">Shown in the header instead of your email ({user.email}).</p>
        <TextField label="Your name" value={draft} onChange={(v) => { setDraft(v); setErr(''); }} placeholder="e.g. Priya Sharma" autoFocus error={err || undefined} onEnter={save} />
      </Dialog>, document.body)}
    </>
  );
}

/* ------------------------------------------------------------------ season rail */

function SeasonRail({ events, today, hot, setHot }: { events: EventSummary[]; today: string; hot: string | null; setHot: (id: string | null) => void }) {
  const first = [today, ...events.map((e) => e.start_date)].sort()[0];
  const last = [today, ...events.map((e) => e.end_date)].sort().at(-1)!;
  let from = addDays(first, -5);
  let to = addDays(last, 5);
  const span0 = daySpan(from, to);
  if (span0 < 28) { const pad = Math.ceil((28 - span0) / 2); from = addDays(from, -pad); to = addDays(to, pad); }
  const total = daySpan(from, to);
  const pos = (iso: string) => ((daySpan(from, iso) - 1) / total) * 100;
  const months: { label: string; at: number }[] = [];
  for (let i = 0; i < total; i++) {
    const d = addDays(from, i);
    if (d.endsWith('-01') || i === 0) months.push({ label: fmtDate(d, { month: 'short' }), at: pos(d) });
  }
  const lanes = events.slice(0, 6);

  return (
    <div className="relative border-t border-white/10 bg-black/25 px-6 pb-5 pt-4 sm:px-8">
      <div className="mb-3 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">
        <span>Season timeline</span><span className="hidden sm:inline">Hover or tap an event</span>
      </div>
      <div className="relative" style={{ height: 26 + lanes.length * 30 }}>
        {/* month ticks */}
        {months.map((m) => (
          <div key={m.label + m.at} className="absolute top-0 h-full border-l border-dashed border-white/10" style={{ left: `${m.at}%` }}>
            <span className="absolute -top-0.5 left-1.5 font-mono text-[10px] font-bold uppercase text-white/45">{m.label}</span>
          </div>
        ))}
        {/* today */}
        <div className="absolute top-0 z-10 h-full" style={{ left: `${pos(today)}%` }} aria-hidden>
          <div className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-orange-400/80" />
          <span className="absolute -top-1 -translate-x-1/2 rounded-full bg-orange-400 px-1.5 font-mono text-[9px] font-bold uppercase text-ink">Today</span>
          <span className="absolute bottom-0 h-2.5 w-2.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-orange-400"><span className="absolute inset-0 animate-ping rounded-full bg-orange-400" /></span>
        </div>
        {/* event bars */}
        {lanes.map((ev, i) => {
          const s = statusOf(ev, today);
          const left = pos(ev.start_date);
          const width = Math.max(((daySpan(ev.start_date, ev.end_date)) / total) * 100, 1.6);
          const on = hot === ev.id;
          return (
            <a
              key={ev.id}
              href={`/${ev.slug}`}
              onPointerEnter={() => setHot(ev.id)}
              onPointerLeave={() => setHot(null)}
              onFocus={() => setHot(ev.id)}
              onBlur={() => setHot(null)}
              className={cx('group absolute flex h-6 items-center rounded-full transition-all duration-300', on && 'z-20')}
              style={{ top: 22 + i * 30, left: `${left}%`, width: `${width}%`, minWidth: 14, background: TONE[s].bar, boxShadow: on ? `0 0 0 3px rgba(255,255,255,.9), 0 0 24px ${TONE[s].bar}` : undefined, transform: on ? 'scaleY(1.25)' : undefined }}
              aria-label={`${ev.name}, ${fmtDate(ev.start_date, { day: 'numeric', month: 'short' })} to ${fmtDate(ev.end_date)}`}
            >
              <span className={cx('pointer-events-none absolute left-full ml-2 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-bold transition', on ? 'bg-white text-ink' : 'text-white/80')} style={pos(ev.end_date) > 75 ? { left: 'auto', right: '100%', marginRight: 8, marginLeft: 0 } : undefined}>
                {ev.name}
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ event pass */

function EventPass({ ev, today, hot, setHot }: { ev: EventSummary; today: string; hot: boolean; setHot: (id: string | null) => void }) {
  const [tilt, setTilt] = useState({ x: 0, y: 0, gx: 50, gy: 50 });
  const [copied, setCopied] = useState(false);
  const s = statusOf(ev, today);
  const grad = crestGradient(ev.company);
  const url = `${window.location.origin}/${ev.slug}`;

  const move = (e: PointerEvent<HTMLLIElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    setTilt({ x: (0.5 - py) * 10, y: (px - 0.5) * 12, gx: px * 100, gy: py * 100 });
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked */ }
  };
  const days = daySpan(ev.start_date, ev.end_date);

  return (
    <li
      className="relative [perspective:900px]"
      onPointerMove={move}
      onPointerEnter={() => setHot(ev.id)}
      onPointerLeave={() => { setTilt({ x: 0, y: 0, gx: 50, gy: 50 }); setHot(null); }}
    >
      <div
        className={cx('relative h-full overflow-hidden rounded-[26px] bg-white shadow-card ring-1 transition-[transform,box-shadow] duration-200 ease-out', hot ? 'shadow-lift ring-[var(--brand)]/40' : 'ring-line/70')}
        style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) ${hot ? 'translateY(-4px)' : ''}`, transformStyle: 'preserve-3d' }}
      >
        {/* banner */}
        <div className="relative h-[104px] overflow-hidden text-white" style={{ background: grad.css }}>
          <div className="pat pat-stripes opacity-[0.12]" aria-hidden />
          <div className="pointer-events-none absolute inset-0 mix-blend-overlay transition-opacity duration-300" style={{ opacity: hot ? 1 : 0, background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,.7), transparent 45%), linear-gradient(115deg, transparent 30%, rgba(255,170,240,.35) 45%, rgba(140,240,255,.35) 55%, transparent 70%)` }} aria-hidden />
          <div className="text-outline pointer-events-none absolute -bottom-6 -right-2 font-display text-[96px] font-extrabold leading-none opacity-25" aria-hidden>{initials(ev.company)}</div>
          <div className="relative flex items-start justify-between p-4">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/20 font-display text-lg font-extrabold ring-2 ring-white/50 backdrop-blur">{initials(ev.company)}</span>
            <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ring-1', TONE[s].pill)}>
              {s === 'Running' ? <Radio size={12} className="animate-pulse" aria-hidden /> : s === 'Upcoming' ? <Timer size={12} aria-hidden /> : <CalendarDays size={12} aria-hidden />}{s}
            </span>
          </div>
        </div>
        {/* perforation */}
        <div className="relative h-0 border-t-2 border-dashed border-line" aria-hidden>
          <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-paper" />
          <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-paper" />
        </div>
        {/* body */}
        <div className="space-y-3 p-4 pt-4">
          <div>
            <div className="truncate font-display text-xl font-extrabold leading-tight">{ev.name}</div>
            <div className="truncate text-sm text-muted">{ev.company}</div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-paper px-3 py-2">
              <div className="font-bold uppercase tracking-wider text-muted">Dates</div>
              <div className="mt-0.5 font-semibold">{fmtDate(ev.start_date, { day: 'numeric', month: 'short' })} – {fmtDate(ev.end_date, { day: 'numeric', month: 'short' })}</div>
            </div>
            <div className={cx('rounded-xl px-3 py-2', s === 'Running' ? 'bg-emerald-50 text-emerald-900' : s === 'Upcoming' ? 'bg-sky-50 text-sky-900' : 'bg-amber-50 text-amber-900')}>
              <div className="font-bold uppercase tracking-wider opacity-70">{days} {days === 1 ? 'day' : 'days'}</div>
              <div className="mt-0.5 font-semibold">{countdown(ev, today)}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate rounded-xl border border-dashed border-line px-3 py-2 font-mono text-xs font-semibold">/{ev.slug}</span>
            <button type="button" onClick={copy} className="relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-paper text-ink transition hover:bg-line" aria-label={copied ? 'Link copied' : `Copy link to ${ev.name}`}>
              {copied ? <Check size={15} className="text-emerald-700" aria-hidden /> : <Copy size={15} aria-hidden />}
            </button>
            <a href={`/${ev.slug}`} className="relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-ink text-white transition hover:rotate-45" aria-label={`Open ${ev.name}`}><ArrowUpRight size={16} aria-hidden /></a>
          </div>
        </div>
        {/* whole-card link under the buttons */}
        <a href={`/${ev.slug}`} className="absolute inset-0" tabIndex={-1} aria-hidden />
      </div>
    </li>
  );
}
