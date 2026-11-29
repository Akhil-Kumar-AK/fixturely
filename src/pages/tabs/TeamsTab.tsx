import { useState } from 'react';
import { Pencil, Plus, Trash2, User, UserPlus, Users, X, Building, Save } from 'lucide-react';
import { useStore } from '../../lib/store';
import { gameById } from '../../lib/games';
import type { Entry, Tournament } from '../../lib/types';
import { computeTable, formOf, uid } from '../../lib/tournament';
import { crestGradient, initials } from '../../lib/theme';
import { Dialog, Empty, Notice, Segmented, TextField, cx } from '../../components/ui';
import { href } from '../../lib/router';
import { MatchMeter, Pattern } from '../../components/game-ui';

type Row = { key: string; name: string };
const blankRows = (n: number): Row[] => Array.from({ length: n }, () => ({ key: uid(), name: '' }));

export function TeamsTab({ t }: { t: Tournament }) {
  const g = gameById(t.gameId);
  const overall = computeTable(t.entries.map((e) => e.id), t.fixtures, t.pts, (id) => t.entries.find((e) => e.id === id)?.name ?? id);
  const statsFor = (id: string) => {
    const i = overall.findIndex((r) => r.id === id);
    if (i < 0) return null;
    const r = overall[i];
    return { rank: i + 1, p: r.p, w: r.w, d: r.d, l: r.l, pts: r.pts, form: formOf(id, t.fixtures) };
  };
  const { addEntry, updateEntry, removeEntry, patchTournament } = useStore();
  const team = t.mode === 'team';
  const word = team ? 'team' : 'player';

  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [dept, setDept] = useState('');
  const [rows, setRows] = useState<Row[]>(blankRows(Math.min(g.squad, 3)));
  const [cap, setCap] = useState<string | undefined>();
  const [vice, setVice] = useState<string | undefined>();
  const [touched, setTouched] = useState(false);
  const [confirmDel, setConfirmDel] = useState<Entry | null>(null);

  const clean = rows.filter((r) => r.name.trim());
  const dupName = t.entries.some((e) => e.id !== editId && e.name.trim().toLowerCase() === name.trim().toLowerCase());
  const playerNames = clean.map((r) => r.name.trim().toLowerCase());
  const dupPlayer = playerNames.length !== new Set(playerNames).size;
  const nameErr = !name.trim() ? `Enter a ${word} name` : dupName ? `A ${word} with this name already exists` : undefined;
  const squadErr = team && !clean.length ? 'Add at least one player' : dupPlayer ? 'Player names in a squad must be different' : undefined;

  const resetForm = () => {
    setEditId(null); setName(''); setDept(''); setRows(blankRows(Math.min(g.squad, 3)));
    setCap(undefined); setVice(undefined); setTouched(false);
  };

  const submit = () => {
    setTouched(true);
    if (nameErr || squadErr) return;
    const players = team ? clean.map((r) => r.name.trim()) : [name.trim()];
    const capName = team ? clean.find((r) => r.key === cap)?.name.trim() : undefined;
    const viceName = team ? clean.find((r) => r.key === vice)?.name.trim() : undefined;
    const e: Entry = { id: editId ?? uid(), name: name.trim(), dept: dept.trim(), players, captain: capName, vice: viceName };
    editId ? updateEntry(t.gameId, e) : addEntry(t.gameId, e);
    resetForm();
  };

  const startEdit = (e: Entry) => {
    setEditId(e.id);
    setName(e.name);
    setDept(e.dept);
    const r = e.players.map((p) => ({ key: uid(), name: p }));
    setRows(r.length ? r : blankRows(1));
    setCap(r.find((x) => x.name === e.captain)?.key);
    setVice(r.find((x) => x.name === e.vice)?.key);
    setTouched(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleCap = (k: string) => { setCap(cap === k ? undefined : k); if (vice === k) setVice(undefined); };
  const toggleVice = (k: string) => { setVice(vice === k ? undefined : k); if (cap === k) setCap(undefined); };

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr] lg:items-start">
      <section className="card overflow-hidden lg:sticky lg:top-[140px]" aria-label={editId ? `Edit ${word}` : `Add ${word}`}>
        <div className="relative overflow-hidden bg-ink px-4 py-4 text-white sm:px-5">
          <Pattern kind={g.pattern} opacity={0.08} color="#fff" />
          <div className="absolute -right-6 -top-10 h-28 w-28 rounded-full blur-2xl" style={{ background: g.accent, opacity: 0.6 }} aria-hidden />
          <div className="relative flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/60">{editId ? 'Editing' : 'Registration'}</div>
              <h2 className="text-xl font-extrabold">{editId ? `Edit ${word}` : `Add a ${word}`}</h2>
            </div>
            {editId ? <button type="button" className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 hover:bg-white/20" aria-label="Cancel editing" onClick={resetForm}><X size={18} /></button>
              : <span className="grid h-11 w-11 place-items-center rounded-2xl" style={{ background: g.accent, color: 'var(--accent-ink)' }}>{team ? <Users size={20} aria-hidden /> : <User size={20} aria-hidden />}</span>}
          </div>
          {team && <div className="relative mt-3 flex items-center gap-2"><div className="flex-1"><MatchMeter done={clean.length} total={g.squad} color={g.accent} track="rgba(255,255,255,.14)" /></div><span className="font-mono text-xs font-bold text-white/80">{clean.length}/{g.squad}</span></div>}
        </div>
        <div className="p-4 sm:p-5">
        {g.entry === 'both' && (
          <Segmented
            className="mb-4 w-full"
            ariaLabel="Entry mode"
            value={t.mode}
            onChange={(m) => patchTournament(t.gameId, () => ({ mode: m }))}
            options={[{ value: 'single', label: 'Singles', icon: <User size={15} aria-hidden /> }, { value: 'team', label: 'Teams', icon: <Users size={15} aria-hidden /> }]}
          />
        )}
        <div className="space-y-3.5">
          <TextField label={team ? 'Team name' : 'Player name'} value={name} onChange={setName} placeholder={team ? 'e.g. Finance Falcons' : 'e.g. Priya Sharma'} error={touched ? nameErr : undefined} onEnter={!team ? submit : undefined} />
          <TextField label="Department" value={dept} onChange={setDept} placeholder="e.g. Engineering" onEnter={!team ? submit : undefined} />

          {team && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="ctl-label mb-0">Squad</span>
                <span className={cx('font-mono text-xs font-bold', clean.length > g.squad ? 'text-red-700' : 'text-muted')}>Squad {clean.length}/{g.squad}</span>
              </div>
              <ul className="space-y-2">
                {rows.map((r, i) => (
                  <li key={r.key} className="flex items-center gap-1.5">
                    <span className="w-5 shrink-0 text-right font-mono text-xs text-muted">{i + 1}</span>
                    <input
                      className="ctl min-w-0 flex-1"
                      value={r.name}
                      placeholder={`Player ${i + 1}`}
                      aria-label={`Player ${i + 1} name`}
                      maxLength={40}
                      onChange={(e) => setRows(rows.map((x) => (x.key === r.key ? { ...x, name: e.target.value } : x)))}
                    />
                    <RoleBtn label="C" title="Captain" on={cap === r.key} disabled={!r.name.trim()} onClick={() => toggleCap(r.key)} />
                    <RoleBtn label="VC" title="Vice-captain" on={vice === r.key} disabled={!r.name.trim()} onClick={() => toggleVice(r.key)} />
                    <button type="button" className="icon-btn shrink-0" aria-label={`Remove player ${i + 1}`} disabled={rows.length === 1} onClick={() => { setRows(rows.filter((x) => x.key !== r.key)); if (cap === r.key) setCap(undefined); if (vice === r.key) setVice(undefined); }}><X size={16} /></button>
                  </li>
                ))}
              </ul>
              <button type="button" className="btn btn-ghost mt-2 h-10 w-full border-dashed" disabled={rows.length >= g.squad} onClick={() => setRows([...rows, { key: uid(), name: '' }])}>
                <UserPlus size={16} aria-hidden />{rows.length >= g.squad ? `Squad full (${g.squad})` : 'Add player'}
              </button>
              {touched && squadErr && <p className="mt-1.5 text-xs font-medium text-red-700">{squadErr}</p>}
              <p className="mt-2 text-xs text-muted">One captain (C) and one vice-captain (VC), on different players.</p>
            </div>
          )}

          <button type="button" className="btn btn-primary w-full" onClick={submit}>
            {editId ? <Save size={16} aria-hidden /> : <Plus size={16} aria-hidden />}{editId ? 'Save changes' : `Add ${word}`}
          </button>
        </div>
        </div>
      </section>

      <section className="space-y-3" aria-label="Entries">
        {t.rosterDirty && t.fixtures.length > 0 && (
          <Notice onClose={() => patchTournament(t.gameId, () => ({ rosterDirty: false }))}>
            <b>Changed since fixtures were generated.</b> Regenerate on the <a className="font-semibold underline" href={href({ page: 'game', id: t.gameId, tab: 'fixtures' })}>Fixtures tab</a> to include the latest roster.
          </Notice>
        )}
        {t.entries.length === 0 ? (
          <Empty icon={<Users size={26} />} title={`No ${word}s yet`} body={`Add ${team ? 'teams with their squads' : 'players'} using the form. You need at least two to create fixtures.`} />
        ) : (
          <>
            <div className="flex items-center justify-between px-1 text-sm text-muted"><span><b className="text-ink">{t.entries.length}</b> {t.entries.length === 1 ? word : `${word}s`} registered</span></div>
            <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
              {t.entries.map((e, i) => <EntryCard key={e.id} e={e} index={i} squad={g.squad} team={team} prefix={g.short} stats={statsFor(e.id)} onEdit={() => startEdit(e)} onRemove={() => setConfirmDel(e)} />)}
            </div>
          </>
        )}
      </section>

      <Dialog
        open={!!confirmDel}
        title={`Remove ${confirmDel?.name}?`}
        onClose={() => setConfirmDel(null)}
        actions={<>
          <button type="button" className="btn btn-ghost" onClick={() => setConfirmDel(null)}>Keep</button>
          <button type="button" className="btn bg-red-700 text-white hover:bg-red-800" onClick={() => { if (confirmDel) removeEntry(t.gameId, confirmDel.id); if (confirmDel?.id === editId) resetForm(); setConfirmDel(null); }}>Remove</button>
        </>}
      >
        {t.fixtures.length ? 'Existing fixtures that include this entry will show it as removed until you regenerate.' : 'They can be added again later.'}
      </Dialog>
    </div>
  );
}

