import { useId } from 'react';
import { cx } from './ui';

/**
 * Fixturely mark: two bracket rounds merge into one line that ends in the winning ball,
 * on a sunset gradient. Hovering a parent with `group/logo` rolls the ball out and back.
 */
export function LogoMark({ size = 40, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={cx('shrink-0', className)} aria-hidden>
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff7a1a" />
          <stop offset=".55" stopColor="#f0386b" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
        <radialGradient id={`${id}s`} cx=".25" cy=".15" r=".8">
          <stop offset="0" stopColor="#fff" stopOpacity=".45" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#${id}g)`} />
      <rect width="64" height="64" rx="18" fill={`url(#${id}s)`} />
      {/* bracket: two rounds feeding a final */}
      <path d="M14 18c9 0 10 14 20 14M14 46c9 0 10-14 20-14" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <circle cx="12" cy="18" r="4.6" fill="#fff" />
      <circle cx="12" cy="46" r="4.6" fill="#fff" />
      {/* winning ball */}
      <g className="transition-transform duration-500 ease-out group-hover/logo:translate-x-[2px] motion-safe:group-hover/logo:[animation:logo-roll_.9s_ease-in-out]" style={{ transformOrigin: '45px 32px', transformBox: 'view-box' }}>
        <circle cx="45" cy="32" r="9.5" fill="#fff" />
        <path d="M37.6 28.4c4.6 2.2 10.2 2.2 14.8 0M37.6 35.6c4.6-2.2 10.2-2.2 14.8 0" fill="none" stroke="#f0386b" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Lowercase wordmark; the dot of the "i" is a little bouncing ball. */
export function Wordmark({ className, tone = 'dark' }: { className?: string; tone?: 'dark' | 'light' | 'current' }) {
  return (
    <span className={cx('relative inline-flex items-baseline font-display font-extrabold lowercase tracking-[-0.04em]', tone === 'light' ? 'text-white' : tone === 'dark' ? 'text-ink' : '', className)}>
      <span aria-hidden>f</span>
      <span className="relative" aria-hidden>
        ı
        <span className="absolute left-1/2 top-[0.02em] h-[0.26em] w-[0.26em] -translate-x-1/2 rounded-full" style={{ background: 'linear-gradient(135deg,#ff7a1a,#f0386b)', animation: 'logo-dot 2.4s cubic-bezier(.3,.7,.4,1) infinite' }} aria-hidden />
      </span>
      <span aria-hidden>xturely</span>
      <span className="sr-only">Fixturely</span>
    </span>
  );
}

/** Mark + wordmark, used in headers. */
export function Logo({ size = 40, tone = 'dark', className, textClass = 'text-[22px]' }: { size?: number; tone?: 'dark' | 'light' | 'current'; className?: string; textClass?: string }) {
  return (
    <span className={cx('group/logo inline-flex items-center gap-2.5', className)}>
      <LogoMark size={size} className="drop-shadow-[0_6px_14px_rgba(240,56,107,.35)] transition-transform duration-300 group-hover/logo:-rotate-6 group-hover/logo:scale-105" />
      <Wordmark tone={tone} className={textClass} />
    </span>
  );
}
