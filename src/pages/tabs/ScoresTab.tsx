import { useEffect, useMemo, useState } from 'react';
import { Clock, Crown, Eraser, Minus, Plus, Save, Target, Trophy, CheckCircle2 } from 'lucide-react';
import { useStore, entryName } from '../../lib/store';
import { gameById, type GameDef } from '../../lib/games';
import type { Fixture, ScoreDetail, Tournament } from '../../lib/types';
import { fixtureOrder, isKO, winnerOf } from '../../lib/tournament';
import { Crest, Empty, Segmented, Stepper, cx, fmtDate } from '../../components/ui';
import { crestGradient, initials } from '../../lib/theme';

type Filter = 'pending' | 'done' | 'all';

export function ScoresTab({ t }: { t: Tournament }) {
  const [filter, setFilter] = useState<Filter>('pending');
  const playable = useMemo(
    () => t.fixtures
      .filter((f) => !f.bye && f.a && f.b)
      .sort((x, y) => (x.date ?? '9999').localeCompare(y.date ?? '9999') || (x.time ?? '').localeCompare(y.time ?? '') || fixtureOrder(x) - fixtureOrder(y)),
    [t.fixtures],
  );
  const waiting = t.fixtures.filter((f) => !f.bye && !f.done && (!f.a || !f.b)).length;
  const list = playable.filter((f) => (filter === 'all' ? true : filter === 'done' ? f.done : !f.done));
  const pending = playable.filter((f) => !f.done).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented ariaLabel="Filter matches" value={filter} onChange={setFilter} options={[
          { value: 'pending', label: 'Pending', count: pending },
          { value: 'done', label: 'Completed', count: playable.length - pending },
          { value: 'all', label: 'All', count: playable.length },
        ]} />
        {waiting > 0 && <span className="text-sm text-muted">{waiting} more {waiting === 1 ? 'match is' : 'matches are'} waiting on earlier results</span>}
      </div>
      {list.length === 0 ? (
        <Empty
          icon={filter === 'pending' && playable.length ? <CheckCircle2 size={26} /> : <Target size={26} />}
          title={!t.fixtures.length ? 'No fixtures yet' : filter === 'pending' ? 'All caught up' : 'Nothing here yet'}
          body={!t.fixtures.length ? 'Generate fixtures first, then record results here.' : filter === 'pending' ? 'Every ready match has a result.' : 'Saved results will appear here.'}
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {list.map((f) => <ScoreCard key={f.id} t={t} f={f} />)}
        </div>
      )}
    </div>
  );
}

type Draft = { a: string; b: string; setsA: string[]; setsB: string[]; wktA: number; wktB: number; winner?: string };

const draftOf = (f: Fixture, g: GameDef): Draft => {
  const n = g.bestOf ?? 0;
  const pad = (arr?: number[]) => Array.from({ length: n }, (_, i) => (arr?.[i] !== undefined ? String(arr[i]) : ''));
  return {
    a: f.scoreA !== undefined ? String(f.scoreA) : '',
    b: f.scoreB !== undefined ? String(f.scoreB) : '',
    setsA: pad(f.detail?.setsA), setsB: pad(f.detail?.setsB),
    wktA: f.detail?.wktA ?? 0, wktB: f.detail?.wktB ?? 0,
    winner: f.winnerOverride,
  };
};

const num = (s: string) => (s.trim() === '' ? NaN : Number(s));

