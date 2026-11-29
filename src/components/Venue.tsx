import type { CSSProperties, ReactNode } from 'react';
import type { GameDef } from '../lib/games';
import { alpha } from '../lib/theme';

/**
 * Night-time venue backdrop for a game: stadium bowl with crowd lights, floodlights, a light
 * beam onto the trophy and the game's playing surface in perspective.
 */
export function Venue({ game }: { game: GameDef }) {
  const a = game.accent;
  const indoor = game.field !== 'pitch' && game.field !== 'oval' && game.id !== 'tugofwar';
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* sky / roof */}
      <div className="absolute inset-0" style={{ background: indoor ? `radial-gradient(70% 55% at 50% 0%, ${alpha(a, 0.35)}, #07080d 70%)` : 'radial-gradient(80% 60% at 50% 0%, #1b2547, #06070c 70%)' }} />

      {/* stadium bowl: crowd + ring of lights */}
      <div className="absolute left-1/2 top-[14%] h-[62%] w-[150%] -translate-x-1/2 rounded-[50%]" style={{ background: `radial-gradient(circle, rgba(255,255,255,.55) 0.9px, transparent 1.3px) 0 0/7px 7px, radial-gradient(circle, ${alpha(a, 0.6)} 0.9px, transparent 1.3px) 3px 4px/9px 9px, linear-gradient(#141a2e, #0b0e18)`, maskImage: 'radial-gradient(closest-side, transparent 58%, #000 64%, #000 100%)', WebkitMaskImage: 'radial-gradient(closest-side, transparent 58%, #000 64%, #000 100%)', opacity: 0.85 }} />
      <div className="absolute left-1/2 top-[14%] h-[62%] w-[150%] -translate-x-1/2 rounded-[50%] border-[3px] border-dotted" style={{ borderColor: 'rgba(255,255,255,.7)', filter: 'drop-shadow(0 0 6px rgba(255,255,255,.8))', clipPath: 'inset(0 0 55% 0)' }} />
      <div className="absolute left-1/2 top-[19%] h-[52%] w-[118%] -translate-x-1/2 rounded-[50%] border-2" style={{ borderColor: alpha(a, 0.7), boxShadow: `0 0 24px ${alpha(a, 0.8)}, inset 0 0 24px ${alpha(a, 0.5)}`, clipPath: 'inset(0 0 60% 0)' }} />

      {/* floodlight towers */}
      {([['left-[2%]', 'search-l'], ['right-[2%]', 'search-r']] as const).map(([pos, anim]) => (
        <div key={pos}>
          <div className={`absolute top-[24%] ${pos} hidden grid-cols-5 sm:grid gap-[3px] rounded-sm bg-[#1d2333] p-1 shadow-[0_0_50px_14px_rgba(255,255,255,.35)]`}>
            {Array.from({ length: 10 }, (_, i) => <span key={i} className="h-1.5 w-1.5 rounded-full bg-white" />)}
          </div>
          <div className={`absolute top-[26%] ${pos} h-[120%] w-[45%] origin-top`} style={{ background: 'linear-gradient(to bottom, rgba(255,255,255,.14), transparent 70%)', clipPath: 'polygon(45% 0, 55% 0, 100% 100%, 0 100%)', animation: `${anim} 8s ease-in-out infinite alternate` }} />
        </div>
      ))}

      {/* playing surface */}
      <div className="absolute inset-x-0 bottom-0 h-[46%] [perspective:700px]">
        <div className="absolute bottom-[-20%] left-1/2 h-[170%] w-[200%] origin-bottom" style={{ transform: 'translateX(-50%) rotateX(64deg)' }}>
          <Surface game={game} />
        </div>
        <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#07080d] to-transparent" />
      </div>

      {/* hero beam onto the trophy + haze */}
      <div className="absolute left-1/2 top-0 h-[78%] w-[46%] -translate-x-1/2" style={{ background: 'linear-gradient(to bottom, rgba(255,255,255,.28), rgba(255,255,255,.06) 70%, transparent)', clipPath: 'polygon(40% 0, 60% 0, 100% 100%, 0 100%)', filter: 'blur(6px)' }} />
      <div className="absolute left-1/2 top-[52%] h-40 w-[60%] -translate-x-1/2 rounded-[50%] blur-3xl" style={{ background: alpha(a, 0.45) }} />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(120% 90% at 50% 45%, transparent 55%, rgba(0,0,0,.7))' }} />
    </div>
  );
}

const line = 'rgba(255,255,255,.55)';

