import type { CSSProperties, ReactNode } from 'react';
import type { GameDef } from '../lib/games';

/**
 * Small animated 3D object for each game, built from CSS only (gradients, 3D transforms,
 * keyframes in index.css). Rendered in its own stage so it never overlaps text.
 * Animations stop automatically under prefers-reduced-motion.
 */

const shade: CSSProperties = {
  background: 'radial-gradient(circle at 32% 28%, rgba(255,255,255,.75), rgba(255,255,255,0) 32%), radial-gradient(circle at 70% 78%, rgba(0,0,0,.38), rgba(0,0,0,0) 62%)',
  boxShadow: 'inset -6px -8px 14px rgba(0,0,0,.28)',
};

/** Sphere whose surface texture scrolls sideways, which reads as the ball rotating. */
function Sphere({ size = 54, base, surface, speed = 2.4, overlay }: { size?: number; base: string; surface?: string; speed?: number; overlay?: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-full" style={{ width: size, height: size, background: base }}>
      {surface && (
        <div className="absolute inset-y-0 left-0" style={{ width: '200%', backgroundImage: surface, backgroundSize: '50% 100%', backgroundRepeat: 'repeat-x', animation: `o3d-roll ${speed}s linear infinite` }} />
      )}
      {overlay}
      <div className="absolute inset-0 rounded-full" style={shade} />
    </div>
  );
}

function Bouncer({ children, dur = 1.6, shadowW = 44 }: { children: ReactNode; dur?: number; shadowW?: number }) {
  return (
    <div className="relative flex flex-col items-center">
      <div style={{ animation: `o3d-bounce ${dur}s cubic-bezier(.45,0,.55,1) infinite` }}>{children}</div>
      <div className="mt-1.5 h-2 rounded-[50%] bg-black" style={{ width: shadowW, filter: 'blur(3px)', animation: `o3d-shadow ${dur}s cubic-bezier(.45,0,.55,1) infinite` }} />
    </div>
  );
}

function Floater({ children, dur = 3.2, shadowW = 40 }: { children: ReactNode; dur?: number; shadowW?: number }) {
  return (
    <div className="relative flex flex-col items-center">
      <div style={{ animation: `o3d-float ${dur}s ease-in-out infinite` }}>{children}</div>
      <div className="mt-2 h-2 rounded-[50%] bg-black/30" style={{ width: shadowW, filter: 'blur(3px)' }} />
    </div>
  );
}

function Cube({ size = 40, face, dur = 7 }: { size?: number; face: (i: number) => CSSProperties; dur?: number }) {
  const h = size / 2;
  const t = [`rotateY(0deg) translateZ(${h}px)`, `rotateY(90deg) translateZ(${h}px)`, `rotateY(180deg) translateZ(${h}px)`, `rotateY(-90deg) translateZ(${h}px)`, `rotateX(90deg) translateZ(${h}px)`, `rotateX(-90deg) translateZ(${h}px)`];
  return (
    <div className="o3d-stage" style={{ width: size, height: size }}>
      <div className="o3d-preserve relative h-full w-full" style={{ animation: `o3d-cube ${dur}s linear infinite` }}>
        {t.map((tr, i) => <div key={i} className="absolute inset-0 rounded-[4px]" style={{ transform: tr, backfaceVisibility: 'hidden', ...face(i) }} />)}
      </div>
    </div>
  );
}

