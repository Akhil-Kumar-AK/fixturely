import { useMemo, useState } from 'react';
import { CalendarClock, MapPin, RefreshCw, AlertTriangle } from 'lucide-react';
import { useStore, entryName } from '../../lib/store';
import { gameById } from '../../lib/games';
import type { Fixture, Tournament } from '../../lib/types';
import { clashes, parseISO, scheduleFixtures } from '../../lib/tournament';
import { Crest, DatePicker, Dropdown, Empty, Notice, Stepper, TbdCrest, TimePicker, cx } from '../../components/ui';
import { GAP_OPTIONS } from './FixturesTab';
import { seedLabel } from '../../components/FixtureTicket';
import { Pattern } from '../../components/game-ui';

export function ScheduleTab({ t }: { t: Tournament }) {
  const g = gameById(t.gameId);
  const brand = useStore((s) => s.brand);
  const { patchTournament, setFixtures } = useStore();
  const [msg, setMsg] = useState('');
  const s = t.sched;
  const setS = (p: Partial<typeof s>) => patchTournament(t.gameId, (x) => ({ sched: { ...x.sched, ...p } }));
  const name = (id: string | null) => entryName(t, id);

  const real = t.fixtures.filter((f) => !f.bye);
  const clash = useMemo(() => clashes(t.fixtures), [t.fixtures]);
  const outside = real.filter((f) => f.date && (f.date > brand.end || f.date < brand.start));
  const days = useMemo(() => {
    const map = new Map<string, Fixture[]>();
    real.filter((f) => f.date).forEach((f) => map.set(f.date!, [...(map.get(f.date!) ?? []), f]));
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, list]) => ({ date, list: list.sort((x, y) => (x.time ?? '').localeCompare(y.time ?? '') || (x.venue ?? 0) - (y.venue ?? 0)) }));
  }, [real]);
  const unscheduled = real.filter((f) => !f.date);

  const reschedule = () => {
    const res = scheduleFixtures(t.fixtures, s, brand.end);
    setFixtures(t.gameId, res.fixtures);
    setMsg(res.overflow.length ? '' : 'Schedule updated. Completed matches kept their slots.');
  };

  return (
    <div className="space-y-4">
      <section className="card p-4 sm:p-5" aria-label="Schedule settings">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-[1.4fr_1fr_auto_1fr_auto_auto]">
          <DatePicker className="col-span-2 md:col-span-1" label="Start date" value={s.start} min={brand.start} max={brand.end} onChange={(v) => setS({ start: v })} />
          <TimePicker label="First match" value={s.time} onChange={(v) => setS({ time: v })} />
          <Stepper label="Matches / day" value={s.perDay} min={1} max={60} onChange={(v) => setS({ perDay: v })} />
          <Dropdown label="Slot length" value={String(s.gap)} options={GAP_OPTIONS} onChange={(v) => setS({ gap: Number(v) })} />
          <Stepper label={`${g.venue}s`} value={s.venues} min={1} max={8} onChange={(v) => setS({ venues: v })} />
          <div className="col-span-2 flex items-end md:col-span-1">
            <button type="button" className="btn btn-primary w-full" disabled={!real.length} onClick={reschedule}><RefreshCw size={16} aria-hidden />Reschedule</button>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">Event runs {parseISO(brand.start).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} – {parseISO(brand.end).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}. Each {g.venue.toLowerCase()} hosts one match per slot and nobody plays twice at once.</p>
      </section>

      {outside.length > 0 && <Notice><b>{outside.length} {outside.length === 1 ? 'match falls' : 'matches fall'} outside the event dates.</b> Add {g.venue.toLowerCase()}s, raise matches per day or shorten the slot, then reschedule.</Notice>}
      {clash.size > 0 && <Notice><b>{clash.size} matches share a {g.venue.toLowerCase()} and time.</b> Reschedule or edit them on the Fixtures tab.</Notice>}
      {msg && <Notice tone="info" onClose={() => setMsg('')}>{msg}</Notice>}

      {!real.length ? (
        <Empty icon={<CalendarClock size={26} />} title="Nothing to schedule" body="Create fixtures first; they are placed into the event days automatically." />
      ) : (
        <div className="space-y-4">
          {/* day load strip */}
          <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <div className="flex w-max gap-2 sm:w-full">
              {days.map(({ date, list }) => {
                const d = parseISO(date);
                const maxN = Math.max(...days.map((x) => x.list.length));
                const out = date > brand.end || date < brand.start;
                return (
                  <a key={date} href={`#day-${date}`} onClick={(e) => { e.preventDefault(); document.getElementById(`day-${date}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} className={cx('lift flex min-w-[92px] flex-1 flex-col gap-2 rounded-2xl bg-white p-3 ring-1', out ? 'ring-amber-400' : 'ring-line')}>
                    <div className="flex items-baseline justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-muted">{d.toLocaleDateString(undefined, { weekday: 'short' })}</span>
                      <span className="font-display text-xl font-extrabold leading-none">{d.getDate()}</span>
                    </div>
                    <div className="flex h-10 items-end gap-[3px]" aria-hidden>
                      {list.map((f, i) => <span key={f.id} className="flex-1 rounded-[4px]" style={{ height: `${(35 + 65 * (list.length / maxN)) * (0.7 + 0.3 * Math.abs(Math.sin(i + 1)))}%`, background: f.done ? 'var(--accent)' : 'color-mix(in srgb, var(--accent) 25%, white)' }} />)}
                    </div>
                    <span className="font-mono text-[11px] font-bold text-muted">{list.filter((f) => f.done).length}/{list.length} played</span>
                  </a>
                );
              })}
            </div>
          </div>

          <div className="relative space-y-6 sm:pl-2">
          <div className="absolute bottom-4 left-[47px] top-4 hidden w-0.5 rounded-full bg-line sm:block" aria-hidden />
          {days.map(({ date, list }) => {
            const d = parseISO(date);
            const out = date > brand.end || date < brand.start;
            return (
              <section key={date} id={`day-${date}`} className="relative flex scroll-mt-40 flex-col gap-3 sm:flex-row sm:gap-5" aria-label={d.toDateString()}>
                <div className="sm:sticky sm:top-[150px] sm:self-start">
                  <div className={cx('relative flex items-center gap-3 overflow-hidden rounded-[22px] px-4 py-2.5 shadow-lift sm:h-[104px] sm:w-[84px] sm:flex-col sm:justify-center sm:gap-0 sm:px-0', out ? 'bg-amber-100 text-amber-950' : 'bg-[var(--accent)] text-[color:var(--accent-ink)]')}>
                    {!out && <Pattern kind={g.pattern} opacity={0.16} />}
                    <span className="relative text-[11px] font-bold uppercase tracking-wider opacity-85">{d.toLocaleDateString(undefined, { weekday: 'short' })}</span>
                    <span className="relative font-display text-3xl font-extrabold leading-none sm:text-[40px]">{d.getDate()}</span>
                    <span className="relative text-[11px] font-bold uppercase tracking-wider opacity-85">{d.toLocaleDateString(undefined, { month: 'short' })}</span>
                    {out && <span className="relative ml-auto inline-flex items-center gap-1 text-[11px] font-bold sm:ml-0"><AlertTriangle size={12} aria-hidden />Overflow</span>}
                    <span className="relative ml-auto font-mono text-xs font-bold sm:hidden">{list.length} matches</span>
                  </div>
                </div>
                <ul className="min-w-0 flex-1 space-y-2">
                  {list.map((f) => (
                    <li key={f.id} className={cx('lift relative flex flex-wrap items-center gap-x-3 gap-y-2 overflow-hidden rounded-2xl bg-white py-2.5 pl-4 pr-3 shadow-card ring-1', clash.has(f.id) ? 'ring-amber-400' : 'ring-line/70')}>
                      <span className="absolute inset-y-0 left-0 w-1" style={{ background: f.done ? '#141414' : 'var(--accent)' }} aria-hidden />
                      <span className={cx('rounded-xl px-2.5 py-1.5 font-mono text-sm font-bold', f.done ? 'bg-ink text-white' : 'bg-paper')}>{f.time ?? '--:--'}</span>
                      <div className="flex -space-x-2.5">
                        {f.a ? <Crest name={name(f.a)} size={32} ring /> : <TbdCrest size={32} />}
                        {f.b ? <Crest name={name(f.b)} size={32} ring /> : <TbdCrest size={32} />}
                      </div>
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                        {f.a ? name(f.a) : f.srcA ? seedLabel(f.srcA) : 'TBD'} <span className="font-normal text-muted">vs</span> {f.b ? name(f.b) : f.srcB ? seedLabel(f.srcB) : 'TBD'}
                      </span>
                      {f.done && <span className="rounded-lg bg-ink px-2 py-0.5 font-mono text-xs font-bold text-white">{f.scoreA}–{f.scoreB}</span>}
                      <span className="rounded-full bg-paper px-2 py-0.5 text-[11px] font-semibold text-muted">{f.stage === 'Group' ? `Group ${f.group}` : f.stage}</span>
                      <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: 'color-mix(in srgb, var(--accent) 12%, white)', color: 'var(--accent-text)' }}><MapPin size={11} aria-hidden />{g.venue} {f.venue ?? 1}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          </div>
          {unscheduled.length > 0 && (
            <section className="card p-4" aria-label="Not scheduled">
              <h3 className="mb-2 text-base font-bold">Not scheduled <span className="font-mono text-sm text-muted">({unscheduled.length})</span></h3>
              <p className="mb-2 text-xs text-muted">Press Reschedule to place these into open slots.</p>
              <ul className="flex flex-wrap gap-2">
                {unscheduled.map((f) => <li key={f.id} className="rounded-full bg-paper px-3 py-1 text-xs font-semibold">{f.code}: {f.a ? name(f.a) : 'TBD'} vs {f.b ? name(f.b) : 'TBD'}</li>)}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
