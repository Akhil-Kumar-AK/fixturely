import type React from 'react';
import type { CSSProperties } from 'react';
import type { Field, GameDef } from '../lib/games';
import { alpha, inkOn, readableOnLight } from '../lib/theme';
import { cx } from './ui';

export const accentVars = (g: GameDef): CSSProperties =>
  ({ '--accent': g.accent, '--accent-ink': inkOn(g.accent), '--accent-text': readableOnLight(g.accent) }) as CSSProperties;

/** Court/pitch/board line artwork drawn purely with CSS borders. */
export function FieldArt({ field, color, className }: { field: Field; color: string; className?: string }) {
  const line = alpha(color, 0.16);
  const b = `2px solid ${line}`;
  const base = 'pointer-events-none absolute';
  return (
    <div className={cx('pointer-events-none absolute inset-0 overflow-hidden', className)} aria-hidden>
      {field === 'pitch' && (
        <>
          <div className={base} style={{ inset: '14px', border: b, borderRadius: 6 }} />
          <div className={base} style={{ top: 14, bottom: 14, left: '50%', borderLeft: b }} />
          <div className={base} style={{ top: '50%', left: '50%', width: 64, height: 64, border: b, borderRadius: '50%', transform: 'translate(-50%,-50%)' }} />
          <div className={base} style={{ top: '30%', bottom: '30%', left: 14, width: 34, border: b, borderLeft: 'none' }} />
          <div className={base} style={{ top: '30%', bottom: '30%', right: 14, width: 34, border: b, borderRight: 'none' }} />
        </>
      )}
      {field === 'court' && (
        <>
          <div className={base} style={{ inset: '14px', border: b }} />
          <div className={base} style={{ inset: '28px 14px', borderTop: b, borderBottom: b }} />
          <div className={base} style={{ top: 14, bottom: 14, left: '50%', borderLeft: `3px solid ${line}` }} />
          <div className={base} style={{ top: '50%', left: 14, right: 14, borderTop: b }} />
        </>
      )}
      {field === 'table' && (
        <>
          <div className={base} style={{ inset: '18px', border: b, borderRadius: 4 }} />
          <div className={base} style={{ top: 18, bottom: 18, left: '50%', borderLeft: `3px solid ${line}` }} />
          <div className={base} style={{ top: '50%', left: 18, right: 18, borderTop: `1px solid ${line}` }} />
        </>
      )}
      {field === 'board' && (
        <>
          <div className={base} style={{ inset: '14px', border: b, borderRadius: 8 }} />
          <div className={base} style={{ inset: '30px', border: b }} />
          <div className={base} style={{ top: '50%', left: '50%', width: 46, height: 46, border: b, borderRadius: '50%', transform: 'translate(-50%,-50%)' }} />
          {[['30px', '30px'], ['30px', 'auto'], ['auto', '30px'], ['auto', 'auto']].map(([t, l], i) => (
            <div key={i} className={base} style={{ top: t === 'auto' ? undefined : t, bottom: t === 'auto' ? 30 : undefined, left: l === 'auto' ? undefined : l, right: l === 'auto' ? 30 : undefined, width: 14, height: 14, border: b, borderRadius: '50%', transform: 'translate(-50%,-50%)', margin: t === 'auto' ? '0 0 -14px' : undefined }} />
          ))}
        </>
      )}
      {field === 'oval' && (
        <>
          <div className={base} style={{ inset: '12px 10%', border: b, borderRadius: '50%' }} />
          <div className={base} style={{ top: '50%', left: '50%', width: 22, height: '46%', border: b, transform: 'translate(-50%,-50%)' }} />
        </>
      )}
      {field === 'arena' && (
        <>
          <div className={base} style={{ inset: '14px', border: b, borderRadius: 999 }} />
          <div className={base} style={{ top: 14, bottom: 14, left: '50%', borderLeft: `2px dashed ${line}` }} />
        </>
      )}
    </div>
  );
}

export function Watermark({ game, size = 150, className }: { game: GameDef; size?: number; className?: string }) {
  const Icon = game.icon;
  return <Icon aria-hidden size={size} strokeWidth={1.25} className={cx('pointer-events-none absolute -bottom-6 -right-5 opacity-[0.08]', className)} style={{ color: game.accent }} />;
}