export function Object3D({ game }: { game: GameDef }) {
  switch (game.id) {
    case 'cricket':
      return (
        <Bouncer dur={1.5}>
          <Sphere base="#b91c1c" speed={1.1} surface="linear-gradient(90deg, transparent 44%, #fde68a 44% 46%, transparent 46% 54%, #fde68a 54% 56%, transparent 56%), repeating-linear-gradient(0deg, transparent 0 3px, rgba(255,255,255,.55) 3px 4px)" />
        </Bouncer>
      );
    case 'football':
      return (
        <Bouncer dur={1.7}>
          <Sphere base="#ffffff" speed={2} surface="radial-gradient(circle at 25% 32%, #141414 0 13%, transparent 14%), radial-gradient(circle at 75% 70%, #141414 0 13%, transparent 14%), radial-gradient(circle at 75% 6%, #141414 0 10%, transparent 11%), radial-gradient(circle at 25% 96%, #141414 0 10%, transparent 11%), radial-gradient(circle at 0% 64%, #141414 0 9%, transparent 10%), radial-gradient(circle at 100% 64%, #141414 0 9%, transparent 10%)" />
        </Bouncer>
      );
    case 'basketball':
      return (
        <Bouncer dur={1.2}>
          <Sphere
            base="#c2410c"
            speed={1.8}
            surface="linear-gradient(90deg, transparent 23%, #1c1917 23% 26%, transparent 26% 73%, #1c1917 73% 76%, transparent 76%)"
            overlay={<div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 bg-[#1c1917]" />}
          />
        </Bouncer>
      );
    case 'volleyball':
      return (
        <Floater dur={2.6}>
          <Sphere base="#ffffff" speed={2.6} surface="linear-gradient(90deg, #ffffff 0 30%, #1d4ed8 30% 36%, #ffffff 36% 64%, #facc15 64% 70%, #ffffff 70%)" overlay={<div className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(ellipse 120% 60% at 50% 120%, transparent 60%, #1d4ed8 61% 64%, transparent 65%)' }} />} />
        </Floater>
      );
    case 'throwball':
      return (
        <div className="relative grid h-[86px] w-[86px] place-items-center">
          <div className="absolute bottom-3 h-px w-16 bg-white/40" />
          <div className="absolute bottom-3 left-1/2 h-8 w-px -translate-x-1/2 bg-white/60" />
          <div style={{ animation: 'o3d-arc 1.8s ease-in-out infinite alternate' }}>
            <Sphere size={34} base="#ffffff" speed={1} surface="repeating-linear-gradient(90deg, #fde047 0 6px, #ffffff 6px 12px)" />
          </div>
        </div>
      );
    case 'tabletennis':
      return (
        <div className="relative flex items-end gap-1">
          <div className="o3d-stage">
            <div className="o3d-preserve relative" style={{ animation: 'o3d-swing 2.4s ease-in-out infinite', transformOrigin: '50% 90%' }}>
              <div className="h-12 w-11 rounded-[50%] border-[3px] border-[#7f1d1d]" style={{ background: 'radial-gradient(circle at 35% 30%, #f87171, #b91c1c 70%)', boxShadow: 'inset -4px -5px 8px rgba(0,0,0,.3)' }} />
              <div className="mx-auto -mt-1 h-6 w-3 rounded-b-md" style={{ background: 'linear-gradient(90deg, #a16207, #fde68a 50%, #a16207)' }} />
            </div>
          </div>
          <Bouncer dur={0.9} shadowW={14}><Sphere size={16} base="#ffffff" /></Bouncer>
        </div>
      );
    case 'badminton':
      return (
        <Floater dur={2.8} shadowW={30}>
          <div className="o3d-stage">
            <div className="o3d-preserve flex flex-col items-center" style={{ animation: 'o3d-shuttle 3s ease-in-out infinite' }}>
              <div className="h-10 w-10" style={{ clipPath: 'polygon(0 0, 100% 0, 70% 100%, 30% 100%)', background: 'repeating-linear-gradient(90deg, #ffffff 0 4px, #e7e5e4 4px 5px)', boxShadow: 'inset 0 -6px 8px rgba(0,0,0,.15)' }}>
                <div className="mt-3 h-px w-full bg-stone-400" /><div className="mt-2 h-px w-full bg-stone-400" />
              </div>
              <div className="-mt-0.5 h-4 w-5 rounded-b-full" style={{ background: 'radial-gradient(circle at 40% 30%, #fff, #d6d3d1 70%)', boxShadow: 'inset -2px -3px 4px rgba(0,0,0,.2)' }} />
            </div>
          </div>
        </Floater>
      );
    case 'carrom': {
      // Tilted board corner: the striker flicks, hits a black coin, and the coin drops into the pocket.
      const coin = (bg: string, ring: string): CSSProperties => ({ background: `radial-gradient(circle at 35% 30%, ${ring}, ${bg} 70%)`, boxShadow: `0 2px 0 rgba(0,0,0,.45), inset 0 0 0 1.5px ${ring}` });
      return (
        <div className="o3d-stage grid h-[96px] w-[96px] place-items-center">
          <div className="o3d-preserve relative h-[78px] w-[78px]" style={{ transform: 'rotateX(52deg) rotateZ(-10deg)' }}>
            {/* board with frame and thickness */}
            <div className="absolute inset-0 rounded-[8px]" style={{ background: 'linear-gradient(135deg, #fde7c2, #f3c98b)', border: '5px solid #7c2d12', boxShadow: '0 8px 0 #431407, 0 14px 16px rgba(0,0,0,.35)' }} />
            {/* baselines and centre circle */}
            <div className="absolute inset-x-[16px] bottom-[14px] h-[5px] border-y border-[#7c2d12]/60" />
            <div className="absolute left-1/2 top-1/2 h-[22px] w-[22px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#7c2d12]/60" />
            {/* pockets */}
            {[['6px', '6px'], ['6px', 'auto'], ['auto', '6px'], ['auto', 'auto']].map(([t, l], i) => (
              <div key={i} className="absolute h-[11px] w-[11px] rounded-full bg-[#1c1917]" style={{ top: t === 'auto' ? undefined : t, bottom: t === 'auto' ? 6 : undefined, left: l === 'auto' ? undefined : l, right: l === 'auto' ? 6 : undefined, animation: i === 0 ? 'cr-pocket 2.8s ease-out infinite' : undefined }} />
            ))}
            {/* queen */}
            <div className="absolute h-[9px] w-[9px] rounded-full" style={{ left: 35, top: 35, ...coin('#b91c1c', '#fca5a5'), animation: 'cr-queen 2.8s ease-out infinite' }} />
            {/* white coin resting */}
            <div className="absolute h-[9px] w-[9px] rounded-full" style={{ left: 50, top: 26, ...coin('#e7e5e4', '#ffffff') }} />
            {/* black coin that gets pocketed */}
            <div className="absolute h-[9px] w-[9px] rounded-full" style={{ left: 38, top: 26, ...coin('#1c1917', '#78716c'), animation: 'cr-coin 2.8s cubic-bezier(.2,.7,.3,1) infinite' }} />
            {/* striker */}
            <div className="absolute h-[14px] w-[14px] rounded-full" style={{ left: 46, top: 50, background: 'repeating-radial-gradient(circle, #fffbeb 0 2px, #f59e0b 2px 3px)', boxShadow: '0 2px 0 #92400e, 0 0 0 1.5px #fffbeb', animation: 'cr-striker 2.8s cubic-bezier(.3,0,.2,1) infinite' }} />
          </div>
        </div>
      );
    }
    case 'chess':
      // Ivory king floating over its shadow; the crown cross spins in 3D.
      return (
        <div className="o3d-stage relative flex h-[104px] w-[90px] flex-col items-center justify-end">
          <div className="absolute bottom-[4px] h-[8px] w-[44px] rounded-[50%] bg-black/40" style={{ filter: 'blur(3px)' }} />
          <div className="relative mb-[14px] flex flex-col items-center" style={{ animation: 'o3d-float 3.2s ease-in-out infinite' }}>
            <div className="o3d-preserve relative h-[14px] w-[12px]" style={{ animation: 'o3d-spinY 3s linear infinite' }}>
              {[0, 90].map((r) => (
                <div key={r} className="absolute inset-0" style={{ transform: `rotateY(${r}deg)` }}>
                  <div className="absolute left-1/2 top-0 h-full w-[4px] -translate-x-1/2 rounded-[1px]" style={{ background: 'linear-gradient(90deg, #d6d3d1, #fff, #a8a29e)' }} />
                  <div className="absolute left-0 top-[4px] h-[4px] w-full rounded-[1px]" style={{ background: 'linear-gradient(180deg, #fff, #a8a29e)' }} />
                </div>
              ))}
            </div>
            <div className="-mt-0.5 h-[14px] w-[16px] rounded-t-[50%] rounded-b-[4px]" style={{ background: 'radial-gradient(circle at 35% 30%, #ffffff, #d6d3d1 60%, #78716c)' }} />
            <div className="h-[5px] w-[24px] rounded-full" style={{ background: 'linear-gradient(90deg, #78716c, #fafaf9 35%, #e7e5e4 60%, #57534e)' }} />
            <div className="h-[26px] w-[26px]" style={{ clipPath: 'polygon(30% 0, 70% 0, 92% 100%, 8% 100%)', background: 'linear-gradient(90deg, #78716c, #fafaf9 32%, #e7e5e4 58%, #57534e)' }} />
            <div className="h-[6px] w-[32px] rounded-full" style={{ background: 'linear-gradient(90deg, #78716c, #fafaf9 35%, #e7e5e4 60%, #57534e)' }} />
            <div className="-mt-px h-[7px] w-[38px] rounded-[50%]" style={{ background: 'linear-gradient(90deg, #57534e, #f5f5f4 35%, #d6d3d1 60%, #44403c)', boxShadow: '0 4px 6px rgba(0,0,0,.45)' }} />
          </div>
        </div>
      );
    case 'esports':
      return (
        <Floater dur={3} shadowW={46}>
          <Cube size={42} dur={6} face={(i) => ({ background: i % 2 ? 'rgba(34,211,238,.25)' : 'rgba(244,114,182,.25)', border: `2px solid ${i % 2 ? '#22d3ee' : '#f472b6'}`, boxShadow: `0 0 14px ${i % 2 ? '#22d3ee' : '#f472b6'}, inset 0 0 10px ${i % 2 ? '#22d3ee' : '#f472b6'}`, backgroundImage: 'linear-gradient(rgba(255,255,255,.35) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.35) 1px, transparent 1px)', backgroundSize: '10px 10px', animation: 'o3d-glow 1.6s ease-in-out infinite' })} />
        </Floater>
      );
    case 'foosball':
      return (
        <div className="o3d-stage relative grid h-[84px] w-[86px] place-items-center">
          <div className="absolute inset-x-0 top-[26px] h-[5px] rounded-full" style={{ background: 'linear-gradient(180deg, #f5f5f4, #a8a29e)' }} />
          <div className="o3d-preserve absolute top-[16px] flex flex-col items-center" style={{ animation: 'o3d-kick 2.4s cubic-bezier(.6,0,.3,1) infinite', transformOrigin: '50% 12px' }}>
            <div className="h-4 w-4 rounded-full" style={{ background: 'radial-gradient(circle at 35% 30%, #fecaca, #dc2626 70%)' }} />
            <div className="-mt-0.5 h-7 w-5 rounded-md" style={{ background: 'repeating-linear-gradient(90deg, #dc2626 0 4px, #fafaf9 4px 8px)' }} />
            <div className="h-5 w-3 rounded-b-md bg-[#1c1917]" />
          </div>
          <div className="absolute bottom-1 right-3"><Sphere size={14} base="#fafaf9" /></div>
        </div>
      );
    case 'tugofwar':
      return (
        <div className="relative grid h-[84px] w-[92px] place-items-center">
          <div className="absolute left-[-8px] right-[-8px] top-1/2 h-[14px] -translate-y-1/2 -rotate-6 rounded-full" style={{ backgroundImage: 'repeating-linear-gradient(60deg, #fde68a 0 7px, #d97706 7px 14px)', backgroundSize: '28px 14px', animation: 'o3d-rope 0.9s linear infinite', boxShadow: 'inset 0 -3px 4px rgba(0,0,0,.25), 0 6px 8px rgba(0,0,0,.2)' }} />
          <div className="absolute top-[18px] flex flex-col items-center" style={{ animation: 'o3d-flag 1.8s ease-in-out infinite' }}>
            <div className="h-0 w-0 border-l-[10px] border-r-[10px] border-t-[14px] border-l-transparent border-r-transparent border-t-white" />
            <div className="h-8 w-[3px] bg-white" />
          </div>
        </div>
      );
    default:
      return <Floater><Sphere base="#ffffff" /></Floater>;
  }
}
