import { useRef, useState, type PointerEvent } from 'react';
import { MousePointerClick } from 'lucide-react';
import type { GameDef } from '../lib/games';
import { alpha, inkOn } from '../lib/theme';
import { Object3D } from './Object3D';
import { Pattern } from './game-ui';

/** Pointer-follow tilt for a 3D scene. Returns handlers plus the transform to apply. */
export function usePointerTilt(maxX = 12, maxY = 16) {
  const [t, setT] = useState({ x: 0, y: 0 });
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setT({ x: -py * maxX * 2, y: px * maxY * 2 });
  };
  const onPointerLeave = () => setT({ x: 0, y: 0 });
  return { handlers: { onPointerMove, onPointerLeave }, tilt: t, transform: `rotateX(${t.x.toFixed(2)}deg) rotateY(${t.y.toFixed(2)}deg)` };
}

const SPARKS = Array.from({ length: 10 }, (_, i) => i * 36);

/**
 * Interactive game arena: a tilting 3D floor with pulse rings and the animated game object above it.
 * Move the pointer to tilt; click / tap / Enter to launch the object with a shockwave and sparks.
 */
export function GameStage({ g, className }: { g: GameDef; className?: string }) {
  const ink = inkOn(g.accent);
  const { handlers, transform, tilt } = usePointerTilt(10, 14);
  const [shots, setShots] = useState<number[]>([]);
  const [hits, setHits] = useState(0);
  const seq = useRef(0);

  const play = () => {
    const id = ++seq.current;
    setHits((h) => h + 1);
    setShots((s) => [...s.slice(-3), id]);
    window.setTimeout(() => setShots((s) => s.filter((x) => x !== id)), 1000);
  };
  const last = shots[shots.length - 1] ?? 0;

  return (
    <button
      type="button"
      onClick={play}
      {...handlers}
      aria-label={`Play the ${g.name} animation`}
      className={`group relative block w-full touch-pan-y overflow-hidden text-left ${className ?? ''}`}
      style={{ background: `radial-gradient(120% 90% at 50% 15%, ${alpha(g.accent, 0.7)}, ${g.accent} 62%)`, color: ink }}
    >
      <Pattern kind={g.pattern} opacity={0.07} />
      {/* moving spotlight that follows the tilt */}
      <div
        className="pointer-events-none absolute h-[260px] w-[260px] rounded-full transition-transform duration-300 ease-out"
        style={{ left: '50%', top: '38%', background: 'radial-gradient(circle, rgba(255,255,255,.34), transparent 65%)', transform: `translate(calc(-50% + ${tilt.y * 4}px), calc(-50% + ${-tilt.x * 4}px))` }}
        aria-hidden
      />

      <div className="absolute inset-0 [perspective:700px]" aria-hidden>
        <div className="absolute inset-0 transition-transform duration-300 ease-out" style={{ transformStyle: 'preserve-3d', transform }}>
          {/* floor */}
          <div className="absolute left-1/2 top-[70%] h-[240px] w-[240px] sm:h-[340px] sm:w-[340px]" style={{ transform: 'translate(-50%,-50%) rotateX(68deg)', transformStyle: 'preserve-3d' }}>
            <div className="absolute inset-0 rounded-full" style={{ animation: 'stage-spin 30s linear infinite' }}>
              <div className="absolute inset-0 rounded-full border-2 border-current opacity-40" />
              <div className="absolute inset-[16%] rounded-full border border-dashed border-current opacity-40" />
              <div className="absolute inset-[38%] rounded-full bg-current opacity-15" />
              <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-current opacity-30" />
              <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-current opacity-30" />
              {[0, 90, 180, 270].map((a) => (
                <span key={a} className="absolute left-1/2 top-1/2 h-2.5 w-2.5 rounded-full bg-current opacity-70" style={{ transform: `rotate(${a}deg) translateY(-118px) translate(-50%,-50%)` }} />
              ))}
            </div>
            {[0, 1, 2].map((i) => (
              <div key={i} className="absolute inset-0 rounded-full border-2 border-current" style={{ animation: `stage-pulse 3.6s ease-out ${i * 1.2}s infinite`, opacity: 0 }} />
            ))}
            {shots.map((id) => (
              <div key={id} className="absolute inset-0 rounded-full border-[6px]" style={{ borderColor: 'rgba(255,255,255,.9)', animation: 'stage-shock .9s cubic-bezier(.2,.8,.2,1) forwards' }} />
            ))}
          </div>

          {/* game object floats above the floor */}
          <div className="absolute inset-0 grid place-items-center" style={{ transform: 'translateZ(70px) translateY(4%)' }}>
            <div key={last} style={last ? { animation: 'stage-launch .85s cubic-bezier(.3,.7,.3,1)' } : undefined}>
              <div className="scale-[1.05] transition-transform duration-300 group-hover:scale-[1.15] sm:scale-[1.6] sm:group-hover:scale-[1.75]">
                <Object3D game={g} />
              </div>
            </div>
            {shots.map((id) => (
              <div key={id} className="pointer-events-none absolute left-1/2 top-1/2">
                {SPARKS.map((a, i) => (
                  <span key={a} className="absolute -ml-1 -mt-1 h-2 w-2 rounded-full" style={{ background: i % 2 ? '#fff' : '#fde047', ['--a' as string]: `${a}deg`, animation: 'stage-spark .8s ease-out forwards' }} />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {hits > 0 && (
        <span key={hits} className="pop-in absolute right-3 top-3 rounded-full bg-black/25 px-2.5 py-1 font-mono text-[11px] font-bold text-white backdrop-blur" aria-hidden>
          ×{hits}
        </span>
      )}
      <span className="absolute left-1/2 top-3 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-black/20 px-2.5 py-1 text-[11px] font-bold text-white opacity-80 backdrop-blur transition group-hover:opacity-100" aria-hidden>
        <MousePointerClick size={12} /> <span className="sm:hidden">Tap to play</span><span className="hidden sm:inline">Tap to play · move to tilt</span>
      </span>
      <span className="absolute inset-x-4 bottom-3 flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-wider opacity-80" aria-hidden>
        <span>{g.short}</span><span>{g.venue}</span>
      </span>
    </button>
  );
}
