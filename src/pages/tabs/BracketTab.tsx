import { Crown, GitBranch } from 'lucide-react';
import { entryName } from '../../lib/store';
import type { Fixture, Tournament } from '../../lib/types';
import { KO_STAGES, isKO, podium, winnerOf } from '../../lib/tournament';
import { Crest, Empty, TbdCrest, cx } from '../../components/ui';
import { fmtScore, seedLabel } from '../../components/FixtureTicket';
import { href } from '../../lib/router';
import { Pattern } from '../../components/game-ui';

const SHORT: Record<string, string> = { 'Quarter-final': 'Quarter-finals', 'Semi-final': 'Semi-finals', Final: 'Final' };

export function BracketTab({ t }: { t: Tournament }) {
  const ko = t.fixtures.filter(isKO);
  if (!ko.length) {
    return (
      <Empty
        icon={<GitBranch size={26} />}
        title={t.fixtures.length ? 'No knockout stage' : 'No bracket yet'}
        body={t.fixtures.length ? 'This format is decided on the table. Choose Knockout, League + Knockout or Groups + Knockout to get a bracket.' : 'Generate fixtures with a knockout format to see the bracket.'}
        action={<a className="btn btn-ghost" href={href({ page: 'game', id: t.gameId, tab: 'fixtures' })}>Open fixtures</a>}
      />
    );
  }
  const name = (id: string | null) => entryName(t, id);
  const cols = KO_STAGES.map((stage) => ({ stage, list: ko.filter((f) => f.stage === stage).sort((a, b) => (a.slot ?? 0) - (b.slot ?? 0)) })).filter((c) => c.list.length);
  const champ = podium(t, (id) => name(id)).gold;
  const finalDone = ko.some((f) => f.stage === 'Final' && winnerOf(f));

  return (
    <section className="card relative overflow-hidden" aria-label="Knockout bracket">
      <Pattern kind="dots" opacity={0.07} color="#141414" />
      <div className="relative overflow-x-auto p-4 sm:p-6">
        <div className="flex min-w-max items-stretch gap-8">
          {cols.map((c, ci) => {
            const pairs: Fixture[][] = [];
            for (let i = 0; i < c.list.length; i += 2) pairs.push(c.list.slice(i, i + 2));
            return (
              <div key={c.stage} className="flex w-[210px] flex-col">
                <h3 className="mx-auto mb-4 rounded-full bg-ink px-3 py-1 text-center text-[11px] font-bold uppercase tracking-[0.14em] text-white">{SHORT[c.stage] ?? c.stage}</h3>
                <div className="flex flex-1 flex-col justify-around gap-3">
                  {pairs.map((p, pi) => (
                    <div key={pi} className="relative flex flex-1 flex-col justify-around gap-3">
                      {p.map((f) => <Match key={f.id} f={f} name={name} hasPrev={ci > 0} isLast={ci === cols.length - 1} />)}
                      {p.length === 2 && (
                        <span className="pointer-events-none absolute -right-4 top-1/4 bottom-1/4 w-4 rounded-r-lg border-y-2 border-r-2 border-line" aria-hidden />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          <div className="flex w-[200px] flex-col">
            <h3 className="mx-auto mb-4 rounded-full bg-[var(--accent)] px-3 py-1 text-center text-[11px] font-bold uppercase tracking-[0.14em] text-[color:var(--accent-ink)]">Champion</h3>
            <div className="flex flex-1 items-center">
              <div className={cx('relative w-full -rotate-3 rounded-[22px] p-4 text-center shadow-lift transition', champ && finalDone ? 'bg-[var(--accent)] text-[color:var(--accent-ink)]' : 'border-2 border-dashed border-line bg-paper text-muted')}>
                <span className="absolute -left-4 top-1/2 w-4 border-t-2 border-line" aria-hidden />
                <Crown size={26} className="mx-auto mb-2" aria-hidden />
                {champ && finalDone ? (
                  <>
                    <Crest name={name(champ)} size={56} className="mx-auto ring-4 ring-white/40" />
                    <div className="mt-2 font-display text-lg font-extrabold leading-tight">{name(champ)}</div>
                  </>
                ) : <div className="font-display text-sm font-bold">To be decided</div>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Match({ f, name, hasPrev, isLast }: { f: Fixture; name: (id: string | null) => string; hasPrev: boolean; isLast: boolean }) {
  const w = winnerOf(f);
  const row = (id: string | null, src: string | undefined, score: number | undefined) => {
    const won = !!w && w === id;
    const lost = !!w && !!id && w !== id;
    return (
      <div className={cx('flex h-10 items-center gap-2 px-2.5', won && 'bg-[color-mix(in_srgb,var(--accent)_12%,white)]')}>
        {id ? <Crest name={name(id)} size={24} /> : <TbdCrest size={24} />}
        <span className={cx('min-w-0 flex-1 truncate text-[13px]', !id && 'text-muted', won && 'font-extrabold', lost && 'text-muted', id && !won && !lost && 'font-semibold')}>
          {id ? name(id) : f.bye ? 'BYE' : src ? seedLabel(src) : 'TBD'}
        </span>
        <span className={cx('font-mono text-sm', won ? 'font-extrabold' : 'text-muted')}>{f.done && !f.bye ? fmtScore(score) : ''}</span>
      </div>
    );
  };
  return (
    <div className="relative">
      {hasPrev && <span className="absolute -left-4 top-1/2 w-4 border-t-2 border-line" aria-hidden />}
      {isLast && <span className="absolute -right-4 top-1/2 w-4 border-t-2 border-line" aria-hidden />}
      <div className={cx('relative overflow-hidden rounded-2xl border bg-white shadow-card', f.bye ? 'border-dashed border-line opacity-70' : 'border-line')}>
        {w && <span className="absolute inset-y-0 left-0 w-1 bg-[var(--accent)]" aria-hidden />}
        {row(f.a, f.srcA, f.scoreA)}
        <div className="border-t border-line/70" />
        {row(f.b, f.srcB, f.scoreB)}
      </div>
      {f.code && !f.bye && <span className="absolute -top-2 right-2 rounded bg-white px-1 font-mono text-[10px] text-muted">{f.code}</span>}
    </div>
  );
}
