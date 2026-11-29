import type { CSSProperties } from 'react';
import { ArrowUpRight, Crown, Flame, Users } from 'lucide-react';
import { useStore, entryName } from '../lib/store';
import { gameById, type GameDef } from '../lib/games';
import type { Brand, Fixture, Tournament } from '../lib/types';
import { computeTable, daySpan, podium, progressOf, statusOf, toISO, type Status } from '../lib/tournament';
import { href } from '../lib/router';
import { Crest, StatusChip, TbdCrest, cx, fmtDate } from '../components/ui';
import { MatchMeter, Pattern, SectionTitle, accentVars } from '../components/game-ui';
import { Object3D } from '../components/Object3D';
import { usePointerTilt } from '../components/GameStage';
import { alpha, inkOn } from '../lib/theme';
import { fmtScore } from '../components/FixtureTicket';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

function countdown(start: string, end: string) {
  const today = toISO(new Date());
  if (today < start) return { n: daySpan(today, start) - 1, label: 'days to kick-off' };
  if (today > end) return { n: 0, label: 'event finished' };
  return { n: daySpan(today, end), label: daySpan(today, end) === 1 ? 'final day' : 'days left' };
}

export function Overview() {
  const brand = useStore((s) => s.brand);
  const games = useStore((s) => s.games);
  const tournaments = useStore((s) => s.tournaments);
  const list = games.map((id) => tournaments[id]).filter(Boolean);
  const totals = list.reduce((a, t) => { const p = progressOf(t); return { done: a.done + p.done, total: a.total + p.total }; }, { done: 0, total: 0 });
  const entries = list.reduce((a, t) => a + t.entries.length, 0);
  const statuses = list.map(statusOf);
  const live = statuses.filter((s) => s === 'Live').length;
  const done = statuses.filter((s) => s === 'Completed').length;
  const cd = countdown(brand.start, brand.end);

  return (
    <div className="space-y-6">
      {/* ---------- hero: stadium at night ---------- */}
      <Stadium brand={brand} list={list} totals={totals} entries={entries} live={live} done={done} cd={cd} />

      <Ticker list={list} />

      <SectionTitle over="The line-up" title="Games in play" right={<span className="text-sm text-muted">{live} live · {done} completed · {list.length - live - done} in setup</span>} />

      <section aria-label="Games" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((t) => <Topper key={t.gameId} t={t} />)}
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ hero: stadium */

type StadiumProps = { brand: Brand; list: Tournament[]; totals: { done: number; total: number }; entries: number; live: number; done: number; cd: { n: number; label: string } };

/**
 * Night-time stadium scene: sweeping floodlights, a brand-coloured pitch in perspective,
 * the games' 3D objects standing on it as links, and an LED jumbotron with the event numbers.
 */
function Stadium({ brand, list, totals, entries, live, done, cd }: StadiumProps) {
  const { handlers, tilt } = usePointerTilt(3, 5);
  const pct = totals.total ? Math.round((totals.done / totals.total) * 100) : 0;
  const players = list.slice(0, 6);
  const c = brand.primary;
  const led = [
    { k: 'played', s: 'played', v: `${pct}%`, tone: 'text-amber-300' },
    { k: 'live', s: 'live', v: live, tone: 'text-emerald-300' },
    { k: 'done', s: 'done', v: done, tone: 'text-sky-300' },
    { k: 'entries', s: 'entries', v: entries, tone: 'text-white' },
    { k: cd.label, s: cd.n === 0 ? 'over' : 'days', v: cd.n, tone: 'text-rose-300' },
  ];

  return (
    <section {...handlers} aria-label={`${brand.event} overview`} className="relative isolate h-[500px] overflow-hidden rounded-[32px] bg-[#07090d] text-white shadow-lift sm:h-[460px]">
      {/* sky */}
      <div className="absolute inset-0" style={{ background: `radial-gradient(90% 60% at 50% 100%, ${alpha(c, 0.55)}, transparent 70%), radial-gradient(60% 50% at 50% 0%, #1b2030, transparent 70%)` }} aria-hidden />
      <div className="pat pat-dots text-white opacity-[0.05]" style={{ backgroundSize: '26px 26px' }} aria-hidden />

      {/* floodlights */}
      {(['left', 'right'] as const).map((side) => (
        <div key={side} aria-hidden>
          <div className={cx('absolute top-6 h-[200%] w-[150%] origin-top-left', side === 'left' ? 'left-[7%]' : 'right-[7%] origin-top-right')} style={{ background: `conic-gradient(from ${side === 'left' ? 140 : 190}deg at ${side === 'left' ? '0% 0%' : '100% 0%'}, transparent 0deg, rgba(255,255,255,.16) 9deg, rgba(255,255,255,.05) 18deg, transparent 26deg)`, animation: `beam-${side} 7s ease-in-out infinite alternate`, mixBlendMode: 'screen' }} />
          <div className={cx('absolute top-4 grid grid-cols-4 gap-1 rounded-md bg-[#1d2230] p-1.5 shadow-[0_0_40px_10px_rgba(255,255,255,.25)]', side === 'left' ? 'left-[5%]' : 'right-[5%]')}>
            {Array.from({ length: 8 }, (_, i) => <span key={i} className="h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_6px_2px_rgba(255,255,255,.8)]" style={{ animation: `o3d-glow ${2 + (i % 3) * 0.4}s ease-in-out ${i * 0.15}s infinite` }} />)}
          </div>
        </div>
      ))}

      {/* pitch in perspective */}
      <div className="absolute inset-x-0 bottom-0 h-[46%] [perspective:520px]" aria-hidden>
        <div className="absolute bottom-[-40%] left-1/2 h-[190%] w-[170%] origin-bottom transition-transform duration-500 ease-out sm:w-[130%]"
          style={{ transform: `translateX(calc(-50% + ${tilt.y * 6}px)) rotateX(${60 + tilt.x}deg)`, background: `repeating-linear-gradient(90deg, ${alpha(c, 0.95)} 0 9%, ${alpha(c, 0.78)} 9% 18%)`, boxShadow: 'inset 0 40px 60px -20px rgba(0,0,0,.6)' }}>
          <div className="absolute inset-[5%] border-[3px] border-white/60" />
          <div className="absolute inset-y-[5%] left-1/2 w-[3px] -translate-x-1/2 bg-white/60" />
          <div className="absolute left-1/2 top-1/2 h-[26%] w-[16%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-[3px] border-white/60" />
          <div className="absolute inset-y-[30%] left-[5%] w-[9%] border-[3px] border-l-0 border-white/60" />
          <div className="absolute inset-y-[30%] right-[5%] w-[9%] border-[3px] border-r-0 border-white/60" />
        </div>
        <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#07090d] to-transparent" />
      </div>

      {/* headline */}
      <div className="pointer-events-none relative mx-auto max-w-3xl px-5 pt-14 text-center sm:pt-10">
        <div className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] font-bold uppercase tracking-[0.24em] text-white/70">
          <Flame size={13} className="text-amber-300" aria-hidden />{greeting()}, {brand.company}
          <span className="text-white/30">/</span>
          <span>{fmtDate(brand.start, { day: 'numeric', month: 'short' })} – {fmtDate(brand.end, { day: 'numeric', month: 'short' })}</span>
        </div>
        <h1 className="mt-3 text-[40px] font-extrabold leading-[0.92] tracking-[-0.04em] sm:text-[64px]" style={{ textShadow: `0 0 42px ${alpha(c, 0.9)}, 0 2px 0 rgba(0,0,0,.4)` }}>
          {brand.event}
        </h1>
        {/* LED jumbotron */}
        <div className="relative mx-auto mt-5 max-w-[620px] overflow-hidden rounded-2xl bg-black/70 px-3 py-2.5 ring-1 ring-white/15 shadow-[0_0_30px_-6px_rgba(0,0,0,.9)]" role="img" aria-label={`${pct}% of matches played, ${live} live, ${done} done, ${entries} entries, ${cd.n} ${cd.label}`}>
          <dl className="grid grid-cols-5 divide-x divide-white/10">
            {led.map((x) => (
              <div key={x.k} className="min-w-0 px-1">
                <dd className={cx('font-mono text-lg font-bold leading-none tracking-wider sm:text-2xl', x.tone)} style={{ textShadow: '0 0 10px currentColor' }}>{x.v}</dd>
                <dt className="mt-1 truncate text-[9px] font-bold uppercase tracking-[0.04em] text-white/50 sm:text-[10px] sm:tracking-[0.14em]"><span className="sm:hidden">{x.s}</span><span className="hidden sm:inline">{x.k}</span></dt>
              </div>
            ))}
          </dl>
          <div className="pointer-events-none absolute inset-0 opacity-50" style={{ backgroundImage: 'radial-gradient(transparent 1px, rgba(0,0,0,.55) 1.4px)', backgroundSize: '3px 3px' }} aria-hidden />
          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/10" aria-hidden><div className="h-full transition-[width] duration-1000" style={{ width: `${pct}%`, background: c, boxShadow: `0 0 10px ${c}` }} /></div>
        </div>
      </div>

      {/* games on the pitch */}
      <ul className="absolute inset-x-0 bottom-5 flex items-end justify-center gap-1 px-3 sm:bottom-6 sm:gap-4" style={{ transform: `translateX(${tilt.y * 3}px)` }}>
        {players.map((t, i) => {
          const g = gameById(t.gameId);
          const st = statusOf(t);
          return (
            <li key={t.gameId} className={cx(i >= 3 && 'hidden sm:block', i >= 4 && 'sm:hidden lg:block')}>
              <a href={href({ page: 'game', id: t.gameId, tab: t.entries.length ? 'fixtures' : 'teams' })} className="group flex w-[100px] flex-col items-center sm:w-[112px]" aria-label={`Open ${g.name} (${st})`}>
                <div className="relative grid h-[92px] w-full place-items-center transition duration-300 group-hover:-translate-y-2">
                  <div className="absolute bottom-1 h-16 w-16 rounded-full opacity-0 blur-xl transition group-hover:opacity-80" style={{ background: g.accent }} aria-hidden />
                  <div className="scale-[.78]"><Object3D game={g} /></div>
                </div>
                <span className="mt-1 inline-flex max-w-full items-center gap-1.5 truncate rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold ring-1 ring-white/15 backdrop-blur transition group-hover:bg-white group-hover:text-ink">
                  <span className={cx('h-1.5 w-1.5 shrink-0 rounded-full', st === 'Live' ? 'animate-pulse bg-emerald-400' : st === 'Completed' ? 'bg-amber-300' : 'bg-white/40')} />
                  {g.name}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ ticker */

function Ticker({ list }: { list: Tournament[] }) {
  const items: { g: GameDef; t: Tournament; f: Fixture }[] = [];
  for (const t of list) {
    const g = gameById(t.gameId);
    const real = t.fixtures.filter((f) => !f.bye && f.a && f.b);
    real.filter((f) => f.done).slice(-3).forEach((f) => items.push({ g, t, f }));
    real.filter((f) => !f.done).slice(0, 2).forEach((f) => items.push({ g, t, f }));
  }
  const content = items.length ? items : null;
  return (
    <section aria-label="Results and upcoming matches" className="ticker relative flex items-stretch overflow-hidden rounded-2xl bg-ink text-white shadow-card">
      <div className="relative z-10 flex shrink-0 items-center gap-2 bg-brand px-4 text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-ink">
        <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-current" /></span>
        Wire
      </div>
      <div className="min-w-0 flex-1 overflow-hidden py-3">
        {content ? (
          <div className="ticker-track">
            {[0, 1].map((k) => (
              <ul key={k} className="flex shrink-0 items-center" aria-hidden={k === 1}>
                {content.map(({ g, t, f }) => (
                  <li key={f.id + k} className="flex items-center gap-2.5 whitespace-nowrap px-5 text-sm">
                    <span className="grid h-6 w-6 place-items-center rounded-md" style={{ background: g.accent, color: inkOn(g.accent) }}><g.icon size={13} aria-hidden /></span>
                    <span className="font-semibold">{entryName(t, f.a)}</span>
                    {f.done ? (
                      <span className="rounded-md bg-white px-1.5 font-mono text-xs font-bold text-ink">{fmtScore(f.scoreA)}–{fmtScore(f.scoreB)}</span>
                    ) : (
                      <span className="rounded-md bg-white/10 px-1.5 font-mono text-xs text-white/80">{f.time ?? 'vs'}</span>
                    )}
                    <span className="font-semibold">{entryName(t, f.b)}</span>
                    <span className="text-white/40">/</span>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        ) : (
          <p className="px-5 text-sm text-white/70">Results and upcoming matches will scroll here once fixtures are generated.</p>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ game cards */

function useTopper(t: Tournament) {
  const name = (id: string | null) => entryName(t, id);
  const status = statusOf(t);
  const prog = progressOf(t);
  const pod = podium(t, name);
  const overall = computeTable(t.entries.map((e) => e.id), t.fixtures, t.pts, name);
  let leader: { id: string; label: string; pts?: number } | null = null;
  if (pod.final && pod.gold) leader = { id: pod.gold, label: 'Champion', pts: overall.find((r) => r.id === pod.gold)?.pts };
  else if (overall[0] && overall[0].p > 0) leader = { id: overall[0].id, label: 'Leader', pts: overall[0].pts };
  const next = t.fixtures
    .filter((f) => !f.done && !f.bye && f.a && f.b)
    .sort((x, y) => (x.date ?? '9999').localeCompare(y.date ?? '9999') || (x.time ?? '').localeCompare(y.time ?? ''))[0];
  return { name, status, prog, leader, next, link: href({ page: 'game', id: t.gameId, tab: t.entries.length ? 'fixtures' : 'teams' }) };
}

type D = ReturnType<typeof useTopper>;

function Topper({ t }: { t: Tournament }) {
  const g = gameById(t.gameId);
  const d = useTopper(t);
  return <StripCard g={g} t={t} d={d} style={accentVars(g)} />;
}

function LeaderRow({ d, dark }: { d: D; dark?: boolean }) {
  if (!d.leader) {
    return (
      <div className={cx('flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm', dark ? 'bg-white/5 text-white/60' : 'bg-paper text-muted')}>
        <TbdCrest size={36} />{d.prog.total ? 'No results yet' : 'No fixtures yet'}
      </div>
    );
  }
  return (
    <div className={cx('flex items-center gap-3 rounded-2xl px-3 py-2.5', dark ? 'bg-white/[.07]' : 'bg-paper')}>
      <div className="relative">
        <Crest name={d.name(d.leader.id)} size={40} />
        {d.leader.label === 'Champion' && <span className="absolute -right-1.5 -top-2 grid h-5 w-5 place-items-center rounded-full bg-amber-400 text-ink"><Crown size={11} aria-hidden /></span>}
      </div>
      <div className="min-w-0 flex-1">
        <div className={cx('text-[10px] font-bold uppercase tracking-[0.16em]', dark ? 'text-white/55' : 'text-muted')}>{d.leader.label}</div>
        <div className="truncate font-display font-bold">{d.name(d.leader.id)}</div>
      </div>
      {d.leader.pts !== undefined && <div className="text-right"><div className="font-display text-2xl font-extrabold leading-none">{d.leader.pts}</div><div className={cx('text-[10px] font-bold uppercase', dark ? 'text-white/55' : 'text-muted')}>pts</div></div>}
    </div>
  );
}

function NextRow({ d, dark }: { d: D; dark?: boolean }) {
  const f = d.next;
  return (
    <div className={cx('rounded-2xl border border-dashed px-3 py-2.5', dark ? 'border-white/15' : 'border-line')}>
      <div className={cx('mb-1.5 text-[10px] font-bold uppercase tracking-[0.16em]', dark ? 'text-white/55' : 'text-muted')}>Next up</div>
      {f ? (
        <div className="flex items-center gap-2">
          <div className="flex -space-x-2"><Crest name={d.name(f.a)} size={26} ring={!dark} /><Crest name={d.name(f.b)} size={26} ring={!dark} /></div>
          <div className="min-w-0 flex-1 truncate text-sm font-semibold">{d.name(f.a)} <span className="opacity-50">v</span> {d.name(f.b)}</div>
          <div className={cx('shrink-0 rounded-lg px-2 py-1 text-right font-mono text-[11px] leading-tight', dark ? 'bg-white/10' : 'bg-paper')}>
            {f.date ? <>{fmtDate(f.date, { day: 'numeric', month: 'short' })}<br />{f.time}</> : 'TBC'}
          </div>
        </div>
      ) : <div className={cx('text-sm', dark ? 'text-white/60' : 'text-muted')}>{d.status === 'Completed' ? 'All matches played' : 'Not scheduled'}</div>}
    </div>
  );
}

function Footer({ g, t, d, dark }: { g: GameDef; t: Tournament; d: D; dark?: boolean }) {
  return (
    <div className="mt-auto space-y-3 pt-1">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className={dark ? 'text-white/70' : 'text-muted'}><b className={dark ? 'text-white' : 'text-ink'}>{d.prog.done}</b>/{d.prog.total} played</span>
        <span className={cx('inline-flex items-center gap-1', dark ? 'text-white/70' : 'text-muted')}><Users size={12} aria-hidden />{t.entries.length} {t.entries.length === 1 ? 'entry' : 'entries'}</span>
      </div>
      <MatchMeter done={d.prog.done} total={d.prog.total} color={g.accent} track={dark ? 'rgba(255,255,255,.12)' : '#ebe6da'} />
      <a href={d.link} className={cx('shine group flex h-12 items-center justify-between rounded-2xl pl-4 pr-1.5 text-sm font-bold transition hover:-translate-y-0.5', dark ? 'bg-white text-ink' : 'bg-ink text-white')} aria-label={`View ${g.name} details`}>
        View details
        <span className="grid h-9 w-9 place-items-center rounded-xl transition group-hover:rotate-45" style={{ background: g.accent, color: inkOn(g.accent) }}><ArrowUpRight size={18} aria-hidden /></span>
      </a>
    </div>
  );
}

/** Strip card: vertical accent rail with an animated 3D game object, rotated title and code. */
function StripCard({ g, t, d, style }: { g: GameDef; t: Tournament; d: D; style: CSSProperties }) {
  const ink = inkOn(g.accent);
  const pct = d.prog.total ? Math.round((d.prog.done / d.prog.total) * 100) : 0;
  const nameSize = g.name.length > 12 ? 17 : g.name.length > 9 ? 21 : 26;
  return (
    <article className="lift group relative flex overflow-hidden rounded-[28px] bg-white shadow-card ring-1 ring-line/70" style={style}>
      <div className="relative flex w-[84px] shrink-0 flex-col items-center overflow-hidden sm:w-[108px]" style={{ background: `linear-gradient(180deg, ${alpha(g.accent, 0.92)}, ${g.accent} 45%)`, color: ink }}>
        <Pattern kind={g.pattern} opacity={0.08} />
        <div className="absolute inset-x-0 top-0 h-[140px]" style={{ background: 'radial-gradient(circle at 50% 58%, rgba(255,255,255,.28), transparent 62%)' }} aria-hidden />
        <div className="relative grid h-[124px] w-full place-items-center sm:h-[140px]" aria-hidden>
          <div className="scale-[.8] sm:scale-100"><Object3D game={g} /></div>
        </div>
        <div className="relative h-0.5 w-10 rounded-full bg-current opacity-30" aria-hidden />
        <div className="relative flex flex-1 items-center py-4">
          <div className="rotate-180 whitespace-nowrap font-display font-extrabold uppercase leading-none tracking-tight [writing-mode:vertical-rl]" style={{ fontSize: nameSize }}>{g.name}</div>
        </div>
        <div className="relative mb-4 flex flex-col items-center gap-1 opacity-85">
          <g.icon size={16} aria-hidden />
          <span className="font-mono text-[10px] font-bold">{g.short}</span>
        </div>
      </div>

      <div className="relative flex min-w-0 flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-[11px] font-bold uppercase tracking-[0.18em] text-[color:var(--accent-text)]">{g.tag}</div>
            <div className="text-xs text-muted">{t.mode === 'team' ? 'Teams' : 'Singles'} · {g.venue}</div>
          </div>
          <StatusPill status={d.status} />
        </div>
        <div className="flex items-end gap-3 py-1">
          <div className="font-display text-[44px] font-extrabold leading-none tracking-tighter text-[color:var(--accent-text)] sm:text-[52px]">{pct}<span className="text-2xl">%</span></div>
          <div className="pb-1.5 text-xs font-semibold leading-tight text-muted">of matches<br />complete</div>
        </div>
        <LeaderRow d={d} />
        <NextRow d={d} />
        <Footer g={g} t={t} d={d} />
      </div>
    </article>
  );
}

function StatusPill({ status, dark }: { status: Status; dark?: boolean }) {
  if (dark && status !== 'Live') {
    return <span className="pill bg-white/10 text-white ring-1 ring-white/15">{status}</span>;
  }
  return <span className="shadow-card rounded-full"><StatusChip status={status} /></span>;
}