function ScoreCard({ t, f }: { t: Tournament; f: Fixture }) {
  const g = gameById(t.gameId);
  const { updateFixture } = useStore();
  const [d, setD] = useState<Draft>(() => draftOf(f, g));
  const [err, setErr] = useState('');
  const [saved, setSaved] = useState(false);
  useEffect(() => setD(draftOf(f, g)), [f.scoreA, f.scoreB, f.done, f.winnerOverride]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (saved) { const id = setTimeout(() => setSaved(false), 1600); return () => clearTimeout(id); } }, [saved]);

  const nameA = entryName(t, f.a);
  const nameB = entryName(t, f.b);
  const ko = isKO(f);

  // Derive the headline score from the draft.
  let sa = num(d.a);
  let sb = num(d.b);
  let setsValid = true;
  if (g.scoring === 'sets') {
    sa = 0; sb = 0;
    const need = Math.floor((g.bestOf ?? 3) / 2) + 1;
    for (let i = 0; i < d.setsA.length; i++) {
      const x = num(d.setsA[i]);
      const y = num(d.setsB[i]);
      if (isNaN(x) && isNaN(y)) continue;
      if (isNaN(x) || isNaN(y) || x === y) { setsValid = false; continue; }
      x > y ? sa++ : sb++;
    }
    if (Math.max(sa, sb) < need) setsValid = false;
  }
  const level = !isNaN(sa) && !isNaN(sb) && sa === sb;
  // Sets always produce a winner, so a tie-break only applies to single-score games.
  const needTie = level && (ko || !g.draws) && g.scoring !== 'sets';

  const save = () => {
    if (g.scoring === 'sets' && !setsValid) return setErr(`Enter each ${g.unit === 'games' ? 'game' : 'set'} score until one side wins ${Math.floor((g.bestOf ?? 3) / 2) + 1}.`);
    if (isNaN(sa) || isNaN(sb) || sa < 0 || sb < 0) return setErr('Enter a score for both sides.');
    if (needTie && d.winner !== f.a && d.winner !== f.b) return setErr(ko ? 'Knockout matches need a winner. Pick the tie-break winner.' : `${g.name} can't end level. Pick the tie-break winner.`);
    const detail: ScoreDetail | undefined =
      g.scoring === 'sets' ? { setsA: d.setsA.filter((x, i) => x !== '' || d.setsB[i] !== '').map(Number), setsB: d.setsB.filter((x, i) => x !== '' || d.setsA[i] !== '').map(Number) }
      : g.scoring === 'cricket' ? { wktA: d.wktA, wktB: d.wktB } : undefined;
    setErr('');
    setSaved(true);
    updateFixture(t.gameId, f.id, { scoreA: sa, scoreB: sb, done: true, winnerOverride: level ? d.winner : undefined, detail });
  };
  const clear = () => {
    setErr('');
    updateFixture(t.gameId, f.id, { scoreA: undefined, scoreB: undefined, done: false, winnerOverride: undefined, detail: undefined });
  };

  const w = winnerOf(f);
  const colA = crestGradient(nameA);
  const colB = crestGradient(nameB);
  const hasScore = !isNaN(sa) && !isNaN(sb) && (g.scoring === 'sets' ? [...d.setsA, ...d.setsB].some((x) => x !== '') : g.scoring !== 'chess' || d.a !== '');
  const total = hasScore ? sa + sb : 0;
  const shareA = total > 0 ? Math.max(8, Math.min(92, (sa / total) * 100)) : 50;
  const leader = !hasScore ? null : sa > sb ? nameA : sb > sa ? nameB : 'level';
  const unitOne = g.unit === 'games' ? 'game' : g.unit === 'sets' ? 'set' : g.unit.replace(/s$/, '');
  const bump = (side: 'a' | 'b', by: number) => {
    const cur = Number(d[side] || 0);
    setD({ ...d, [side]: String(Math.max(0, cur + by)) });
    setErr('');
  };

  return (
    <article className={cx('group/card overflow-hidden rounded-[26px] bg-white shadow-card ring-1 ring-line/70 transition', f.done && 'ring-2 ring-[var(--accent)]/40')}>
      {/* ---------- face-off band ---------- */}
      <div className="relative h-[164px] overflow-hidden text-white sm:h-[156px]">
        <div className="absolute inset-0" style={{ background: colB.css, filter: f.done && w === f.a ? 'grayscale(.75) brightness(.8)' : undefined }} aria-hidden />
        <div className="absolute inset-0 [clip-path:polygon(0_0,56%_0,44%_100%,0_100%)]" style={{ background: colA.css, filter: f.done && w === f.b ? 'grayscale(.75) brightness(.8)' : undefined }} aria-hidden />
        <div className="pat pat-dots text-white opacity-[0.08]" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/45" aria-hidden />
        {/* split seam */}
        <div className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 rotate-[8.5deg] scale-y-125 bg-white/80 shadow-[0_0_18px_rgba(255,255,255,.7)]" aria-hidden />
        {/* giant outlined initials */}
        <div className="text-outline pointer-events-none absolute -bottom-5 -left-2 font-display text-[96px] font-extrabold leading-none opacity-20" aria-hidden>{initials(nameA)}</div>
        <div className="text-outline pointer-events-none absolute -bottom-5 -right-2 font-display text-[96px] font-extrabold leading-none opacity-20" aria-hidden>{initials(nameB)}</div>

        <div className="relative flex items-center justify-between gap-2 px-3.5 pt-3 text-[11px] font-bold uppercase tracking-wider">
          <span className="rounded-full bg-black/30 px-2.5 py-1 font-mono backdrop-blur">{f.code} · {f.stage === 'Group' ? `Group ${f.group}` : f.stage}</span>
          <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 backdrop-blur', f.done ? 'bg-white text-ink' : 'bg-black/30')}>
            {f.done ? <><CheckCircle2 size={12} aria-hidden />Full time</> : <><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)] ring-2 ring-white/60" />To play</>}
          </span>
        </div>

        <div className="relative mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3.5">
          <Side name={nameA} win={f.done && w === f.a} />
          <div className="relative grid h-[58px] w-[58px] place-items-center" aria-hidden>
            <span className="absolute inset-0 rounded-full border-2 border-dashed border-white/70" style={{ animation: 'stage-spin 14s linear infinite' }} />
            <span className="grid h-[46px] w-[46px] place-items-center rounded-full bg-white font-display text-base font-extrabold italic text-ink shadow-lift transition group-hover/card:scale-110">VS</span>
          </div>
          <Side name={nameB} win={f.done && w === f.b} right />
        </div>
      </div>

      {/* ---------- momentum bar ---------- */}
      <div className="relative h-2 w-full bg-line" role="img" aria-label={leader === null ? 'No score yet' : leader === 'level' ? 'Scores level' : `${leader} leads`}>
        <div className="absolute inset-y-0 left-0 transition-[width] duration-500 ease-out" style={{ width: `${shareA}%`, background: colA.css }} />
        <div className="absolute inset-y-0 right-0 transition-[width] duration-500 ease-out" style={{ width: `${100 - shareA}%`, background: colB.css }} />
        <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-ink shadow-card transition-[left] duration-500 ease-out" style={{ left: `${shareA}%` }} />
      </div>

      {/* ---------- score console ---------- */}
      <div className="space-y-3 px-3.5 pb-3.5 pt-4">
        <div className="text-center text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
          {leader === null ? (g.scoring === 'chess' ? 'Pick the result' : `Enter the ${g.unit}`) : leader === 'level' ? (f.done ? (f.winnerOverride ? `${entryName(t, f.winnerOverride)} won on ${g.tieBreak ?? 'tie-break'}` : 'Honours even · draw') : 'All square') : <><span className="text-ink">{leader}</span> {f.done ? 'won' : 'leads'}</>}
        </div>

        {g.scoring !== 'sets' && g.scoring !== 'chess' && (
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <Dial value={d.a} color={colA.c1} label={`${nameA} ${g.unit}`} onType={(v) => { setD({ ...d, a: v }); setErr(''); }} onBump={(n) => bump('a', n)} />
            <span className="font-mono text-xl font-bold text-muted" aria-hidden>:</span>
            <Dial value={d.b} color={colB.c1} label={`${nameB} ${g.unit}`} onType={(v) => { setD({ ...d, b: v }); setErr(''); }} onBump={(n) => bump('b', n)} />
          </div>
        )}

        {g.scoring === 'cricket' && (
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col items-center gap-1"><Stepper size="sm" value={d.wktA} min={0} max={10} onChange={(v) => setD({ ...d, wktA: v })} format={(v) => `${v} wk`} srLabel={`${nameA} wickets`} /></div>
            <div className="flex flex-col items-center gap-1"><Stepper size="sm" value={d.wktB} min={0} max={10} onChange={(v) => setD({ ...d, wktB: v })} format={(v) => `${v} wk`} srLabel={`${nameB} wickets`} /></div>
          </div>
        )}

        {g.scoring === 'chess' && (
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Result">
            {([['1', '0', '1–0', `${nameA} wins`], ['0.5', '0.5', '½–½', 'Draw'], ['0', '1', '0–1', `${nameB} wins`]] as const).map(([a, b, label, sub], i) => {
              const on = d.a === a && d.b === b;
              const bg = i === 0 ? colA.css : i === 2 ? colB.css : '#141414';
              return (
                <button key={label} type="button" role="radio" aria-checked={on} onClick={() => { setD({ ...d, a, b, winner: undefined }); setErr(''); }}
                  className={cx('flex min-w-0 flex-col items-center justify-center rounded-2xl px-1.5 py-2.5 transition', on ? 'text-white shadow-lift -translate-y-0.5' : 'bg-paper text-ink hover:bg-line/60')}
                  style={on ? { background: bg } : undefined}>
                  <span className="font-mono text-lg font-bold">{label}</span>
                  <span className={cx('w-full truncate text-center text-[11px] font-semibold', on ? 'text-white/80' : 'text-muted')}>{sub}</span>
                </button>
              );
            })}
          </div>
        )}

        {g.scoring === 'sets' && (
          <div>
            <div className="flex items-center justify-center gap-3">
              <span className="font-display text-[40px] font-extrabold leading-none" style={{ color: colA.c1 }}>{sa}</span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted">{g.unit} won<br /><span className="normal-case tracking-normal">best of {g.bestOf}</span></span>
              <span className="font-display text-[40px] font-extrabold leading-none" style={{ color: colB.c1 }}>{sb}</span>
            </div>
            <div className="no-scrollbar mt-3 flex justify-center gap-2 overflow-x-auto pb-1">
              {d.setsA.map((_, i) => {
                const x = num(d.setsA[i]);
                const y = num(d.setsB[i]);
                const won = !isNaN(x) && !isNaN(y) && x !== y ? (x > y ? 'a' : 'b') : null;
                return (
                  <div key={i} className="relative flex w-[60px] shrink-0 flex-col items-center gap-1 rounded-2xl bg-paper p-1.5 pt-2 ring-1 ring-line/70">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted">{g.unit === 'games' ? 'G' : 'S'}{i + 1}</span>
                    {(['setsA', 'setsB'] as const).map((key, r) => (
                      <input
                        key={key}
                        inputMode="numeric"
                        maxLength={2}
                        placeholder="–"
                        aria-label={`${r === 0 ? nameA : nameB} ${unitOne} ${i + 1}`}
                        value={d[key][i]}
                        onChange={(e) => { const arr = [...d[key]]; arr[i] = e.target.value.replace(/[^0-9]/g, ''); setD({ ...d, [key]: arr }); setErr(''); }}
                        className={cx('h-10 w-full rounded-xl border-2 bg-white text-center font-mono text-base font-bold outline-none transition placeholder:text-muted/50 focus:border-[var(--accent)]', won === (r === 0 ? 'a' : 'b') ? 'text-white' : 'border-line text-ink')}
                        style={won === (r === 0 ? 'a' : 'b') ? { background: r === 0 ? colA.css : colB.css, borderColor: 'transparent' } : undefined}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {needTie && (
          <div className="rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50 p-2.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-amber-800"><Trophy size={13} aria-hidden />{g.tieBreak ?? 'Tie-break'} winner</div>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tie-break winner">
              {[f.a!, f.b!].map((id) => (
                <button key={id} type="button" role="radio" aria-checked={d.winner === id} onClick={() => { setD({ ...d, winner: id }); setErr(''); }} className={cx('flex h-11 min-w-0 items-center justify-center gap-2 rounded-xl px-2 text-sm font-semibold transition', d.winner === id ? 'bg-ink text-white shadow-lift' : 'bg-white text-ink ring-1 ring-line hover:bg-paper')}>
                  <Crest name={entryName(t, id)} size={22} /><span className="truncate">{entryName(t, id)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {err && <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 ring-1 ring-red-200" role="alert">{err}</p>}
      </div>

      <div className="flex items-center gap-2 border-t border-dashed border-line px-3 py-2.5">
        <span className="inline-flex min-w-0 items-center gap-1.5 truncate rounded-full bg-paper px-2.5 py-1 font-mono text-xs font-semibold">
          <Clock size={12} aria-hidden />{f.date ? `${fmtDate(f.date, { day: 'numeric', month: 'short' })} · ${f.time ?? '--:--'}` : 'Not scheduled'}
        </span>
        <div className="flex-1" />
        <button type="button" className="btn btn-ghost h-11 shrink-0 px-3" onClick={clear} disabled={!f.done && !d.a && !d.b && d.setsA.every((x) => !x)}><Eraser size={15} aria-hidden /><span className="hidden min-[400px]:inline">Clear</span></button>
        <button type="button" className={cx('btn h-11 shrink-0 px-3.5', saved ? 'bg-emerald-600 text-white' : 'btn-primary')} onClick={save}>{saved ? <CheckCircle2 size={15} aria-hidden /> : <Save size={15} aria-hidden />}{saved ? 'Saved' : f.done ? 'Update' : 'Save'}</button>
      </div>
    </article>
  );
}

function Side({ name, win, right }: { name: string; win?: boolean; right?: boolean }) {
  return (
    <div className={cx('flex min-w-0 flex-col items-center gap-1.5 text-center sm:flex-row sm:gap-2.5', right ? 'sm:flex-row-reverse sm:text-right' : 'sm:text-left')}>
      <div className="relative shrink-0">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/20 font-display text-base font-extrabold ring-2 ring-white/60 backdrop-blur">{initials(name)}</span>
        {win && <span className="absolute -right-1.5 -top-2 grid h-6 w-6 place-items-center rounded-full bg-amber-400 text-ink shadow-card" aria-label="Winner"><Crown size={12} /></span>}
      </div>
      <div className="w-full min-w-0 sm:w-auto">
        <div className="truncate font-display text-[15px] font-extrabold leading-tight drop-shadow sm:text-base">{name}</div>
        {win && <div className="text-[10px] font-bold uppercase tracking-wider text-amber-200">Winner</div>}
      </div>
    </div>
  );
}

/** Big score with − / + nudges; the number itself is still typeable. */
function Dial({ value, color, label, onType, onBump }: { value: string; color: string; label: string; onType: (v: string) => void; onBump: (n: number) => void }) {
  return (
    <div className="flex items-center justify-center gap-1 rounded-2xl bg-paper p-1.5 ring-1 ring-line/70">
      <button type="button" onClick={() => onBump(-1)} disabled={!Number(value)} className="grid h-11 w-9 shrink-0 place-items-center rounded-xl text-muted transition hover:bg-white hover:text-ink disabled:opacity-30" aria-label={`Decrease ${label}`}><Minus size={16} /></button>
      <input
        inputMode="numeric"
        aria-label={label}
        value={value}
        maxLength={4}
        placeholder="0"
        onChange={(e) => onType(e.target.value.replace(/[^0-9]/g, ''))}
        className="h-14 w-full min-w-0 max-w-[84px] rounded-xl border-2 border-transparent bg-white text-center font-display text-[32px] font-extrabold shadow-card outline-none placeholder:text-line focus:border-[var(--accent)]"
        style={{ color }}
      />
      <button type="button" onClick={() => onBump(1)} className="grid h-11 w-9 shrink-0 place-items-center rounded-xl text-white shadow-card transition hover:-translate-y-0.5" style={{ background: color }} aria-label={`Increase ${label}`}><Plus size={16} /></button>
    </div>
  );
}