function RoleBtn({ label, title, on, onClick, disabled }: { label: string; title: string; on: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={`${title}${on ? ' (selected)' : ''}`}
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={cx('h-11 w-10 shrink-0 rounded-ctl border font-mono text-xs font-bold transition disabled:opacity-30', on ? 'border-transparent bg-[var(--accent)] text-[color:var(--accent-ink)]' : 'border-line bg-white text-muted hover:text-ink')}
    >
      {label}
    </button>
  );
}

type PassStats = { rank: number; p: number; w: number; d: number; l: number; pts: number; form: ('W' | 'D' | 'L')[] } | null;

const MEDALS = ['linear-gradient(135deg,#f7d774,#d9a521)', 'linear-gradient(135deg,#eef0f3,#b4bac4)', 'linear-gradient(135deg,#f0c39a,#b8743e)'];

/** Event-pass style entry card: monogram stub, perforation, live stats, squad and barcode. */
function EntryCard({ e, team, index, squad, prefix, stats, onEdit, onRemove }: { e: Entry; team: boolean; index: number; squad: number; prefix: string; stats: PassStats; onEdit: () => void; onRemove: () => void }) {
  const grad = crestGradient(e.name);
  const seed = String(index + 1).padStart(2, '0');
  const medal = stats && stats.p > 0 && stats.rank <= 3 ? stats.rank - 1 : -1;
  const shown = e.players.slice(0, 6);
  return (
    <article className="lift group relative flex min-h-[176px] overflow-hidden rounded-[24px] bg-white shadow-card ring-1 ring-line/70">
      {/* stub */}
      <div className="relative flex w-[104px] shrink-0 flex-col items-center justify-between overflow-hidden py-3.5 text-white sm:w-[116px]" style={{ background: grad.css }}>
        <Pattern kind="dots" opacity={0.16} color="#fff" />
        <div className="holo absolute inset-0" aria-hidden />
        <div className="relative flex w-full items-center justify-between px-3 font-mono text-[10px] font-bold tracking-wider opacity-85">
          <span>SEED</span><span>#{seed}</span>
        </div>
        <div className="relative font-display text-[42px] font-extrabold leading-none tracking-tight drop-shadow-[0_4px_10px_rgba(0,0,0,.25)]">{initials(e.name)}</div>
        <div className="relative flex flex-col items-center gap-1">
          {medal >= 0 ? (
            <span className="rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-ink shadow" style={{ background: MEDALS[medal] }}>Rank {stats!.rank}</span>
          ) : stats && stats.p > 0 ? (
            <span className="rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">Rank {stats.rank}</span>
          ) : (
            <span className="rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">{team ? 'Team' : 'Player'}</span>
          )}
        </div>
      </div>

      {/* perforation */}
      <div className="relative w-0 border-l-2 border-dashed border-line" aria-hidden>
        <span className="absolute -left-[9px] -top-2 h-4 w-4 rounded-full bg-paper" />
        <span className="absolute -bottom-2 -left-[9px] h-4 w-4 rounded-full bg-paper" />
      </div>

      {/* body */}
      <div className="flex min-w-0 flex-1 flex-col gap-2.5 p-3.5 pl-4">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-display text-[17px] font-extrabold leading-tight">{e.name}</h3>
            <div className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted">
              <Building size={12} aria-hidden className="shrink-0" />{e.dept || 'No department'}
            </div>
          </div>
          <div className="-mr-1 -mt-1 flex shrink-0 gap-0.5 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <button type="button" className="icon-btn" aria-label={`Edit ${e.name}`} onClick={onEdit}><Pencil size={15} /></button>
            <button type="button" className="icon-btn hover:!text-red-700" aria-label={`Remove ${e.name}`} onClick={onRemove}><Trash2 size={15} /></button>
          </div>
        </div>

        {/* live stats */}
        <div className="grid grid-cols-4 gap-1.5">
          {(['p', 'w', 'l', 'pts'] as const).map((k) => (
            <div key={k} className={cx('rounded-xl px-1.5 py-1.5 text-center', k === 'pts' ? 'bg-ink text-white' : 'bg-paper')}>
              <div className="font-display text-base font-extrabold leading-none">{stats ? stats[k] : 0}</div>
              <div className={cx('mt-0.5 text-[9px] font-bold uppercase tracking-wider', k === 'pts' ? 'text-white/60' : 'text-muted')}>{{ p: 'Played', w: 'Won', l: 'Lost', pts: 'Pts' }[k]}</div>
            </div>
          ))}
        </div>

        {team ? (
          <div className="flex items-center gap-2">
            <div className="flex -space-x-1.5" aria-label={`Squad: ${e.players.join(', ')}`}>
              {shown.map((p) => (
                <span key={p} title={p + (p === e.captain ? ' (Captain)' : p === e.vice ? ' (Vice-captain)' : '')} className="relative grid h-7 w-7 place-items-center rounded-full border-2 border-white text-[10px] font-bold text-white" style={{ background: grad.c2, boxShadow: p === e.captain ? '0 0 0 2px #d9a521' : p === e.vice ? '0 0 0 2px #9aa1ab' : undefined }}>
                  {initials(p)}
                  {(p === e.captain || p === e.vice) && <span className={cx('absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded px-0.5 font-mono text-[8px] leading-tight', p === e.captain ? 'bg-[#d9a521] text-ink' : 'bg-[#9aa1ab] text-ink')}>{p === e.captain ? 'C' : 'VC'}</span>}
                </span>
              ))}
              {e.players.length > shown.length && <span className="grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-paper text-[10px] font-bold text-muted">+{e.players.length - shown.length}</span>}
            </div>
            <span className="ml-auto font-mono text-[11px] font-bold text-muted">{e.players.length}/{squad}</span>
          </div>
        ) : null}

        <div className="mt-auto flex items-end justify-between gap-2 border-t border-dashed border-line pt-2">
          <div className="flex gap-1" aria-label={stats?.form.length ? `Form: ${stats.form.join(' ')}` : 'No results yet'}>
            {stats?.form.length ? stats.form.map((r, i) => (
              <span key={i} className={cx('grid h-5 w-5 place-items-center rounded-md font-mono text-[10px] font-bold', r === 'W' ? 'bg-emerald-600 text-white' : r === 'L' ? 'bg-red-600 text-white' : 'bg-[#d9d3c6] text-ink')}>{r}</span>
            )) : <span className="text-[11px] font-semibold text-muted">No results yet</span>}
          </div>
          <div className="flex flex-col items-end gap-0.5" aria-hidden>
            <div className="h-[18px] w-[72px]" style={{ backgroundImage: barcode(e.id) }} />
            <span className="font-mono text-[9px] font-bold tracking-[0.2em] text-muted">{prefix}-{seed}</span>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Deterministic barcode stripes from an id. */
function barcode(id: string) {
  const stops: string[] = [];
  let x = 0;
  for (let i = 0; i < 18 && x < 72; i++) {
    const c = id.charCodeAt(i % id.length);
    const w = 1 + (c % 3);
    const gap = 1 + ((c >> 2) % 3);
    stops.push(`#141414 ${x}px ${x + w}px`, `transparent ${x + w}px ${x + w + gap}px`);
    x += w + gap;
  }
  return `linear-gradient(90deg, ${stops.join(', ')}, transparent ${x}px)`;
}
