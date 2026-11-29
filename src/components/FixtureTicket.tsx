import { useState } from 'react';
import { ArrowLeftRight, Check, MapPin, Pencil, Trash2, X } from 'lucide-react';
import type { Fixture, Tournament } from '../lib/types';
import { gameById } from '../lib/games';
import { entryName } from '../lib/store';
import { isDuplicate, winnerOf } from '../lib/tournament';
import { Pattern } from './game-ui';
import { Crest, DatePicker, Dropdown, TbdCrest, TimePicker, cx, fmtDate } from './ui';

export const venueOptions = (word: string, n = 8) => Array.from({ length: n }, (_, i) => ({ value: String(i + 1), label: `${word} ${i + 1}` }));

export function FixtureTicket({ t, f, onChange, onDelete, warn }: { t: Tournament; f: Fixture; onChange: (patch: Partial<Fixture>) => void; onDelete: () => void; warn?: string }) {
  const g = gameById(t.gameId);
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState<Partial<Fixture>>({});
  const name = (id: string | null) => entryName(t, id);
  const linked = f.round !== undefined && f.slot !== undefined && (f.round > 0 || !!f.srcA || !!f.srcB);
  const w = winnerOf(f);

  const open = () => { setDraft({ a: f.a, b: f.b, date: f.date, time: f.time, venue: f.venue }); setEdit(true); };
  const selfPair = !!draft.a && draft.a === draft.b;
  const dup = !!draft.a && !!draft.b && !selfPair && isDuplicate(t.fixtures, draft.a, draft.b, f.stage, f.id);
  const opts = t.entries.map((e) => ({ value: e.id, label: e.name }));

  if (f.bye) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line bg-white/60 px-3 py-2.5 text-sm">
        <span className="rounded-lg bg-paper px-2 py-1 font-mono text-[11px] font-bold text-muted">BYE</span>
        <Crest name={name(f.a ?? f.b)} size={26} />
        <span className="font-semibold">{name(f.a ?? f.b)}</span>
        <span className="text-muted">advances automatically</span>
      </div>
    );
  }

  return (
    <article className={cx('card relative flex overflow-hidden', warn && 'ring-2 ring-amber-400')}>
      <div className="relative flex w-[78px] shrink-0 flex-col items-center justify-center gap-1 overflow-hidden px-1 py-3" style={{ background: f.done ? '#141414' : 'var(--accent)', color: f.done ? '#fff' : 'var(--accent-ink)' }}>
        <Pattern kind={g.pattern} opacity={0.14} />
        {f.date && <span className="relative text-[10px] font-bold uppercase tracking-wider opacity-80">{fmtDate(f.date, { weekday: 'short' })}</span>}
        <span className="relative font-mono text-[17px] font-bold leading-none">{f.done ? 'FT' : f.time ?? '--:--'}</span>
        <span className="relative rounded bg-black/15 px-1 font-mono text-[10px] font-bold">{f.code}</span>
        {/* ticket notches */}
        <span className="absolute -right-2 -top-2 h-4 w-4 rounded-full bg-paper" aria-hidden />
        <span className="absolute -bottom-2 -right-2 h-4 w-4 rounded-full bg-paper" aria-hidden />
      </div>
      <div className="min-w-0 flex-1 border-l-2 border-dashed border-line p-3">
        {!edit ? (
          <>
            <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
              <span className="font-semibold text-ink/80">{f.date ? fmtDate(f.date, { weekday: 'short', day: 'numeric', month: 'short' }) : 'Date TBC'}</span>
              {f.venue && <span className="inline-flex items-center gap-1"><MapPin size={12} aria-hidden />{g.venue} {f.venue}</span>}
              {f.group && f.stage === 'Group' && <span className="rounded bg-paper px-1.5 py-0.5 font-semibold">Group {f.group}</span>}
              {warn && <span className="font-semibold text-amber-800">{warn}</span>}
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <Side name={f.a ? name(f.a) : f.srcA ? seedLabel(f.srcA) : 'TBD'} tbd={!f.a} win={!!w && w === f.a} />
              <div className="text-center">
                {f.done ? (
                  <span className="inline-flex items-center gap-1 rounded-xl bg-ink px-2.5 py-1 font-mono text-lg font-bold text-white">{fmtScore(f.scoreA)}<span className="text-white/40">:</span>{fmtScore(f.scoreB)}</span>
                ) : (
                  <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-dashed border-line font-display text-[11px] font-extrabold text-muted">VS</span>
                )}
              </div>
              <Side name={f.b ? name(f.b) : f.srcB ? seedLabel(f.srcB) : 'TBD'} tbd={!f.b} win={!!w && w === f.b} right />
            </div>
          </>
        ) : (
          <div className="space-y-2.5">
            <div className="grid gap-2 sm:grid-cols-2">
              {linked ? (
                <p className="text-xs text-muted sm:col-span-2">Sides are filled automatically from earlier results.</p>
              ) : (
                <>
                  <Dropdown ariaLabel="Side A" value={draft.a ?? ''} options={opts.map((o) => ({ ...o, disabled: o.value === draft.b }))} onChange={(v) => setDraft({ ...draft, a: v })} placeholder="Side A" />
                  <Dropdown ariaLabel="Side B" value={draft.b ?? ''} options={opts.map((o) => ({ ...o, disabled: o.value === draft.a }))} onChange={(v) => setDraft({ ...draft, b: v })} placeholder="Side B" />
                </>
              )}
              <DatePicker value={draft.date} onChange={(v) => setDraft({ ...draft, date: v })} />
              <div className="grid grid-cols-2 gap-2">
                <TimePicker value={draft.time} onChange={(v) => setDraft({ ...draft, time: v })} />
                <Dropdown ariaLabel="Venue" value={draft.venue ? String(draft.venue) : ''} placeholder={g.venue} options={venueOptions(g.venue)} onChange={(v) => setDraft({ ...draft, venue: Number(v) })} />
              </div>
            </div>
            {selfPair && <p className="text-xs font-medium text-red-700">An entry can't play itself.</p>}
            {dup && <p className="text-xs font-medium text-amber-800">This pairing already exists in {f.stage}.</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-ghost h-10" onClick={() => setEdit(false)}><X size={15} aria-hidden />Cancel</button>
              <button type="button" className="btn btn-primary h-10" disabled={selfPair} onClick={() => { onChange(linked ? { date: draft.date, time: draft.time, venue: draft.venue } : draft); setEdit(false); }}><Check size={15} aria-hidden />Save</button>
            </div>
          </div>
        )}
      </div>
      {!edit && (
        <div className="flex shrink-0 flex-col justify-center border-l border-line p-1 sm:flex-row sm:items-center">
          <button type="button" className="icon-btn" aria-label={`Swap sides for ${f.code}`} disabled={linked} title={linked ? 'Bracket slots are fixed' : 'Swap sides'} onClick={() => onChange({ a: f.b, b: f.a, scoreA: f.scoreB, scoreB: f.scoreA, srcA: f.srcB, srcB: f.srcA, detail: f.detail ? { setsA: f.detail.setsB, setsB: f.detail.setsA, wktA: f.detail.wktB, wktB: f.detail.wktA } : undefined })}><ArrowLeftRight size={16} /></button>
          <button type="button" className="icon-btn" aria-label={`Edit ${f.code}`} onClick={open}><Pencil size={16} /></button>
          <button type="button" className="icon-btn hover:!text-red-700" aria-label={`Delete ${f.code}`} onClick={onDelete}><Trash2 size={16} /></button>
        </div>
      )}
    </article>
  );
}

export const seedLabel = (src: string) => (src.startsWith('L') ? `League #${src.slice(1)}` : `Group ${src[0]} #${src.slice(1)}`);
export const fmtScore = (n?: number) => (n === undefined ? '-' : n === 0.5 ? '½' : String(n));

function Side({ name, tbd, win, right }: { name: string; tbd: boolean; win: boolean; right?: boolean }) {
  return (
    <div className={cx('flex min-w-0 items-center gap-2', right && 'flex-row-reverse text-right')}>
      {tbd ? <TbdCrest size={30} /> : <Crest name={name} size={30} />}
      <span className={cx('truncate text-sm', tbd ? 'text-muted' : 'font-semibold', win && 'font-extrabold')}>{name}</span>
    </div>
  );
}
