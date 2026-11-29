import { useMemo, useState, type DragEvent } from 'react';
import { Check, GitBranch, Grid2x2, Layers, ListOrdered, Plus, Shuffle, Sparkles, Swords, Trash2, Wand2, Hand, X, AlertTriangle } from 'lucide-react';
import { useStore, entryName } from '../../lib/store';
import { gameById } from '../../lib/games';
import type { Fixture, Format, Tournament } from '../../lib/types';
import {
  clashes, daySpan, deriveSched, estimateMatches, fixtureOrder, generateFixtures, isDuplicate, minEntries,
  scheduleFixtures, uid, GROUP_LETTERS, KO_STAGES,
} from '../../lib/tournament';
import { Crest, DatePicker, Dialog, Dropdown, Empty, Notice, Segmented, TimePicker, Toggle, cx } from '../../components/ui';
import { FixtureTicket } from '../../components/FixtureTicket';
import { Pattern } from '../../components/game-ui';
import { href } from '../../lib/router';

const FORMATS: { id: Format; name: string; desc: string; icon: typeof ListOrdered }[] = [
  { id: 'rr', name: 'Round robin', desc: 'Everyone plays everyone once. Top of the table wins.', icon: ListOrdered },
  { id: 'ko', name: 'Knockout', desc: 'Random draw, lose and you are out. BYEs fill odd brackets.', icon: GitBranch },
  { id: 'lko', name: 'League + Knockout', desc: 'Full league, then the top finishers play off.', icon: Layers },
  { id: 'gko', name: 'Groups + Knockout', desc: 'Small groups, top two from each advance.', icon: Grid2x2 },
];

export const GAP_OPTIONS = [15, 20, 30, 45, 60, 90, 120].map((m) => ({ value: String(m), label: m < 60 ? `${m} min` : `${m / 60} h${m % 60 ? ` ${m % 60}m` : ''}` }));

const stageOptions = () => [
  { value: 'League', label: 'League' },
  ...GROUP_LETTERS.map((l) => ({ value: `Group ${l}`, label: `Group ${l}` })),
  ...KO_STAGES.slice(2).map((s) => ({ value: s, label: s })),
];
const splitStage = (v: string): Pick<Fixture, 'stage' | 'group'> =>
  v.startsWith('Group ') ? { stage: 'Group', group: v.slice(6) } : { stage: v };

function nextCodes(t: Tournament, prefix: string, n: number) {
  const max = t.fixtures.reduce((m, f) => Math.max(m, Number(f.code.split('-')[1]) || 0), 0);
  return Array.from({ length: n }, (_, i) => `${prefix}-${String(max + i + 1).padStart(2, '0')}`);
}

