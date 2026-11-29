import { ListOrdered, Info } from 'lucide-react';
import { useStore, entryName } from '../../lib/store';
import { gameById } from '../../lib/games';
import type { Tournament } from '../../lib/types';
import { computeTable, formOf, isLeagueStage, standings } from '../../lib/tournament';
import { Pattern } from '../../components/game-ui';
import { Crest, Empty, Stepper, cx } from '../../components/ui';

export const MEDAL = [
  { bg: 'linear-gradient(135deg,#f7d774,#d9a521)', ink: '#3d2a00', name: 'Gold' },
  { bg: 'linear-gradient(135deg,#eef0f3,#b4bac4)', ink: '#22262c', name: 'Silver' },
  { bg: 'linear-gradient(135deg,#f0c39a,#b8743e)', ink: '#3a1d06', name: 'Bronze' },
];

export function TableTab({ t }: { t: Tournament }) {
  const g = gameById(t.gameId);
  const { patchTournament } = useStore();
  const name = (id: string) => entryName(t, id);
  const tables = standings(t, name);
  const step = g.pts.d % 1 || g.pts.w % 1 ? 0.5 : 1;
  const fmt = (v: number) => (v % 1 ? v.toFixed(1) : String(v));
  const diffLabel = g.unit === 'goals' ? 'GD' : g.unit === 'sets' ? 'SD' : '+/−';
  const setPts = (k: 'w' | 'd' | 'l', v: number) => patchTournament(t.gameId, (x) => ({ pts: { ...x.pts, [k]: v } }));

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr] lg:items-start">
      <section className="card space-y-4 p-4 sm:p-5" aria-label="Points system">
        <div>
          <h2 className="text-lg font-bold">Points system</h2>
          <p className="text-xs text-muted">Changes recalculate the table instantly.</p>
        </div>
        <div className="flex flex-wrap gap-3 lg:flex-col">
          <Stepper label="Win" value={t.pts.w} step={step} min={0} max={10} format={fmt} onChange={(v) => setPts('w', v)} />
          <Stepper label="Draw" value={t.pts.d} step={step} min={0} max={10} format={fmt} onChange={(v) => setPts('d', v)} />
          <Stepper label="Loss" value={t.pts.l} step={step} min={-5} max={10} format={fmt} onChange={(v) => setPts('l', v)} />
        </div>
        <button type="button" className="text-sm font-semibold text-[color:var(--accent-text)] underline-offset-2 hover:underline" onClick={() => patchTournament(t.gameId, () => ({ pts: { ...g.pts } }))}>Reset to {g.name} defaults ({fmt(g.pts.w)} / {fmt(g.pts.d)} / {fmt(g.pts.l)})</button>
        <p className="flex gap-1.5 text-xs text-muted"><Info size={14} className="mt-0.5 shrink-0" aria-hidden />Ties split by points, wins, {diffLabel === 'GD' ? 'goal' : 'score'} difference, head-to-head, then name.</p>
      </section>

      <div className="space-y-4">
        {t.fixtures.length > 0 && <Spotlight t={t} name={name} fmt={fmt} />}
        {!t.fixtures.length ? (
          <Empty icon={<ListOrdered size={26} />} title="No table yet" body="Standings appear once fixtures exist." />
        ) : (
          tables.map((tb) => {
            const max = Math.max(1, ...tb.rows.map((r) => r.pts));
            return (
              <section key={tb.key} className="card overflow-hidden" aria-label={tb.title}>
                <header className="relative flex flex-wrap items-center justify-between gap-2 overflow-hidden border-b border-line bg-ink px-4 py-3 text-white">
                  <Pattern kind={g.pattern} opacity={0.07} color="#fff" />
                  <h2 className="relative flex items-center gap-2 text-lg font-extrabold"><span className="h-5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden />{tb.title}</h2>
                  {tb.qualify > 0 && <span className="relative inline-flex items-center gap-1.5 text-xs font-semibold text-white/75"><span className="h-3 w-3 rounded bg-[color-mix(in_srgb,var(--accent)_22%,white)] ring-1 ring-[var(--accent)]" aria-hidden />Top {tb.qualify} advance to the knockout</span>}
                </header>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[440px] text-sm">
                    <thead>
                      <tr className="text-left text-[11px] font-bold uppercase tracking-wider text-muted">
                        <th className="w-12 py-2 pl-4">#</th>
                        <th className="py-2">{t.mode === 'team' ? 'Team' : 'Player'}</th>
                        {['P', 'W', 'D', 'L'].map((h) => <th key={h} className="w-9 py-2 text-center"><abbr title={{ P: 'Played', W: 'Won', D: 'Drawn', L: 'Lost' }[h]} className="no-underline">{h}</abbr></th>)}
                        <th className="w-12 py-2 text-center">{diffLabel}</th>
                        <th className="hidden w-28 py-2 lg:table-cell">Form</th>
                        <th className="hidden w-28 py-2 md:table-cell"><span className="sr-only">Points bar</span></th>
                        <th className="w-14 py-2 pr-4 text-right">Pts</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tb.rows.map((r, i) => {
                        const q = tb.qualify > 0 && i < tb.qualify;
                        return (
                          <tr key={r.id} className={cx('border-t border-line/70', q && 'bg-[color-mix(in_srgb,var(--accent)_8%,white)]')}>
                            <td className="py-2 pl-4">
                              <span className="grid h-8 w-8 place-items-center rounded-lg font-mono text-sm font-bold" style={i < 3 && r.p > 0 ? { background: MEDAL[i].bg, color: MEDAL[i].ink } : { background: '#f4f1ea' }} aria-label={i < 3 && r.p > 0 ? `${MEDAL[i].name}, rank ${i + 1}` : `Rank ${i + 1}`}>{i + 1}</span>
                            </td>
                            <td className="py-2">
                              <div className="flex min-w-0 items-center gap-2.5">
                                <Crest name={name(r.id)} size={30} />
                                <span className="truncate font-semibold">{name(r.id)}</span>
                                {q && <span className="hidden rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[color:var(--accent-ink)] sm:inline">Q</span>}
                              </div>
                            </td>
                            <td className="text-center font-mono">{r.p}</td>
                            <td className="text-center font-mono">{r.w}</td>
                            <td className="text-center font-mono">{r.d}</td>
                            <td className="text-center font-mono">{r.l}</td>
                            <td className="text-center font-mono">{r.diff > 0 ? `+${fmt(r.diff)}` : fmt(r.diff)}</td>
                            <td className="hidden lg:table-cell"><Form list={formOf(r.id, t.fixtures)} /></td>
                            <td className="hidden pr-3 md:table-cell">
                              <div className="h-2 overflow-hidden rounded-full bg-paper"><div className="h-full rounded-full bg-[var(--accent)] transition-all duration-500" style={{ width: `${Math.max(0, (r.pts / max) * 100)}%` }} /></div>
                            </td>
                            <td className="pr-4 text-right font-mono text-base font-extrabold">{fmt(r.pts)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })
        )}
      </div>
    </div>
  );
}

function Form({ list }: { list: ('W' | 'D' | 'L')[] }) {
  if (!list.length) return <span className="text-xs text-muted">–</span>;
  const tone = { W: 'bg-emerald-600 text-white', D: 'bg-[#d9d3c6] text-ink', L: 'bg-red-600 text-white' };
  return (
    <span className="flex gap-1" aria-label={`Form: ${list.join(' ')}`}>
      {list.map((r, i) => <span key={i} className={cx('grid h-5 w-5 place-items-center rounded-md font-mono text-[10px] font-bold', tone[r])}>{r}</span>)}
    </span>
  );
}

function Spotlight({ t, name, fmt }: { t: Tournament; name: (id: string) => string; fmt: (v: number) => string }) {
  const lf = t.fixtures.filter(isLeagueStage);
  const rows = computeTable(t.entries.map((e) => e.id), lf.length ? lf : t.fixtures, t.pts, name).filter((r) => r.p > 0).slice(0, 3);
  if (!rows.length) return null;
  return (
    <section aria-label="Top performers" className="grid gap-3 sm:grid-cols-3">
      {rows.map((r, i) => (
        <div key={r.id} className={cx('lift relative overflow-hidden rounded-[24px] p-4 shadow-card', i === 0 && 'sm:-translate-y-1')} style={{ background: MEDAL[i].bg, color: MEDAL[i].ink }}>
          <Pattern kind="stripes" opacity={0.12} color={MEDAL[i].ink} />
          <div className="text-outline pointer-events-none absolute -right-2 -top-6 font-display text-[110px] font-extrabold leading-none opacity-40" aria-hidden>{i + 1}</div>
          <div className="relative flex items-center gap-3">
            <Crest name={name(r.id)} size={52} className="shadow-lift ring-4 ring-white/50" />
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.18em] opacity-75">{MEDAL[i].name} · #{i + 1}</div>
              <div className="truncate font-display text-lg font-extrabold leading-tight">{name(r.id)}</div>
            </div>
          </div>
          <div className="relative mt-4 flex items-end justify-between">
            <div className="flex gap-3 font-mono text-xs font-bold">
              <span>{r.w}W</span><span>{r.d}D</span><span>{r.l}L</span>
            </div>
            <div className="text-right"><span className="font-display text-4xl font-extrabold leading-none">{fmt(r.pts)}</span><span className="ml-1 text-xs font-bold">pts</span></div>
          </div>
        </div>
      ))}
    </section>
  );
}