export function GameBadge({ game, size = 40 }: { game: GameDef; size?: number }) {
  const Icon = game.icon;
  return (
    <span className="grid shrink-0 place-items-center" style={{ width: size, height: size, borderRadius: size * 0.32, background: game.accent, color: inkOn(game.accent) }} aria-hidden>
      <Icon size={size * 0.5} strokeWidth={2} />
    </span>
  );
}

/* ------------------------------------------------------------------ visual primitives */

export function Pattern({ kind, color = 'currentColor', opacity = 0.12, className, style }: { kind: GameDef['pattern'] | 'stripes'; color?: string; opacity?: number; className?: string; style?: CSSProperties }) {
  return <div aria-hidden className={cx('pat', `pat-${kind}`, className)} style={{ color, opacity: kind === 'checker' ? opacity * 0.5 : opacity, ...style }} />;
}

/** Glossy circular icon "orb" used on posters and heroes. */
export function IconOrb({ game, size = 56, invert }: { game: GameDef; size?: number; invert?: boolean }) {
  const Icon = game.icon;
  const bg = invert ? '#ffffff' : game.accent;
  const fg = invert ? game.accent : inkOn(game.accent);
  return (
    <span className="relative grid shrink-0 place-items-center rounded-full shadow-lift" style={{ width: size, height: size, background: bg, color: fg, boxShadow: `0 10px 24px -10px ${alpha(game.accent, 0.8)}, inset 0 -6px 12px rgba(0,0,0,.12)` }} aria-hidden>
      <span className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(circle at 30% 25%, rgba(255,255,255,.45), transparent 55%)' }} />
      <Icon size={size * 0.46} strokeWidth={2.2} className="relative" />
    </span>
  );
}

/** Segmented match meter: one tick per match (capped), filled for played ones. */
export function MatchMeter({ done, total, color, track = '#ebe6da', max = 28 }: { done: number; total: number; color: string; track?: string; max?: number }) {
  if (!total) return <div className="h-2 rounded-full" style={{ background: track }} aria-hidden />;
  const n = Math.min(total, max);
  const filled = Math.round((done / total) * n);
  return (
    <div className="flex h-2 gap-[3px]" role="img" aria-label={`${done} of ${total} matches played`}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="flex-1 rounded-full transition-colors duration-500" style={{ background: i < filled ? color : track, transitionDelay: `${i * 20}ms` }} />
      ))}
    </div>
  );
}

export function StatTile({ label, value, icon, tone = 'light', sub }: { label: string; value: React.ReactNode; icon: React.ReactNode; tone?: 'light' | 'dark' | 'brand'; sub?: string }) {
  const tones = {
    light: 'bg-white text-ink ring-1 ring-line',
    dark: 'bg-ink text-white',
    brand: 'bg-brand text-brand-ink',
  };
  return (
    <div className={cx('relative overflow-hidden rounded-[20px] p-3.5', tones[tone])}>
      <div className="flex items-center justify-between gap-2">
        <span className={cx('text-[11px] font-bold uppercase tracking-[0.12em]', tone === 'light' ? 'text-muted' : 'opacity-75')}>{label}</span>
        <span className={cx('hidden h-7 w-7 place-items-center rounded-lg min-[420px]:grid', tone === 'light' ? 'bg-paper' : 'bg-white/15')} aria-hidden>{icon}</span>
      </div>
      <div className="mt-1.5 font-display text-[28px] font-extrabold leading-none tracking-tight">{value}</div>
      {sub && <div className={cx('mt-1 text-xs', tone === 'light' ? 'text-muted' : 'opacity-75')}>{sub}</div>}
    </div>
  );
}

/** Section heading with an overline and a trailing rule. */
export function SectionTitle({ over, title, right }: { over?: string; title: string; right?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div>
        {over && <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[color:var(--accent-text,var(--brand-text))]">{over}</div>}
        <h2 className="text-xl font-extrabold leading-tight sm:text-2xl">{title}</h2>
      </div>
      <div className="mb-2 hidden h-px flex-1 bg-line sm:block" aria-hidden />
      {right}
    </div>
  );
}