export function FixturesTab({ t }: { t: Tournament }) {
  const g = gameById(t.gameId);
  const brand = useStore((s) => s.brand);
  const { setFixtures, patchTournament, updateFixture } = useStore();
  const [mode, setMode] = useState<'auto' | 'manual'>('auto');
  const [confirmGen, setConfirmGen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'warn' | 'info'; text: string } | null>(null);
  const n = t.entries.length;
  const need = minEntries(t.format, t.groups);
  const clash = useMemo(() => clashes(t.fixtures), [t.fixtures]);

  const generate = () => {
    const res = generateFixtures(t.format, t.entries, { groups: t.groups, shuffle: !!t.shuffle, prefix: g.short });
    if (res.error) { setMsg({ tone: 'warn', text: res.error }); return; }
    const total = res.fixtures.filter((f) => !f.bye).length;
    const start = t.sched.start < brand.start || t.sched.start > brand.end ? brand.start : t.sched.start;
    const days = Math.max(1, daySpan(start, brand.end));
    const fit = deriveSched(total, days, t.sched.time, t.sched.gap);
    const sched = { ...t.sched, start, ...fit };
    const placed = scheduleFixtures(res.fixtures, sched, brand.end);
    setFixtures(t.gameId, placed.fixtures, { sched, groupOf: res.groupOf, rosterDirty: false });
    setMsg(placed.overflow.length
      ? { tone: 'warn', text: `${placed.overflow.length} matches run past the event end date. Add venues or shorten slots on the Schedule tab.` }
      : { tone: 'info', text: `${total} matches generated and scheduled across ${days} ${days === 1 ? 'day' : 'days'} (${fit.perDay}/day, ${fit.venues} ${fit.venues === 1 ? g.venue.toLowerCase() : g.venue.toLowerCase() + 's'}).` });
    setConfirmGen(false);
  };

  const grouped = useMemo(() => {
    const map = new Map<string, Fixture[]>();
    [...t.fixtures]
      .map((f, i) => ({ f, i }))
      .sort((x, y) => fixtureOrder(x.f) - fixtureOrder(y.f) || (x.f.group ?? '').localeCompare(y.f.group ?? '') || x.i - y.i)
      .forEach(({ f }) => {
        const key = f.stage === 'Group' ? `Group ${f.group ?? ''}` : f.stage;
        map.set(key, [...(map.get(key) ?? []), f]);
      });
    return [...map.entries()];
  }, [t.fixtures]);

  const deleteFixture = (id: string) => setFixtures(t.gameId, t.fixtures.filter((f) => f.id !== id));
  const played = t.fixtures.some((f) => f.done && !f.bye);

  if (n < 2) {
    return <Empty icon={<Swords size={26} />} title="Add entries first" body="Fixtures need at least two entries." action={<a className="btn btn-primary" href={href({ page: 'game', id: t.gameId, tab: 'teams' })}>Go to {t.mode === 'team' ? 'Teams' : 'Players'}</a>} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented ariaLabel="Fixture mode" value={mode} onChange={setMode} options={[{ value: 'auto', label: 'Automatic', icon: <Wand2 size={15} aria-hidden /> }, { value: 'manual', label: 'Manual', icon: <Hand size={15} aria-hidden /> }]} />
        {t.fixtures.length > 0 && <button type="button" className="btn btn-danger h-10" onClick={() => setConfirmClear(true)}><Trash2 size={15} aria-hidden />Clear fixtures</button>}
      </div>

      {t.rosterDirty && t.fixtures.length > 0 && <Notice>The roster changed since fixtures were generated. Generate again to include everyone.</Notice>}
      {msg && <Notice tone={msg.tone} onClose={() => setMsg(null)}>{msg.text}</Notice>}

      {mode === 'auto' ? (
        <section className="card space-y-5 p-4 sm:p-5" aria-label="Automatic fixtures">
          <div>
            <h2 className="mb-3 text-lg font-bold">Format</h2>
            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4" role="radiogroup" aria-label="Tournament format">
              {FORMATS.map((f) => {
                const on = t.format === f.id;
                const Icon = f.icon;
                const est = estimateMatches(f.id, n, t.groups);
                const ok = n >= minEntries(f.id, t.groups);
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => patchTournament(t.gameId, () => ({ format: f.id }))}
                    className={cx('lift relative flex flex-col overflow-hidden rounded-[22px] border-2 text-left', on ? 'border-transparent bg-ink text-white shadow-lift' : 'border-line bg-white')}
                  >
                    <div className={cx('relative h-24 overflow-hidden', on ? 'bg-white/[.06]' : 'bg-paper')}>
                      <Pattern kind="dots" opacity={on ? 0.12 : 0.08} color={on ? '#fff' : '#141414'} />
                      <FormatArt id={f.id} color={on ? g.accent : '#b9b2a3'} />
                      <span className={cx('absolute right-2.5 top-2.5 rounded-full px-2 py-0.5 font-mono text-[11px] font-bold', on ? 'bg-white text-ink' : 'bg-white text-muted ring-1 ring-line')}>{ok ? `~${est}` : `${minEntries(f.id, t.groups)}+ needed`}</span>
                    </div>
                    <div className="flex flex-1 flex-col gap-1 p-3.5">
                      <div className="flex items-center gap-2 font-display font-bold"><Icon size={16} aria-hidden style={on ? { color: g.accent } : undefined} />{f.name}</div>
                      <p className={cx('text-xs leading-relaxed', on ? 'text-white/70' : 'text-muted')}>{f.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
            {t.format === 'gko' && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span className="text-sm font-semibold">Groups</span>
                <Segmented size="sm" ariaLabel="Number of groups" value={String(t.groups) as '2' | '4'} onChange={(v) => patchTournament(t.gameId, () => ({ groups: Number(v) as 2 | 4 }))} options={[{ value: '2', label: '2 groups' }, { value: '4', label: '4 groups' }]} />
              </div>
            )}
            {(t.format === 'lko' || t.format === 'gko') && <p className="mt-2 text-xs text-muted">Knockout places are seeded by league or group position.</p>}
            {t.format === 'ko' && <p className="mt-2 text-xs text-muted">Knockout seeding is a random draw.</p>}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <DatePicker label="Start date" value={t.sched.start} min={brand.start} max={brand.end} onChange={(v) => patchTournament(t.gameId, (x) => ({ sched: { ...x.sched, start: v } }))} />
            <TimePicker label="First match" value={t.sched.time} onChange={(v) => patchTournament(t.gameId, (x) => ({ sched: { ...x.sched, time: v } }))} />
            <Dropdown label="Slot length" value={String(t.sched.gap)} options={GAP_OPTIONS} onChange={(v) => patchTournament(t.gameId, (x) => ({ sched: { ...x.sched, gap: Number(v) } }))} />
            <div className="flex items-end"><Toggle checked={!!t.shuffle} onChange={(v) => patchTournament(t.gameId, () => ({ shuffle: v }))} label="Shuffle entries" /></div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
            <button type="button" className="btn btn-primary" disabled={n < need} onClick={() => (t.fixtures.length ? setConfirmGen(true) : generate())}>
              <Sparkles size={16} aria-hidden />{t.fixtures.length ? 'Regenerate fixtures' : 'Generate fixtures'}
            </button>
            <span className="text-sm text-muted">
              {n < need ? `This format needs at least ${need} entries (you have ${n}).` : <>Matches are fitted into {brand.start === brand.end ? '1 day' : `${daySpan(t.sched.start < brand.start ? brand.start : t.sched.start, brand.end)} days`}; {t.shuffle && <Shuffle size={12} className="inline" aria-hidden />} {t.shuffle ? 'shuffled draw' : 'registration order'}.</>}
            </span>
          </div>
        </section>
      ) : (
        <ManualBuilder t={t} />
      )}

      <section aria-label="Fixture list" className="space-y-5">
        {t.fixtures.length === 0 ? (
          <Empty icon={<Swords size={26} />} title="No fixtures yet" body={mode === 'auto' ? 'Pick a format and generate, or switch to Manual to pair entries yourself.' : 'Use quick add or drag entries into slots, then commit them.'} />
        ) : (
          grouped.map(([stage, list]) => (
            <div key={stage}>
              <div className="mb-3 flex items-center gap-3">
                <span className="relative grid h-10 min-w-10 place-items-center overflow-hidden rounded-xl bg-[var(--accent)] px-2 font-display text-sm font-extrabold text-[color:var(--accent-ink)]">
                  <Pattern kind={g.pattern} opacity={0.18} />
                  <span className="relative">{stage.startsWith('Group ') ? stage.slice(6) : stage === 'League' ? 'L' : stage === 'Final' ? 'F' : stage.split(/[- ]/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}</span>
                </span>
                <div>
                  <h3 className="text-lg font-extrabold leading-tight">{stage}</h3>
                  <div className="text-xs text-muted">{list.filter((f) => !f.bye).length} matches · {list.filter((f) => f.done && !f.bye).length} played</div>
                </div>
                <div className="h-px flex-1 bg-line" aria-hidden />
              </div>
              <div className="grid gap-2.5 xl:grid-cols-2">
                {list.map((f) => (
                  <FixtureTicket key={f.id} t={t} f={f} warn={clash.has(f.id) ? 'Venue clash' : undefined} onChange={(p) => updateFixture(t.gameId, f.id, p)} onDelete={() => deleteFixture(f.id)} />
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      <Dialog open={confirmGen} title="Replace current fixtures?" onClose={() => setConfirmGen(false)} actions={<><button type="button" className="btn btn-ghost" onClick={() => setConfirmGen(false)}>Cancel</button><button type="button" className="btn btn-primary" onClick={generate}>Regenerate</button></>}>
        {played ? 'Some results are already saved. Regenerating removes every fixture and result for this game.' : 'The existing fixtures for this game will be replaced.'}
      </Dialog>
      <Dialog open={confirmClear} title="Clear all fixtures?" onClose={() => setConfirmClear(false)} actions={<><button type="button" className="btn btn-ghost" onClick={() => setConfirmClear(false)}>Cancel</button><button type="button" className="btn bg-red-700 text-white hover:bg-red-800" onClick={() => { setFixtures(t.gameId, [], { rosterDirty: false, groupOf: undefined }); setConfirmClear(false); }}>Clear</button></>}>
        Removes every fixture{played ? ' and saved result' : ''} for {g.name}. Entries are kept.
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ manual */

type Slot = { key: string; a: string | null; b: string | null };

function ManualBuilder({ t }: { t: Tournament }) {
  const g = gameById(t.gameId);
  const { setFixtures } = useStore();
  const [qa, setQa] = useState('');
  const [qb, setQb] = useState('');
  const [qStage, setQStage] = useState('League');
  const [qDate, setQDate] = useState<string | undefined>(t.sched.start);
  const [qTime, setQTime] = useState<string | undefined>(t.sched.time);
  const [qErr, setQErr] = useState('');
  const [dupOk, setDupOk] = useState(false);

  const [slots, setSlots] = useState<Slot[]>([{ key: uid(), a: null, b: null }, { key: uid(), a: null, b: null }]);
  const [picked, setPicked] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [sStage, setSStage] = useState('League');
  const [sMsg, setSMsg] = useState('');

  const opts = t.entries.map((e) => ({ value: e.id, label: e.name }));
  const name = (id: string | null) => entryName(t, id);
  const quickDup = !!qa && !!qb && isDuplicate(t.fixtures, qa, qb, splitStage(qStage).stage);

  const quickAdd = () => {
    if (!qa || !qb) return setQErr('Choose both sides.');
    if (qa === qb) return setQErr("An entry can't play itself.");
    if (quickDup && !dupOk) { setDupOk(true); return setQErr('This pairing already exists in that stage. Press Add again to add it anyway.'); }
    const [code] = nextCodes(t, g.short, 1);
    const f: Fixture = { id: uid(), code, ...splitStage(qStage), a: qa, b: qb, date: qDate, time: qTime, venue: 1, done: false };
    setFixtures(t.gameId, [...t.fixtures, f]);
    setQa(''); setQb(''); setQErr(''); setDupOk(false);
  };

  const fill = (key: string, side: 'a' | 'b', id: string) => {
    setSlots((s) => s.map((x) => {
      if (x.key !== key) return x;
      const other = side === 'a' ? x.b : x.a;
      if (other === id) { setSMsg("An entry can't play itself."); return x; }
      setSMsg('');
      return { ...x, [side]: id };
    }));
    setPicked(null);
  };
  const onDrop = (e: DragEvent, key: string, side: 'a' | 'b') => {
    e.preventDefault();
    setDragOver(null);
    const id = e.dataTransfer.getData('text/plain');
    if (id) fill(key, side, id);
  };
  const tapSide = (key: string, side: 'a' | 'b', cur: string | null) => {
    if (picked) fill(key, side, picked);
    else if (cur) setSlots((s) => s.map((x) => (x.key === key ? { ...x, [side]: null } : x)));
  };

  const ready = slots.filter((s) => s.a && s.b);
  const commit = () => {
    const stage = splitStage(sStage);
    const dups = ready.filter((s) => isDuplicate(t.fixtures, s.a!, s.b!, stage.stage));
    const codes = nextCodes(t, g.short, ready.length);
    const add: Fixture[] = ready.map((s, i) => ({ id: uid(), code: codes[i], ...stage, a: s.a, b: s.b, done: false }));
    setFixtures(t.gameId, [...t.fixtures, ...add]);
    setSlots([{ key: uid(), a: null, b: null }]);
    setSMsg(dups.length ? `Added ${add.length}. Note: ${dups.length} duplicate ${dups.length === 1 ? 'pairing' : 'pairings'} in ${sStage}.` : `Added ${add.length} ${add.length === 1 ? 'fixture' : 'fixtures'} to ${sStage}. Set times on the Schedule tab.`);
  };
  const used = new Set(slots.flatMap((s) => [s.a, s.b]).filter(Boolean) as string[]);

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <section className="card space-y-3 p-4 sm:p-5" aria-label="Quick add">
        <h2 className="text-lg font-bold">Quick add</h2>
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Dropdown label="Team A" value={qa} options={opts.map((o) => ({ ...o, disabled: o.value === qb }))} onChange={(v) => { setQa(v); setQErr(''); setDupOk(false); }} placeholder="Choose…" />
          <Dropdown label="Team B" value={qb} options={opts.map((o) => ({ ...o, disabled: o.value === qa }))} onChange={(v) => { setQb(v); setQErr(''); setDupOk(false); }} placeholder="Choose…" />
          <Dropdown label="Stage" value={qStage} options={stageOptions()} onChange={(v) => { setQStage(v); setDupOk(false); }} />
          <DatePicker label="Date" value={qDate} onChange={setQDate} />
          <TimePicker label="Time" value={qTime} onChange={setQTime} />
          <div className="flex items-end"><button type="button" className="btn btn-primary w-full" onClick={quickAdd}><Plus size={16} aria-hidden />Add fixture</button></div>
        </div>
        {quickDup && !qErr && <p className="flex items-center gap-1.5 text-xs font-medium text-amber-800"><AlertTriangle size={13} aria-hidden />This pairing already exists in {qStage}.</p>}
        {qErr && <p className="text-xs font-medium text-red-700" role="alert">{qErr}</p>}
      </section>

      <section className="card space-y-3 p-4 sm:p-5" aria-label="Drag and drop pairing">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Pair by drag &amp; drop</h2>
          <span className="text-xs text-muted">Drag a chip onto a slot, or tap a chip then tap a slot.</span>
        </div>
        <div className="flex flex-wrap gap-2 rounded-2xl bg-paper p-2.5" aria-label="Entry pool">
          {t.entries.map((e) => (
            <button
              key={e.id}
              type="button"
              draggable
              onDragStart={(ev) => { ev.dataTransfer.setData('text/plain', e.id); ev.dataTransfer.effectAllowed = 'copy'; }}
              onClick={() => setPicked(picked === e.id ? null : e.id)}
              aria-pressed={picked === e.id}
              className={cx('inline-flex min-h-[40px] cursor-grab items-center gap-1.5 rounded-full border bg-white py-1 pl-1 pr-3 text-sm font-semibold transition active:cursor-grabbing', picked === e.id ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]' : 'border-line hover:-translate-y-0.5', used.has(e.id) && picked !== e.id && 'opacity-55')}
            >
              <Crest name={e.name} size={28} />{e.name}
            </button>
          ))}
        </div>
        <ul className="space-y-2">
          {slots.map((s, i) => (
            <li key={s.key} className="flex items-center gap-2">
              <span className="w-6 shrink-0 text-right font-mono text-xs text-muted">{i + 1}</span>
              {(['a', 'b'] as const).map((side, k) => (
                <div key={side} className="contents">
                  {k === 1 && <span className="shrink-0 font-mono text-xs font-bold text-muted">vs</span>}
                  <button
                    type="button"
                    onDragOver={(e) => { e.preventDefault(); setDragOver(s.key + side); }}
                    onDragLeave={() => setDragOver(null)}
                    onDrop={(e) => onDrop(e, s.key, side)}
                    onClick={() => tapSide(s.key, side, s[side])}
                    aria-label={s[side] ? `Slot ${i + 1} side ${side.toUpperCase()}: ${name(s[side])}. Activate to ${picked ? 'replace' : 'clear'}.` : `Slot ${i + 1} side ${side.toUpperCase()}: empty${picked ? '. Activate to fill.' : ''}`}
                    className={cx('flex h-12 min-w-0 flex-1 items-center gap-2 rounded-ctl border-2 px-2 text-left text-sm transition', s[side] ? 'border-line bg-white font-semibold' : 'border-dashed border-line bg-paper/60 text-muted', (dragOver === s.key + side || (picked && !s[side])) && 'border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_8%,white)]')}
                  >
                    {s[side] ? <><Crest name={name(s[side])} size={28} /><span className="truncate">{name(s[side])}</span></> : <span className="truncate">Drop {side.toUpperCase()}</span>}
                  </button>
                </div>
              ))}
              <button type="button" className="icon-btn shrink-0" aria-label={`Remove slot ${i + 1}`} onClick={() => setSlots(slots.filter((x) => x.key !== s.key))}><X size={16} /></button>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-end gap-2 border-t border-line pt-3">
          <button type="button" className="btn btn-ghost" onClick={() => setSlots([...slots, { key: uid(), a: null, b: null }])}><Plus size={16} aria-hidden />Add slot</button>
          <div className="flex-1" />
          <Dropdown className="w-[170px]" ariaLabel="Stage to commit to" value={sStage} options={stageOptions()} onChange={setSStage} />
          <button type="button" className="btn btn-primary" disabled={!ready.length} onClick={commit}><Check size={16} aria-hidden />Commit {ready.length || ''} to {sStage}</button>
        </div>
        {sMsg && <p className="text-xs font-medium text-muted" role="status">{sMsg}</p>}
      </section>
    </div>
  );
}

/** Tiny CSS diagrams illustrating each format. */
function FormatArt({ id, color }: { id: Format; color: string }) {
  const box = (k: string) => <span key={k} className="block h-2.5 w-2.5 rounded-[3px]" style={{ background: color }} />;
  const ghost = (k: string) => <span key={k} className="block h-2.5 w-2.5 rounded-[3px] border" style={{ borderColor: color, opacity: 0.5 }} />;
  const matrix = (n: number) => (
    <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${n}, 10px)` }}>
      {Array.from({ length: n * n }, (_, i) => (Math.floor(i / n) === i % n ? ghost(String(i)) : box(String(i))))}
    </div>
  );
  const bracket = (h = 56) => (
    <div className="flex items-center" style={{ height: h }}>
      <div className="flex h-full flex-col justify-around">
        {[0, 1].map((k) => <div key={k} className="h-[40%] w-4 rounded-r-md border-y-2 border-r-2" style={{ borderColor: color }} />)}
      </div>
      <div className="h-1/2 w-4 rounded-r-md border-y-2 border-r-2" style={{ borderColor: color }} />
      <div className="w-3 border-t-2" style={{ borderColor: color }} />
      <span className="h-3 w-3 rounded-full" style={{ background: color }} />
    </div>
  );
  return (
    <div className="absolute inset-0 flex items-center justify-center gap-3" aria-hidden>
      {id === 'rr' && matrix(5)}
      {id === 'ko' && bracket(64)}
      {id === 'lko' && <>{matrix(4)}{bracket(48)}</>}
      {id === 'gko' && (
        <>
          <div className="flex flex-col gap-2">
            {[0, 1].map((k) => <div key={k} className="grid grid-cols-3 gap-[3px] rounded-md border-2 p-1" style={{ borderColor: color }}>{[0, 1, 2].map((i) => box(`${k}${i}`))}</div>)}
          </div>
          {bracket(48)}
        </>
      )}
    </div>
  );
}
