import { useEffect, useRef, useState, type RefObject } from 'react';
import { GAMES } from '../lib/games';
import { IconOrb } from './game-ui';

/** h = how high above the floor the ball floats; ph = its bob phase; sq = squash amount 0..1. */
type Body = { x: number; y: number; vx: number; vy: number; r: number; a: number; h: number; ph: number; sq: number; el: HTMLDivElement | null; held: boolean };

const G = 0.35; // gravity per frame

/** Fired by the login form to blast the balls away from the card. */
export const KICK_EVENT = 'fixturely:kick';
export const kickOff = () => window.dispatchEvent(new Event(KICK_EVENT));

/**
 * Full-bleed physics toy: one ball per game with gravity, wall/ball collisions and an
 * obstacle (the login card). Balls can be grabbed and flicked; the pointer nudges nearby balls.
 */
export function BallPit({ obstacle, onFlick }: { obstacle: RefObject<HTMLElement | null>; onFlick?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const bodies = useRef<Body[]>([]);
  const ptr = useRef({ x: -999, y: -999, vx: 0, vy: 0, t: 0, id: -1 });
  const flickRef = useRef(onFlick);
  flickRef.current = onFlick;
  const [small] = useState(() => window.innerWidth < 640);
  const radius = (i: number) => (small ? 22 : 30) + (i % 3) * (small ? 4 : 6);

  useEffect(() => {
    const el = box.current!;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = el.clientWidth;
    let H = el.clientHeight;
    let rect = { l: 0, t: 0, r: 0, b: 0 };
    const measure = () => {
      W = el.clientWidth;
      H = el.clientHeight;
      const o = obstacle.current?.getBoundingClientRect();
      const c = el.getBoundingClientRect();
      rect = o ? { l: o.left - c.left, t: o.top - c.top, r: o.right - c.left, b: o.bottom - c.top } : { l: 0, t: 0, r: 0, b: 0 };
    };
    measure();

    // spawn above the field, spread out, avoiding the card
    bodies.current.forEach((b, i) => {
      b.r = radius(i);
      b.x = b.r + ((i * 0.618) % 1) * (W - 2 * b.r);
      b.y = reduce ? H - b.r - (i % 4) * b.r * 2.1 : -b.r * 2 - i * 40;
      if (reduce) b.x = Math.min(W - b.r, (i % 6) * b.r * 2.3 + b.r + 16);
      b.vx = (Math.random() - 0.5) * 4;
      b.vy = 0;
      b.a = 0;
      b.sq = 0;
      // staggered float levels and phases so the pit drifts, never in lockstep
      b.h = (small ? 12 : 18) + (((i * 53) % 100) / 100) * (small ? 56 : 96);
      b.ph = i * 1.7;
    });

    const paint = () => {
      for (const b of bodies.current) {
        if (!b.el) continue;
        const k = b.sq * 0.22;
        // squash wide-and-flat on landing, anchored to the ball's bottom
        b.el.style.transform = `translate3d(${b.x - b.r}px, ${b.y - b.r + b.r * k}px, 0) scale(${1 + k}, ${1 - k}) rotate(${b.a}rad)`;
        b.sq *= 0.82;
      }
    };
    if (reduce) { paint(); return; }

    let frame = 0;
    let raf = 0;
    const step = () => {
      if (++frame % 30 === 0) measure();
      const t = frame / 60;
      const bs = bodies.current;
      const p = ptr.current;
      for (const b of bs) {
        if (b.held) {
          b.vx = p.vx; b.vy = p.vy;
          b.x = p.x; b.y = p.y;
          continue;
        }
        // float: above the float band gravity pulls it down; inside it a soft spring holds it
        // at its level with a slow bob and a gentle sideways sway
        // when the card reaches the bottom (phone layout), balls above it float on the card instead
        const onCard = rect.b > H - 40 && b.x > rect.l - b.r && b.x < rect.r + b.r;
        const floor = onCard ? rect.t : H;
        const level = floor - b.r - b.h + Math.sin(t * 0.9 + b.ph) * 7;
        if (b.y < level - 60) {
          b.vy += G;
          b.vx *= 0.995; b.vy *= 0.995;
        } else {
          b.vy += (level - b.y) * 0.012;
          b.vx += Math.sin(t * 0.35 + b.ph * 1.3) * 0.006;
          b.vx *= 0.97; b.vy *= 0.92;
        }
        // pointer nudge
        const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy);
        if (d < b.r + 26 && d > 0.1) {
          const push = (b.r + 26 - d) * 0.08;
          b.vx += (dx / d) * push + p.vx * 0.05;
          b.vy += (dy / d) * push + p.vy * 0.05;
        }
        b.x += b.vx; b.y += b.vy;
        b.a += b.vx / b.r;
        // walls (open top so balls can fly out and fall back)
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.8; }
        if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.8; }
        // floor: soft landing
        if (b.y > H - b.r) {
          b.y = H - b.r;
          if (b.vy > 4) b.sq = Math.min(0.6, b.vy / 30);
          b.vy = -Math.abs(b.vy) * 0.3;
        }
        // card obstacle: closest point on rect
        if (rect.r > rect.l) {
          const cx = Math.max(rect.l, Math.min(b.x, rect.r));
          const cy = Math.max(rect.t, Math.min(b.y, rect.b));
          const ox = b.x - cx, oy = b.y - cy, od = Math.hypot(ox, oy);
          if (od < b.r) {
            const nx = od ? ox / od : 0, ny = od ? oy / od : -1;
            b.x = cx + nx * b.r; b.y = cy + ny * b.r;
            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) { b.vx -= 1.4 * vn * nx; b.vy -= 1.4 * vn * ny; }
          }
        }
      }
      // ball-ball collisions
      for (let i = 0; i < bs.length; i++) {
        for (let j = i + 1; j < bs.length; j++) {
          const a = bs[i], c = bs[j];
          const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy), min = a.r + c.r;
          if (d < min && d > 0.01) {
            const nx = dx / d, ny = dy / d, over = (min - d) / 2;
            if (!a.held) { a.x -= nx * over; a.y -= ny * over; }
            if (!c.held) { c.x += nx * over; c.y += ny * over; }
            const rel = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
            if (rel < 0) {
              const imp = -rel * 0.6;
              if (!a.held) { a.vx -= imp * nx; a.vy -= imp * ny; }
              if (!c.held) { c.vx += imp * nx; c.vy += imp * ny; }
            }
          }
        }
      }
      p.vx *= 0.8; p.vy *= 0.8;
      paint();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);

    const kick = () => {
      const cx = (rect.l + rect.r) / 2 || W / 2, cy = (rect.t + rect.b) / 2 || H / 2;
      for (const b of bodies.current) {
        const dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy) || 1;
        const f = 26 * Math.max(0.35, 1 - d / Math.max(W, H));
        b.vx += (dx / d) * f * 0.6 + (Math.random() - 0.5) * 6;
        b.vy -= 14 + f * 0.5 + Math.random() * 8; // launch upwards, they rain back down
      }
    };
    window.addEventListener(KICK_EVENT, kick);
    window.addEventListener('resize', measure);
    return () => { cancelAnimationFrame(raf); window.removeEventListener(KICK_EVENT, kick); window.removeEventListener('resize', measure); };
  }, [obstacle]); // eslint-disable-line react-hooks/exhaustive-deps

  const local = (e: React.PointerEvent) => {
    const c = box.current!.getBoundingClientRect();
    return { x: e.clientX - c.left, y: e.clientY - c.top };
  };
  const onMove = (e: React.PointerEvent) => {
    const { x, y } = local(e);
    const p = ptr.current;
    const now = performance.now();
    const dt = Math.max(8, now - p.t);
    if (p.x > -900) { p.vx = ((x - p.x) / dt) * 16; p.vy = ((y - p.y) / dt) * 16; }
    p.x = x; p.y = y; p.t = now;
  };
  const grab = (i: number) => (e: React.PointerEvent) => {
    e.preventDefault();
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const { x, y } = local(e);
    Object.assign(ptr.current, { x, y, vx: 0, vy: 0, t: performance.now(), id: i });
    bodies.current[i].held = true;
  };
  const release = () => {
    const i = ptr.current.id;
    if (i >= 0 && bodies.current[i]) {
      bodies.current[i].held = false;
      if (Math.hypot(ptr.current.vx, ptr.current.vy) > 6) flickRef.current?.();
    }
    ptr.current.id = -1;
  };

  return (
    <div
      ref={box}
      className="absolute inset-0 overflow-hidden"
      onPointerMove={onMove}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={() => { release(); ptr.current.x = -999; }}
      aria-hidden
    >
      {GAMES.map((g, i) => (
        <div
          key={g.id}
          ref={(el) => {
            if (!bodies.current[i]) bodies.current[i] = { x: -200, y: -200, vx: 0, vy: 0, r: 30, a: 0, h: 40, ph: 0, sq: 0, el: null, held: false };
            bodies.current[i].el = el;
          }}
          onPointerDown={grab(i)}
          className="absolute left-0 top-0 cursor-grab touch-none select-none will-change-transform active:cursor-grabbing"
          style={{ transform: 'translate3d(-200px,-200px,0)' }}
        >
          <IconOrb game={g} size={radius(i) * 2} invert={i % 2 === 0} />
        </div>
      ))}
    </div>
  );
}