function Surface({ game }: { game: GameDef }) {
  const a = game.accent;
  const box = (style: CSSProperties, children?: ReactNode) => <div className="absolute" style={style}>{children}</div>;

  if (game.field === 'pitch') {
    return (
      <div className="absolute inset-0" style={{ background: 'repeating-linear-gradient(90deg, #1f7a34 0 6%, #1a6a2d 6% 12%)' }}>
        {box({ inset: '8% 18%', border: `3px solid ${line}` })}
        {box({ top: '8%', bottom: '8%', left: '50%', width: 3, background: line })}
        {box({ left: '50%', top: '50%', width: '12%', height: '22%', transform: 'translate(-50%,-50%)', border: `3px solid ${line}`, borderRadius: '50%' })}
        {box({ top: '32%', bottom: '32%', left: '18%', width: '7%', border: `3px solid ${line}`, borderLeft: 0 })}
        {box({ top: '32%', bottom: '32%', right: '18%', width: '7%', border: `3px solid ${line}`, borderRight: 0 })}
      </div>
    );
  }
  if (game.field === 'oval') {
    return (
      <div className="absolute inset-0" style={{ background: 'radial-gradient(closest-side, #2c8a3d, #1b6a2e 70%, #0f3f1b)' }}>
        {box({ inset: '6% 22%', border: '3px solid rgba(255,255,255,.4)', borderRadius: '50%' })}
        {box({ inset: '22% 36%', border: '2px dashed rgba(255,255,255,.3)', borderRadius: '50%' })}
        {box({ left: '50%', top: '50%', width: '3.5%', height: '30%', transform: 'translate(-50%,-50%)', background: 'linear-gradient(#d9c48f, #c4a86a)', boxShadow: '0 0 0 2px rgba(255,255,255,.4)' })}
      </div>
    );
  }
  if (game.id === 'esports') {
    return (
      <div className="absolute inset-0" style={{ background: `linear-gradient(${alpha(a, 0.9)} 2px, transparent 2px) 0 0/60px 60px, linear-gradient(90deg, ${alpha(a, 0.9)} 2px, transparent 2px) 0 0/60px 60px, radial-gradient(closest-side, #1a1035, #07060f)` }}>
        {box({ left: '50%', top: '50%', width: '30%', height: '40%', transform: 'translate(-50%,-50%)', borderRadius: '50%', boxShadow: `0 0 60px 10px ${alpha(a, 0.6)}` })}
      </div>
    );
  }
  if (game.id === 'tugofwar') {
    return (
      <div className="absolute inset-0" style={{ background: 'repeating-linear-gradient(90deg, #2f7a2f 0 5%, #286b28 5% 10%)' }}>
        {box({ left: '24%', right: '24%', top: '46%', height: '8%', background: 'linear-gradient(90deg, #6b4423, #8a5a2b, #6b4423)' })}
        {box({ left: '50%', top: '30%', bottom: '30%', width: 4, background: '#be123c', transform: 'translateX(-50%)' })}
      </div>
    );
  }
  if (game.field === 'board') {
    return (
      <div className="absolute inset-0" style={{ background: `conic-gradient(#1c1917 25%, #3b342f 0 50%, #1c1917 0 75%, #3b342f 0) 0 0/90px 90px` }}>
        {box({ inset: 0, background: 'radial-gradient(closest-side, transparent 30%, rgba(0,0,0,.85))' })}
      </div>
    );
  }
  if (game.field === 'table') {
    return (
      <div className="absolute inset-0" style={{ background: 'radial-gradient(closest-side, #23262f, #0b0c11)' }}>
        {box({ left: '50%', top: '50%', width: '26%', height: '44%', transform: 'translate(-50%,-50%)', background: game.id === 'foosball' ? 'linear-gradient(#2f7a2f,#215c21)' : 'linear-gradient(#1e3a8a,#172e6e)', border: '4px solid rgba(255,255,255,.75)', boxShadow: `0 0 60px ${alpha(a, 0.6)}` })}
        {box({ left: '50%', top: '28%', bottom: '28%', width: 3, background: 'rgba(255,255,255,.7)', transform: 'translateX(-50%)' })}
      </div>
    );
  }
  // court (badminton, volleyball, basketball, throwball)
  const wood = game.id === 'basketball';
  return (
    <div className="absolute inset-0" style={{ background: wood ? 'repeating-linear-gradient(90deg, #b9783e 0 2.2%, #a96a33 2.2% 4.4%)' : `linear-gradient(${alpha(a, 0.85)}, ${alpha(a, 0.6)})` }}>
      {box({ inset: '14% 24%', border: `3px solid ${line}`, background: wood ? 'transparent' : 'rgba(255,255,255,.05)' })}
      {box({ top: '14%', bottom: '14%', left: '50%', width: 3, background: line })}
      {wood
        ? box({ left: '50%', top: '50%', width: '9%', height: '16%', transform: 'translate(-50%,-50%)', border: `3px solid ${line}`, borderRadius: '50%' })
        : box({ left: '50%', top: '8%', bottom: '8%', width: 6, transform: 'translateX(-50%)', background: 'repeating-linear-gradient(rgba(255,255,255,.9) 0 3px, transparent 3px 7px)' })}
    </div>
  );
}
