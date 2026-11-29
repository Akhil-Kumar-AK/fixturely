import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Medal, Move3d, PartyPopper, RotateCcw, Trophy } from 'lucide-react';
import { useStore, entryName } from '../../lib/store';
import { gameById } from '../../lib/games';
import type { Tournament } from '../../lib/types';
import { computeTable, podium } from '../../lib/tournament';
import { Chip, Crest, Empty, TbdCrest, cx } from '../../components/ui';
import { Pattern } from '../../components/game-ui';
import { alpha } from '../../lib/theme';
import { MEDAL } from './TableTab';

type Place = 1 | 2 | 3;

/**
 * Medal ceremony: bronze, silver then gold rise as 3D blocks, the champion is announced with
 * confetti, medals swing on their ribbons, the stage can be dragged to rotate, and hovering
 * (or tapping) a step moves the spotlight there and shows that entry's record.
 */
export function PodiumTab({ t }: { t: Tournament }) {
  const g = gameById(t.gameId);
  const brand = useStore((s) => s.brand);
  const name = (id: string) => entryName(t, id);
  const p = podium(t, name);
  const rows = useMemo(() => computeTable(t.entries.map((e) => e.id), t.fixtures, t.pts, name), [t]); // eslint-disable-line react-hooks/exhaustive-deps
  const reduce = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const [small] = useState(() => window.innerWidth < 640);

  const [run, setRun] = useState(0);
  const [stage, setStage] = useState(0); // how many places revealed: 0..3
  const [burst, setBurst] = useState(0);
  const [focus, setFocus] = useState<Place | null>(null);
  const [rot, setRot] = useState(-10);
  const drag = useRef<{ x: number; r: number; moved: boolean } | null>(null);

  useEffect(() => {
    if (reduce) { setStage(3); return; }
    setStage(0);
    const ids = [450, 1250, 2700].map((ms, i) => window.setTimeout(() => setStage(i + 1), ms));
    return () => ids.forEach(clearTimeout);
  }, [run, reduce]);

  useEffect(() => { if (stage === 3 && p.gold && p.final) setBurst((b) => b + 1); }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps

  if (p.source === 'none') {
    return <Empty icon={<Medal size={26} />} title="No podium yet" body="Record some results and the podium fills in from the table or the final." />;
  }

  const dept = (id?: string) => t.entries.find((e) => e.id === id)?.dept;
  const recordOf = (id?: string) => rows.find((r) => r.id === id);
  const D = small ? 46 : 74; // block depth
  const steps: { place: Place; id?: string; h: number; at: number }[] = [
    { place: 2, id: p.silver, h: small ? 92 : 132, at: 2 },
    { place: 1, id: p.gold, h: small ? 132 : 188, at: 3 },
    { place: 3, id: p.bronze, h: small ? 66 : 96, at: 1 },
  ];
  const lit = focus ?? (stage === 3 ? 1 : null);

  const down = (e: PointerEvent<HTMLDivElement>) => { drag.current = { x: e.clientX, r: rot, moved: false }; };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 4) d.moved = true;
    setRot(Math.max(-32, Math.min(32, d.r + dx * 0.25)));
  };
  const up = () => { window.setTimeout(() => { drag.current = null; }, 0); };

  return (
    <section className="relative isolate overflow-hidden rounded-[28px] bg-[#0b0d12] px-4 pb-6 pt-6 text-white shadow-lift sm:px-8" aria-label="Podium">
      {/* backdrop + spotlights that follow the focused step */}
      <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(70% 45% at 50% 100%, ${alpha(g.accent, 0.45)}, transparent 70%)` }} aria-hidden />
      <Pattern kind="grid" opacity={0.05} color="#fff" />
      {([2, 1, 3] as Place[]).map((pl, i) => (
        <div
          key={pl}
          className="pointer-events-none absolute -top-10 h-[115%] w-[34%] transition-opacity duration-500"
          style={{ left: `${[16, 50, 84][i]}%`, transform: 'translateX(-50%)', opacity: lit === pl ? 1 : stage >= steps[i].at ? 0.25 : 0, background: 'conic-gradient(from 160deg at 50% 0%, transparent 0deg, rgba(255,255,255,.22) 14deg, rgba(255,255,255,.05) 26deg, transparent 40deg)', clipPath: 'polygon(42% 0, 58% 0, 100% 100%, 0 100%)' }}
          aria-hidden
        />
      ))}
      {p.final && p.gold && <Confetti key={burst} colors={[brand.primary, brand.secondary, g.accent, '#f7d774', '#ffffff']} />}

      {/* header */}
      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">{g.name} podium</h2>
          <p className="text-sm text-white/60">{p.source === 'final' ? 'Decided by the final' : 'From the top of the table'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setRun((r) => r + 1)} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-sm font-semibold ring-1 ring-white/15 transition hover:bg-white/20"><RotateCcw size={15} aria-hidden />Replay</button>
          {p.gold && <button type="button" onClick={() => setBurst((b) => b + 1)} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-amber-400 px-3.5 text-sm font-bold text-ink transition hover:-translate-y-0.5"><PartyPopper size={15} aria-hidden />Celebrate</button>}
          <Chip className={p.final ? '!bg-white !text-ink' : ''} tone={p.final ? 'done' : 'live'} icon={p.final ? <Trophy size={12} aria-hidden /> : undefined}>{p.final ? 'Final' : 'In progress'}</Chip>
        </div>
      </div>

      {/* announcer */}
      <div className="relative mt-4 h-12 text-center" aria-live="polite">
        {stage < 3 ? (
          <p key="wait" className="animate-pulse font-mono text-xs font-bold uppercase tracking-[0.3em] text-white/60">{stage === 0 ? 'The ceremony begins…' : stage === 1 ? 'In third place…' : `And the ${p.final ? 'champion' : 'leader'} is…`}</p>
        ) : p.gold ? (
          <p key="win" className="pop-in">
            <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.3em] text-amber-300">{p.final ? 'Champion' : 'Leading the table'}</span>
            <span className="font-display text-2xl font-extrabold sm:text-3xl" style={{ textShadow: '0 0 24px rgba(247,215,116,.55)' }}>{name(p.gold)}</span>
          </p>
        ) : null}
      </div>

      {/* 3D stage */}
      <div
        className="relative mx-auto mt-2 max-w-3xl cursor-grab touch-pan-y select-none active:cursor-grabbing [perspective:1100px]"
        style={{ height: (small ? 132 : 188) + (small ? 150 : 190) }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerLeave={() => { drag.current = null; setFocus(null); }}
      >
        <div className="absolute inset-x-[8%] bottom-[-30px] h-16 rounded-[50%] blur-xl" style={{ background: alpha(g.accent, 0.5) }} aria-hidden />
        <ol
          className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-3 sm:gap-6"
          style={{ transformStyle: 'preserve-3d', transform: `rotateX(-8deg) rotateY(${rot}deg)`, transition: drag.current ? 'none' : 'transform .6s cubic-bezier(.2,.8,.2,1)' }}
        >
          {steps.map((s) => {
            const up = stage >= s.at;
            const m = MEDAL[s.place - 1];
            const rec = recordOf(s.id);
            const on = focus === s.place;
            return (
              <li
                key={s.place}
                className="relative w-[30%] max-w-[190px]"
                style={{ transformStyle: 'preserve-3d' }}
                aria-label={`${m.name}: ${s.id ? name(s.id) : 'to be decided'}`}
                onPointerEnter={() => setFocus(s.place)}
                onClick={() => { if (!drag.current?.moved) setFocus(on ? null : s.place); }}
              >
                {/* winner standing on the block */}
                <div className={cx('absolute bottom-full left-1/2 flex w-[118%] flex-col items-center pb-6 text-center sm:pb-8 transition-[opacity,margin] duration-700', up ? 'mb-0 opacity-100' : 'mb-10 opacity-0')} style={{ transitionDelay: up ? '.35s' : '0s', transform: `translateX(-50%) translateZ(${D}px)` }}>
                  {rec && (
                    <div className={cx('mb-2 inline-flex gap-1 whitespace-nowrap rounded-full bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-ink shadow-lift transition-all duration-300 sm:text-[11px]', on ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-2 scale-90 opacity-0')} aria-hidden={!on}>
                      <span>P{rec.p}</span><span className="text-emerald-700">W{rec.w}</span><span className="text-rose-700">L{rec.l}</span><span className="text-amber-700">{rec.pts}pts</span>
                    </div>
                  )}
                  <div className="relative">
                    {s.id ? <Crest name={name(s.id)} size={s.place === 1 ? (small ? 52 : 72) : small ? 42 : 58} className={cx('shadow-lift ring-4 transition', on ? 'ring-white/70' : 'ring-white/15')} /> : <TbdCrest size={small ? 42 : 58} />}
                    {s.id && <MedalOnRibbon place={s.place} fast={on} />}
                  </div>
                  <div className={cx('mt-10 max-w-full truncate font-display font-extrabold', s.place === 1 ? 'text-base sm:text-xl' : 'text-sm sm:text-base')}>{s.id ? name(s.id) : 'TBD'}</div>
                  {dept(s.id) && <div className="max-w-full truncate text-[11px] text-white/60 sm:text-xs">{dept(s.id)}</div>}
                </div>

                {/* 3D block */}
                <div className="relative w-full transition-[height] duration-[900ms] ease-[cubic-bezier(.2,.9,.25,1.15)]" style={{ height: up ? s.h : 4, transformStyle: 'preserve-3d' }} aria-hidden>
                  <div className="absolute inset-0 flex flex-col items-center justify-start overflow-hidden rounded-t-md pt-2 shadow-[inset_0_2px_0_rgba(255,255,255,.5)]" style={{ background: m.bg, color: m.ink, transform: `translateZ(${D / 2}px)` }}>
                    <span className="font-display text-3xl font-extrabold leading-none sm:text-5xl">{s.place}</span>
                    <span className="mt-1 text-[10px] font-bold uppercase tracking-wider sm:text-[11px]">{m.name}</span>
                    <span className="pointer-events-none absolute inset-0 transition-opacity duration-300" style={{ opacity: on ? 1 : 0, background: 'linear-gradient(115deg, transparent 30%, rgba(255,255,255,.55) 48%, transparent 66%)' }} />
                  </div>
                  <div className="absolute inset-x-0 rounded-sm" style={{ top: -D / 2, height: D, background: m.bg, filter: 'brightness(1.12)', transform: 'rotateX(90deg)' }} />
                  <div className="absolute inset-y-0" style={{ left: -D / 2, width: D, background: m.bg, filter: 'brightness(.62)', transform: 'rotateY(-90deg)' }} />
                  <div className="absolute inset-y-0" style={{ right: -D / 2, width: D, background: m.bg, filter: 'brightness(.62)', transform: 'rotateY(90deg)' }} />
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      <p className="relative mt-5 flex items-center justify-center gap-1.5 text-center text-[11px] font-semibold text-white/45"><Move3d size={13} aria-hidden />Drag to turn the podium · hover or tap a step for its record</p>
    </section>
  );
}

/** A medal hanging from a V-shaped ribbon, swinging gently (faster when focused). */
function MedalOnRibbon({ place, fast }: { place: Place; fast?: boolean }) {
  const m = MEDAL[place - 1];
  return (
    <div className="pointer-events-none absolute left-1/2 top-[88%] -translate-x-1/2" aria-hidden>
      <div className="origin-top" style={{ animation: `medal-swing ${fast ? 0.9 : 2.6}s ease-in-out infinite` }}>
        <div className="mx-auto flex w-7 justify-center">
          <span className="h-5 w-2.5 -skew-x-[18deg] bg-[#1d4ed8]" />
          <span className="h-5 w-2.5 skew-x-[18deg] bg-[#dc2626]" />
        </div>
        <div className="-mt-0.5 grid h-7 w-7 place-items-center rounded-full font-display text-xs font-extrabold shadow-lift ring-2 ring-white/40" style={{ background: m.bg, color: m.ink }}>{place}</div>
      </div>
    </div>
  );
}

function Confetti({ colors }: { colors: string[] }) {
  const pieces = useMemo(
    () => Array.from({ length: 80 }, (_, i) => ({
      left: Math.random() * 100,
      color: colors[i % colors.length],
      dx: `${(Math.random() - 0.5) * 180}px`,
      rot: `${Math.random() * 720 - 360}deg`,
      dur: `${2.2 + Math.random() * 1.8}s`,
      delay: `${Math.random() * 0.6}s`,
      w: 6 + Math.random() * 6,
    })),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden>
      {pieces.map((c, i) => (
        <span key={i} className="confetti-piece" style={{ left: `${c.left}%`, background: c.color, width: c.w, ['--dx' as string]: c.dx, ['--rot' as string]: c.rot, ['--dur' as string]: c.dur, ['--delay' as string]: c.delay, boxShadow: '0 0 0 1px rgba(0,0,0,.05)' }} />
      ))}
    </div>
  );
}
