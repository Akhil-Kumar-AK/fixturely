import { Suspense, lazy, useEffect, useMemo, useRef, useState, type MutableRefObject, type PointerEvent } from 'react';
import { Medal, MousePointerClick, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { useStore, entryName } from '../../lib/store';
import { gameById } from '../../lib/games';
import type { Tournament } from '../../lib/types';
import { computeTable, podium } from '../../lib/tournament';
import { Chip, Crest, Empty, cx } from '../../components/ui';
import { alpha } from '../../lib/theme';
import { MEDAL } from './TableTab';
import { Venue } from '../../components/Venue';

const Trophy3D = lazy(() => import('../../components/Trophy3D'));

type Place = 1 | 2 | 3;
type Rec = { p: number; w: number; d: number; l: number; pts: number } | undefined;
type Fire = (x?: number, y?: number) => void;

/**
 * "Champions Night": a 3-2-1 countdown, then bronze and silver trading cards flip in, a golden
 * trophy rises over rotating light rays with the champion's card, and fireworks go off.
 * Click or tap anywhere on the stage to launch more fireworks; cards tilt with the pointer.
 */
export function PodiumTab({ t }: { t: Tournament }) {
  const g = gameById(t.gameId);
  const brand = useStore((s) => s.brand);
  const name = (id: string) => entryName(t, id);
  const p = podium(t, name);
  const rows = useMemo(() => computeTable(t.entries.map((e) => e.id), t.fixtures, t.pts, name), [t]); // eslint-disable-line react-hooks/exhaustive-deps
  const reduce = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  // phase: 0,1,2 = countdown 3-2-1 · 3 = bronze · 4 = silver · 5 = champion
  const [phase, setPhase] = useState(reduce ? 5 : 0);
  const [run, setRun] = useState(0);
  const fire = useRef<Fire>(() => {});
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduce) return;
    setPhase(0);
    const at = [700, 1400, 2100, 2600, 3300];
    const ids = at.map((ms, i) => window.setTimeout(() => setPhase(i + 1), ms));
    return () => ids.forEach(clearTimeout);
  }, [run, reduce]);

  // champion fireworks salvo
  useEffect(() => {
    if (phase !== 5 || reduce || !p.gold) return;
    const ids = [0, 350, 700, 1100, 1500, 2100].map((ms) => window.setTimeout(() => fire.current(), ms));
    return () => ids.forEach(clearTimeout);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  if (p.source === 'none') {
    return <Empty icon={<Medal size={26} />} title="No podium yet" body="Record some results and the podium fills in from the table or the final." />;
  }

  const rec = (id?: string): Rec => rows.find((r) => r.id === id);
  const dept = (id?: string) => t.entries.find((e) => e.id === id)?.dept;
  const colors = [brand.primary, brand.secondary, g.accent, '#f7d774', '#ffffff', '#f472b6'];

  const launch = (e: PointerEvent<HTMLDivElement>) => {
    const r = stageRef.current!.getBoundingClientRect();
    fire.current(e.clientX - r.left, e.clientY - r.top);
  };

  return (
    <section className="relative isolate overflow-hidden rounded-[28px] bg-[#05060b] text-white shadow-lift" aria-label="Podium">
      <Venue game={g} />

      {/* header */}
      <div className="relative z-20 flex flex-wrap items-start justify-between gap-3 px-5 pt-5 sm:px-8 sm:pt-6">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em] ring-1 ring-white/15"><Sparkles size={12} className="text-amber-300" aria-hidden />Champions night</div>
          <h2 className="mt-2 text-xl font-extrabold sm:text-2xl">{g.name} podium</h2>
          <p className="text-sm text-white/60">{p.source === 'final' ? 'Decided by the final' : 'From the top of the table'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setRun((r) => r + 1)} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-sm font-semibold ring-1 ring-white/15 transition hover:bg-white/20"><RotateCcw size={15} aria-hidden />Replay</button>
          {!reduce && <button type="button" onClick={() => { for (let i = 0; i < 4; i++) window.setTimeout(() => fire.current(), i * 220); }} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-300 to-pink-400 px-3.5 text-sm font-bold text-ink shadow-lift transition hover:-translate-y-0.5"><Sparkles size={15} aria-hidden />Fireworks</button>}
          <Chip className={p.final ? '!bg-white !text-ink' : ''} tone={p.final ? 'done' : 'live'} icon={p.final ? <Trophy size={12} aria-hidden /> : undefined}>{p.final ? 'Final' : 'In progress'}</Chip>
        </div>
      </div>

      {/* stage (click to launch fireworks) */}
      <div ref={stageRef} className="relative cursor-crosshair px-4 pb-8 pt-2 sm:px-8" onPointerDown={launch}>
        {!reduce && <Fireworks fireRef={fire} colors={colors} />}

        {/* countdown */}
        {phase < 3 && (
          <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center" aria-live="polite">
            <span key={phase} className="font-display text-[140px] font-extrabold leading-none text-white sm:text-[200px]" style={{ animation: 'count-pop .7s cubic-bezier(.2,.8,.2,1) forwards', textShadow: `0 0 60px ${g.accent}` }}>{3 - phase}</span>
          </div>
        )}
        {/* camera flash on the reveal */}
        {phase === 5 && !reduce && <div key={`flash${run}`} className="pointer-events-none absolute inset-0 z-30 bg-white" style={{ animation: 'flash .9s ease-out forwards' }} aria-hidden />}

        <div className={cx('relative z-10 transition-opacity duration-500', phase < 3 ? 'opacity-0' : 'opacity-100')}>
          {/* poster title */}
          <div className="text-center">
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.4em] text-white/60 sm:text-[11px]">{brand.event}</div>
            <div className="mt-1 font-display text-[30px] font-extrabold uppercase leading-[0.95] tracking-[0.02em] sm:text-[46px]" style={{ textShadow: `0 0 30px ${alpha(g.accent, 0.9)}, 0 2px 0 rgba(0,0,0,.5)` }}>{g.name}<br className="sm:hidden" /> <span className="text-outline">Champions</span></div>
          </div>

          {/* trophy flanked by silver + bronze */}
          <div className="relative mx-auto mt-2 grid max-w-5xl items-end sm:grid-cols-[1fr_minmax(300px,420px)_1fr]">
            <div className="hidden flex-col items-center pb-10 sm:flex"><MiniTrophy gameId={g.id} accent={g.accent} medal="silver" show={phase >= 4} /><TradingCard place={2} shown={phase >= 4} id={p.silver} name={p.silver ? name(p.silver) : 'TBD'} dept={dept(p.silver)} rec={rec(p.silver)} accent={g.accent} tilt={-6} /></div>
            <div className="relative h-[330px] sm:h-[420px]">
              <Suspense fallback={<div className="absolute inset-x-[30%] bottom-[20%] top-[25%] animate-pulse rounded-full bg-white/5" />}>
                <Trophy3D gameId={g.id} accent={g.accent} medal="gold" show={phase >= 5} className="absolute inset-0" />
              </Suspense>
            </div>
            <div className="hidden flex-col items-center pb-10 sm:flex"><MiniTrophy gameId={g.id} accent={g.accent} medal="bronze" show={phase >= 3} /><TradingCard place={3} shown={phase >= 3} id={p.bronze} name={p.bronze ? name(p.bronze) : 'TBD'} dept={dept(p.bronze)} rec={rec(p.bronze)} accent={g.accent} tilt={6} /></div>
          </div>

          {/* champion banner */}
          <div className={cx('relative -mt-2 text-center transition-all duration-700', phase >= 5 ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0')} aria-live="polite">
            <div className="pointer-events-none absolute inset-x-[8%] -inset-y-4 -z-10 rounded-[50%] bg-[radial-gradient(closest-side,rgba(5,6,11,.75),transparent)]" aria-hidden />
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.45em] text-amber-300">{p.final ? 'Champion' : 'Leading the table'}</div>
            <div className="mx-auto mt-1 max-w-full break-words px-2 font-display text-[30px] font-extrabold uppercase leading-[0.95] sm:truncate sm:text-[52px] sm:leading-none" style={{ background: 'linear-gradient(180deg,#fff7d6,#f7d774 45%,#c8901c)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', filter: 'drop-shadow(0 4px 18px rgba(247,215,116,.35))' }}>{p.gold ? name(p.gold) : 'TBD'}</div>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2 font-mono text-xs font-bold uppercase tracking-wider">
              {dept(p.gold) && <span className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/15">{dept(p.gold)}</span>}
              {rec(p.gold) && <span className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/15"><span className="text-emerald-300">{rec(p.gold)!.w}W</span> · <span className="text-rose-300">{rec(p.gold)!.l}L</span> · <span className="text-amber-300">{rec(p.gold)!.pts} pts</span></span>}
            </div>
          </div>

          {/* silver + bronze on phones */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:hidden">
            <div className="flex flex-col items-center"><MiniTrophy gameId={g.id} accent={g.accent} medal="silver" show={phase >= 4} /><TradingCard place={2} shown={phase >= 4} id={p.silver} name={p.silver ? name(p.silver) : 'TBD'} dept={dept(p.silver)} rec={rec(p.silver)} accent={g.accent} tilt={-4} /></div>
            <div className="flex flex-col items-center"><MiniTrophy gameId={g.id} accent={g.accent} medal="bronze" show={phase >= 3} /><TradingCard place={3} shown={phase >= 3} id={p.bronze} name={p.bronze ? name(p.bronze) : 'TBD'} dept={dept(p.bronze)} rec={rec(p.bronze)} accent={g.accent} tilt={4} /></div>
          </div>
        </div>

        {!reduce && <p className="pointer-events-none relative z-10 mt-6 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-white/45"><MousePointerClick size={13} aria-hidden />Click anywhere for fireworks · drag the trophy to spin it · hover a card to tilt it</p>}
      </div>
    </section>
  );
}

/** Smaller silver / bronze version of the game's trophy, shown above the runner-up cards. */
function MiniTrophy({ gameId, accent, medal, show }: { gameId: string; accent: string; medal: 'silver' | 'bronze'; show: boolean }) {
  return (
    <div className="relative -mb-3 h-[130px] w-[150px] sm:h-[170px] sm:w-[190px]">
      <Suspense fallback={null}>
        <Trophy3D gameId={gameId} accent={accent} medal={medal} show={show} className="absolute inset-0" />
      </Suspense>
    </div>
  );
}

/* ------------------------------------------------------------------ trading card */

function TradingCard({ place, big, shown, id, name, dept, rec, accent, tilt = 0 }: { place: Place; big?: boolean; shown: boolean; id?: string; name: string; dept?: string; rec: Rec; accent: string; tilt?: number }) {
  const m = MEDAL[place - 1];
  const [hover, setHover] = useState({ x: 0, y: 0, gx: 50, gy: 50, on: false });
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    setHover({ x: (0.5 - py) * 18, y: (px - 0.5) * 22, gx: px * 100, gy: py * 100, on: true });
  };
  const W = big ? 'w-[210px] sm:w-[230px]' : 'w-full max-w-[170px] sm:w-[190px] sm:max-w-none';
  const label = place === 1 ? 'Champion' : place === 2 ? 'Silver' : 'Bronze';

  return (
    <div className={cx('relative [perspective:1000px]', W, big ? 'mt-3' : '')} onPointerMove={move} onPointerLeave={() => setHover({ x: 0, y: 0, gx: 50, gy: 50, on: false })} onPointerDown={(e) => e.stopPropagation()}>
      <div
        className="relative transition-transform duration-[900ms] ease-[cubic-bezier(.2,.9,.25,1.1)]"
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateZ(${shown && !hover.on ? tilt : 0}deg) rotateY(${shown ? hover.y : 180}deg) rotateX(${shown ? hover.x : 0}deg) ${shown ? '' : 'translateY(30px)'}`,
          transitionDuration: hover.on ? '120ms' : undefined,
        }}
      >
        {/* front */}
        <div className="rounded-[20px] p-[3px] shadow-[0_20px_40px_-12px_rgba(0,0,0,.8)] [backface-visibility:hidden]" style={{ background: m.bg }}>
          <div className="relative overflow-hidden rounded-[17px] bg-gradient-to-b from-[#1b1e27] to-[#0e1015] p-3.5">
            <div className="pointer-events-none absolute inset-0 opacity-40" style={{ background: `radial-gradient(90% 60% at 50% 0%, ${alpha(accent, 0.6)}, transparent 70%)` }} />
            {/* foil that follows the pointer */}
            <div className="pointer-events-none absolute inset-0 mix-blend-color-dodge transition-opacity" style={{ opacity: hover.on ? 0.75 : 0.25, background: `radial-gradient(circle at ${hover.gx}% ${hover.gy}%, rgba(255,255,255,.55), transparent 40%), linear-gradient(${110 + hover.y * 2}deg, transparent 25%, rgba(255,120,220,.35) 40%, rgba(120,220,255,.35) 52%, rgba(255,240,150,.3) 62%, transparent 75%)` }} />
            <div className="relative flex items-center justify-between">
              <span className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider" style={{ background: m.bg, color: m.ink }}>#{place} {label}</span>
              <Medal size={16} style={{ color: place === 1 ? '#f7d774' : place === 2 ? '#d8dde5' : '#e0a877' }} aria-hidden />
            </div>
            <div className="relative mt-3 flex justify-center">
              {id ? <Crest name={name} size={big ? 84 : 62} className="shadow-lift ring-4 ring-white/10" /> : <span className="grid place-items-center rounded-2xl bg-white/10 font-display text-xl font-extrabold text-white/50" style={{ width: big ? 84 : 62, height: big ? 84 : 62 }}>?</span>}
            </div>
            <div className="relative mt-3 text-center">
              <div className={cx('truncate font-display font-extrabold', big ? 'text-xl' : 'text-base')}>{name}</div>
              <div className="truncate text-xs text-white/55">{dept || '—'}</div>
            </div>
            <div className="relative mt-3 grid grid-cols-3 gap-1.5 text-center">
              {([['W', rec?.w ?? 0, 'text-emerald-300'], ['L', rec?.l ?? 0, 'text-rose-300'], ['Pts', rec?.pts ?? 0, 'text-amber-300']] as const).map(([k, v, c]) => (
                <div key={k} className="rounded-lg bg-white/[.06] py-1.5 ring-1 ring-white/10">
                  <div className={cx('font-mono text-base font-bold leading-none', c)}>{v}</div>
                  <div className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-white/45">{k}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        {/* back */}
        <div className="absolute inset-0 grid place-items-center rounded-[20px] [backface-visibility:hidden] [transform:rotateY(180deg)]" style={{ background: m.bg }}>
          <div className="grid h-[86%] w-[84%] place-items-center rounded-[14px] border-2 border-dashed border-black/20" style={{ color: m.ink }}>
            <div className="text-center"><Trophy size={36} className="mx-auto" aria-hidden /><div className="mt-2 font-display text-4xl font-extrabold">{place}</div></div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ sky + fireworks */

type Rocket = { x: number; y: number; tx: number; ty: number; vy: number; c: string };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; s: number };

function Fireworks({ fireRef, colors }: { fireRef: MutableRefObject<Fire>; colors: string[] }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = cv.current!;
    const ctx = canvas.getContext('2d')!;
    let W = 0, H = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = () => {
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const pick = () => colors[Math.floor(Math.random() * colors.length)];

    fireRef.current = (x, y) => {
      const tx = x ?? W * (0.15 + Math.random() * 0.7);
      const ty = y ?? H * (0.12 + Math.random() * 0.3);
      rockets.push({ x: tx + (Math.random() - 0.5) * 60, y: H, tx, ty, vy: -(9 + Math.random() * 3), c: pick() });
    };

    const burst = (x: number, y: number, c: string) => {
      const n = 70 + Math.floor(Math.random() * 30);
      const c2 = pick();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.1;
        const sp = 1.5 + Math.random() * 4.2;
        const max = 55 + Math.random() * 40;
        sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: max, max, c: i % 3 ? c : c2, s: Math.random() * 1.6 + 1.2 });
      }
    };

    let raf = 0;
    const loop = () => {
      // fade the previous frame for trails while keeping the canvas transparent
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += (r.tx - r.x) * 0.06;
        r.y += r.vy;
        r.vy *= 0.985;
        ctx.fillStyle = '#fff5d6';
        ctx.beginPath(); ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2); ctx.fill();
        if (r.y <= r.ty || r.vy > -1.5) { burst(r.x, r.y, r.c); rockets.splice(i, 1); }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.vx *= 0.975; s.vy = s.vy * 0.975 + 0.06;
        s.x += s.vx; s.y += s.vy;
        s.life--;
        const a = Math.max(0, s.life / s.max);
        ctx.globalAlpha = a;
        ctx.fillStyle = s.c;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.s * (0.5 + a * 0.5), 0, Math.PI * 2); ctx.fill();
        if (s.life <= 0) sparks.splice(i, 1);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); fireRef.current = () => {}; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={cv} className="pointer-events-none absolute inset-0 z-20 h-full w-full" aria-hidden />;
}
