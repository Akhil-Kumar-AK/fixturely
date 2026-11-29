import { useMemo } from 'react';
import { Medal, Trophy } from 'lucide-react';
import { useStore, entryName } from '../../lib/store';
import { gameById } from '../../lib/games';
import type { Tournament } from '../../lib/types';
import { podium } from '../../lib/tournament';
import { Chip, Crest, Empty, TbdCrest, cx } from '../../components/ui';
import { Pattern } from '../../components/game-ui';
import { alpha } from '../../lib/theme';
import { MEDAL } from './TableTab';

export function PodiumTab({ t }: { t: Tournament }) {
  const g = gameById(t.gameId);
  const brand = useStore((s) => s.brand);
  const name = (id: string) => entryName(t, id);
  const p = podium(t, name);

  if (p.source === 'none') {
    return <Empty icon={<Medal size={26} />} title="No podium yet" body="Record some results and the podium fills in from the table or the final." />;
  }
  const dept = (id?: string) => t.entries.find((e) => e.id === id)?.dept;
  const steps = [
    { id: p.silver, place: 2, h: 'h-28 sm:h-36', medal: MEDAL[1] },
    { id: p.gold, place: 1, h: 'h-40 sm:h-52', medal: MEDAL[0] },
    { id: p.bronze, place: 3, h: 'h-20 sm:h-28', medal: MEDAL[2] },
  ];

  return (
    <section className="relative isolate overflow-hidden rounded-[28px] bg-[#121317] px-4 pb-0 pt-6 text-white shadow-lift sm:px-8" aria-label="Podium">
      {/* floodlight beams */}
      <div className="pointer-events-none absolute inset-0" aria-hidden style={{ background: `conic-gradient(from 200deg at 15% -10%, transparent 0deg, ${alpha(g.accent, 0.35)} 12deg, transparent 26deg), conic-gradient(from 135deg at 85% -10%, transparent 0deg, ${alpha(brand.primary, 0.3)} 12deg, transparent 26deg), radial-gradient(60% 40% at 50% 100%, ${alpha(g.accent, 0.35)}, transparent 70%)` }} />
      <Pattern kind="grid" opacity={0.05} color="#fff" />
      <div className="text-outline pointer-events-none absolute left-1/2 top-16 -translate-x-1/2 whitespace-nowrap font-display text-[90px] font-extrabold uppercase leading-none tracking-tighter text-white opacity-[0.08] sm:text-[140px]" aria-hidden>Champions</div>
      {p.final && p.gold && <Confetti colors={[brand.primary, brand.secondary, g.accent, '#f7d774', '#ffffff']} />}
      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-extrabold">{g.name} podium</h2>
          <p className="text-sm text-white/60">{p.source === 'final' ? 'Decided by the final' : 'From the top of the table'}</p>
        </div>
        <Chip className={p.final ? '!bg-white !text-ink' : ''} tone={p.final ? 'done' : 'live'} icon={p.final ? <Trophy size={12} aria-hidden /> : undefined}>{p.final ? 'Final' : 'In progress'}</Chip>
      </div>
      <ol className="relative mx-auto mt-6 grid max-w-2xl grid-cols-3 items-end gap-2 sm:gap-4">
        {steps.map((s) => (
          <li key={s.place} className="flex min-w-0 flex-col items-center" aria-label={`${s.medal.name}: ${s.id ? name(s.id) : 'to be decided'}`}>
            <div className="mb-2 flex min-w-0 max-w-full flex-col items-center text-center">
              {s.place === 1 && s.id && <Trophy size={26} className="mb-1 text-amber-500" aria-hidden />}
              {s.id ? <Crest name={name(s.id)} size={s.place === 1 ? 84 : 64} className="shadow-lift ring-4 ring-white/15" /> : <TbdCrest size={s.place === 1 ? 84 : 64} />}
              <div className={cx('mt-2 max-w-full truncate font-display font-extrabold', s.place === 1 ? 'text-lg sm:text-xl' : 'text-sm sm:text-base')}>{s.id ? name(s.id) : 'TBD'}</div>
              {dept(s.id) && <div className="max-w-full truncate text-xs text-white/60">{dept(s.id)}</div>}
            </div>
            <div className={cx('rise relative flex w-full flex-col items-center justify-start overflow-hidden rounded-t-2xl pt-3 shadow-[inset_0_2px_0_rgba(255,255,255,.5)]', s.h)} style={{ background: s.medal.bg, color: s.medal.ink, animationDelay: `${(3 - s.place) * 0.12}s` }}>
              <span className="font-display text-3xl font-extrabold sm:text-5xl">{s.place}</span>
              <span className="text-[11px] font-bold uppercase tracking-wider">{s.medal.name}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Confetti({ colors }: { colors: string[] }) {
  const pieces = useMemo(
    () => Array.from({ length: 70 }, (_, i) => ({
      left: Math.random() * 100,
      color: colors[i % colors.length],
      dx: `${(Math.random() - 0.5) * 160}px`,
      rot: `${Math.random() * 720 - 360}deg`,
      dur: `${2.2 + Math.random() * 1.8}s`,
      delay: `${Math.random() * 0.8}s`,
      w: 6 + Math.random() * 6,
    })),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {pieces.map((c, i) => (
        <span key={i} className="confetti-piece" style={{ left: `${c.left}%`, background: c.color, width: c.w, ['--dx' as string]: c.dx, ['--rot' as string]: c.rot, ['--dur' as string]: c.dur, ['--delay' as string]: c.delay, boxShadow: '0 0 0 1px rgba(0,0,0,.05)' }} />
      ))}
    </div>
  );
}
