import { useEffect, useMemo, useRef, useState, type MutableRefObject, type PointerEvent } from 'react';
import { Medal, MousePointerClick, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { useStore, entryName } from '../../lib/store';
import { gameById } from '../../lib/games';
import type { Tournament } from '../../lib/types';
import { computeTable, podium } from '../../lib/tournament';
import { Chip, Crest, Empty, cx } from '../../components/ui';
import { alpha, initials } from '../../lib/theme';
import { MEDAL } from './TableTab';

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
      {/* night sky */}
      <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(80% 60% at 50% 110%, ${alpha(g.accent, 0.55)}, transparent 70%), radial-gradient(60% 50% at 50% 0%, #1a1f3a, transparent 75%)` }} aria-hidden />
      <Stars />
      {/* searchlights */}
      <div className="pointer-events-none absolute bottom-0 left-[12%] h-[140%] w-[40%] origin-bottom" style={{ background: 'linear-gradient(to top, rgba(255,255,255,.16), transparent 75%)', clipPath: 'polygon(46% 100%, 54% 100%, 100% 0, 0 0)', animation: 'search-l 6s ease-in-out infinite alternate' }} aria-hidden />
      <div className="pointer-events-none absolute bottom-0 right-[12%] h-[140%] w-[40%] origin-bottom" style={{ background: 'linear-gradient(to top, rgba(255,255,255,.16), transparent 75%)', clipPath: 'polygon(46% 100%, 54% 100%, 100% 0, 0 0)', animation: 'search-r 7s ease-in-out infinite alternate' }} aria-hidden />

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
      <div ref={stageRef} className="relative min-h-[620px] cursor-crosshair px-4 pb-8 pt-4 sm:min-h-[520px] sm:px-8" onPointerDown={launch}>
        {!reduce && <Fireworks fireRef={fire} colors={colors} />}

        {/* countdown */}
        {phase < 3 && (
          <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center" aria-live="polite">
            <span key={phase} className="font-display text-[140px] font-extrabold leading-none text-white sm:text-[200px]" style={{ animation: 'count-pop .7s cubic-bezier(.2,.8,.2,1) forwards', textShadow: `0 0 60px ${g.accent}` }}>{3 - phase}</span>
          </div>
        )}
        {/* camera flash on the reveal */}
        {phase === 5 && !reduce && <div key={`flash${run}`} className="pointer-events-none absolute inset-0 z-30 bg-white" style={{ animation: 'flash .9s ease-out forwards' }} aria-hidden />}

        <div className={cx('relative z-10 grid items-end gap-4 transition-opacity duration-500 sm:grid-cols-[1fr_1.25fr_1fr] sm:gap-6', phase < 3 ? 'opacity-0' : 'opacity-100')}>
          {/* champion column (first on mobile) */}
          <div className="order-1 flex flex-col items-center sm:order-2">
            <TrophyCup show={phase >= 5} label={p.gold ? initials(name(p.gold)) : '?'} accent={g.accent} />
            <div className={cx('mt-2 font-mono text-[10px] font-bold uppercase tracking-[0.35em] text-amber-300 transition-all duration-700', phase >= 5 ? 'opacity-100' : 'opacity-0')} aria-live="polite">{p.final ? 'Champion' : 'Leading the table'}</div>
            <TradingCard place={1} big shown={phase >= 5} id={p.gold} name={p.gold ? name(p.gold) : 'TBD'} dept={dept(p.gold)} rec={rec(p.gold)} accent={g.accent} />
          </div>
          {/* silver + bronze (side by side on mobile) */}
          <div className="order-2 grid grid-cols-2 gap-3 sm:contents">
            <div className="flex justify-center sm:order-1 sm:pb-6"><TradingCard place={2} shown={phase >= 4} id={p.silver} name={p.silver ? name(p.silver) : 'TBD'} dept={dept(p.silver)} rec={rec(p.silver)} accent={g.accent} tilt={-5} /></div>
            <div className="flex justify-center sm:order-3 sm:pb-2"><TradingCard place={3} shown={phase >= 3} id={p.bronze} name={p.bronze ? name(p.bronze) : 'TBD'} dept={dept(p.bronze)} rec={rec(p.bronze)} accent={g.accent} tilt={5} /></div>
          </div>
        </div>

        {!reduce && <p className="pointer-events-none relative z-10 mt-6 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-white/45"><MousePointerClick size={13} aria-hidden />Click anywhere to launch fireworks · hover a card to tilt it</p>}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ trophy */

function TrophyCup({ show, label, accent }: { show: boolean; label: string; accent: string }) {
  const gold = 'linear-gradient(90deg,#8a5a06 0%,#d9a521 18%,#ffe9a3 38%,#f7d774 52%,#d9a521 72%,#8a5a06 100%)';
  return (
    <div className="relative grid h-[210px] w-[220px] place-items-center sm:h-[230px]" aria-hidden>
      {/* rotating light rays */}
      <div className={cx('absolute left-1/2 top-[42%] h-[380px] w-[380px] rounded-full transition-opacity duration-700', show ? 'opacity-100' : 'opacity-0')} style={{ translate: '-50% -50%', background: 'repeating-conic-gradient(from 0deg, rgba(255,225,140,.22) 0deg 7deg, transparent 7deg 18deg)', maskImage: 'radial-gradient(circle, #000 18%, transparent 68%)', WebkitMaskImage: 'radial-gradient(circle, #000 18%, transparent 68%)', animation: 'stage-spin 24s linear infinite' }} />
      <div className={cx('absolute left-1/2 top-[40%] h-40 w-40 rounded-full blur-2xl transition-opacity duration-700', show ? 'opacity-100' : 'opacity-0')} style={{ translate: '-50% -50%', background: `radial-gradient(circle, rgba(255,215,110,.7), ${alpha(accent, 0.35)} 60%, transparent 70%)` }} />
      <div className={cx('relative flex flex-col items-center transition-all duration-[1100ms] ease-[cubic-bezier(.2,.9,.25,1.2)]', show ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-16 scale-50 opacity-0')}>
        <div className="flex flex-col items-center" style={{ animation: show ? 'trophy-float 3.2s ease-in-out infinite' : undefined }}>
          {/* cup */}
          <div className="relative">
            <span className="absolute -left-[26px] top-[12px] h-[56px] w-[44px] rounded-full border-[8px] border-[#c9921a] [clip-path:inset(0_50%_0_0)]" />
            <span className="absolute -right-[26px] top-[12px] h-[56px] w-[44px] rounded-full border-[8px] border-[#c9921a] [clip-path:inset(0_0_0_50%)]" />
            <div className="relative h-[96px] w-[118px] overflow-hidden rounded-b-[62px] rounded-t-[6px]" style={{ background: gold }}>
              <span className="absolute inset-y-0 w-[30%] bg-gradient-to-r from-transparent via-white/70 to-transparent" style={{ animation: 'cup-shine 3s ease-in-out infinite' }} />
              <span className="absolute left-1/2 top-6 -translate-x-1/2 text-[#7a4f05]"><Trophy size={30} strokeWidth={2.4} /></span>
            </div>
            <span className="absolute -top-[7px] left-1/2 h-[16px] w-[126px] -translate-x-1/2 rounded-[50%]" style={{ background: 'radial-gradient(ellipse at center, #6b4505 45%, #ffe9a3 52%, #d9a521 75%)' }} />
          </div>
          {/* stem + base */}
          <div className="h-[30px] w-[20px]" style={{ background: gold }} />
          <div className="h-[10px] w-[50px] rounded-full" style={{ background: gold }} />
          <div className="mt-0.5 grid h-[34px] w-[112px] place-items-center rounded-md bg-gradient-to-b from-[#4a2c14] to-[#24140a] shadow-[0_12px_24px_-8px_rgba(0,0,0,.8)]">
            <span className="rounded-sm bg-gradient-to-r from-[#d9a521] via-[#ffe9a3] to-[#d9a521] px-2 font-display text-[11px] font-extrabold tracking-widest text-[#4a3000]">{label}</span>
          </div>
        </div>
      </div>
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

function Stars() {
  const stars = useMemo(() => Array.from({ length: 60 }, () => ({ x: Math.random() * 100, y: Math.random() * 70, s: Math.random() * 1.6 + 0.6, d: Math.random() * 3 })), []);
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {stars.map((s, i) => <span key={i} className="absolute rounded-full bg-white" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animation: `o3d-glow ${2 + s.d}s ease-in-out ${s.d}s infinite`, opacity: 0.7 }} />)}
    </div>
  );
}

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
