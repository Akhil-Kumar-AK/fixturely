import { useId } from 'react';
import type { GameDef } from '../lib/games';
import { alpha } from '../lib/theme';

/**
 * Illustrated game emblem: a small drawn object (bat and ball, shuttle, paddle, board…) on a
 * tile tinted with the game's accent. Used where a compact, recognisable game marker is needed.
 */
export function GameEmblem({ game, size = 32 }: { game: GameDef; size?: number }) {
  const uid = useId().replace(/:/g, '');
  const hl = `${uid}hl`;
  return (
    <span
      className="relative grid shrink-0 place-items-center overflow-hidden"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        background: `linear-gradient(145deg, ${alpha(game.accent, 0.1)}, ${alpha(game.accent, 0.26)})`,
        boxShadow: `inset 0 0 0 1px ${alpha(game.accent, 0.28)}, inset 0 -2px 4px ${alpha(game.accent, 0.12)}`,
      }}
      aria-hidden
    >
      <svg viewBox="0 0 32 32" width={size * 0.86} height={size * 0.86}>
        <defs>
          <radialGradient id={hl} cx=".32" cy=".28" r=".7">
            <stop offset="0" stopColor="#fff" stopOpacity=".75" />
            <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        {ART[game.id]?.(hl) ?? <circle cx="16" cy="16" r="10" fill={game.accent} />}
      </svg>
    </span>
  );
}

const ink = '#1c1917';

const ART: Record<string, (hl: string) => React.ReactNode> = {
  cricket: (hl) => (
    <>
      <g transform="rotate(-38 14 15)">
        <rect x="11.5" y="2.5" width="6" height="17" rx="2.2" fill="#ecc98c" stroke="#a16a2a" strokeWidth="1" />
        <rect x="13.3" y="19" width="2.4" height="8" rx="1.2" fill="#6b3f18" />
      </g>
      <circle cx="22" cy="22" r="6.2" fill="#c0262d" stroke="#7f1d1d" strokeWidth="0.8" />
      <path d="M17.4 18.7c2.8 1.3 5.4 3.8 7 6.9M18.7 17.2c2.8 1.3 5.4 3.8 7 6.9" fill="none" stroke="#fde68a" strokeWidth="0.9" strokeDasharray="1.2 1" />
      <circle cx="22" cy="22" r="6.2" fill={`url(#${hl})`} />
    </>
  ),
  football: (hl) => (
    <>
      <circle cx="16" cy="16" r="11.5" fill="#fff" stroke={ink} strokeWidth="1.2" />
      <polygon points="16,11.6 20.2,14.6 18.6,19.6 13.4,19.6 11.8,14.6" fill={ink} />
      <path d="M16 11.6V4.8M20.2 14.6l6.6-2.1M18.6 19.6l4 5.6M13.4 19.6l-4 5.6M11.8 14.6l-6.6-2.1" stroke={ink} strokeWidth="1.1" />
      <path d="M13.2 5.1L16 4.5l2.8.6-1 2.1h-3.6zM27.4 15l-.2 3.4-2.2-.9.2-2.8zM4.6 15l.2 3.4 2.2-.9-.2-2.8zM10.5 26.6l2.6 1-1.4-2.4zM21.5 26.6l-2.6 1 1.4-2.4z" fill={ink} />
      <circle cx="16" cy="16" r="11.5" fill={`url(#${hl})`} />
    </>
  ),
  badminton: () => (
    <>
      <path d="M12.3 22.5L7.6 5.2h16.8l-4.7 17.3z" fill="#fff" stroke="#94a3b8" strokeWidth="1" strokeLinejoin="round" />
      <path d="M14 22.5L11.2 5.3M16 22.5V5.3M18 22.5l2.8-17.2" stroke="#cbd5e1" strokeWidth="0.9" />
      <path d="M9.9 13.6h12.2" stroke="#0d9488" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M11.6 22.4h8.8a4.4 4.4 0 0 1-8.8 0z" fill="#f5f5f4" stroke="#78716c" strokeWidth="1" />
      <path d="M11.8 23.6h8.4" stroke="#0d9488" strokeWidth="1.2" />
    </>
  ),
  tabletennis: (hl) => (
    <>
      <path d="M19 19.5l7 7" stroke="#7c3f12" strokeWidth="4.6" strokeLinecap="round" />
      <circle cx="13" cy="13" r="9.4" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.2" />
      <circle cx="13" cy="13" r="9.4" fill={`url(#${hl})`} />
      <circle cx="25.5" cy="7" r="3.2" fill="#fb923c" stroke="#c2410c" strokeWidth="0.8" />
      <circle cx="25.5" cy="7" r="3.2" fill={`url(#${hl})`} />
    </>
  ),
  carrom: () => (
    <>
      <rect x="3.5" y="3.5" width="25" height="25" rx="3" fill="#f3d9a4" stroke="#7c2d12" strokeWidth="2.6" />
      {[[7.6, 7.6], [24.4, 7.6], [7.6, 24.4], [24.4, 24.4]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.5" fill={ink} />)}
      <circle cx="16" cy="16" r="4.6" fill="none" stroke="#b45309" strokeWidth="1" />
      <circle cx="16" cy="16" r="1.9" fill="#dc2626" />
      <circle cx="12.4" cy="19.8" r="1.8" fill={ink} />
      <circle cx="19.8" cy="12.3" r="1.8" fill="#fff" stroke="#a8a29e" strokeWidth="0.6" />
      <circle cx="16" cy="25" r="1.9" fill="#fef3c7" stroke="#b45309" strokeWidth="0.7" />
    </>
  ),
  chess: () => (
    <g fill="#f7f1e3" stroke="#3f3a36" strokeWidth="1.1" strokeLinejoin="round">
      <rect x="15.1" y="2.8" width="1.8" height="6.2" rx="0.6" />
      <rect x="13.2" y="4.6" width="5.6" height="1.8" rx="0.6" />
      <circle cx="16" cy="12.4" r="3.4" />
      <path d="M12.4 16.2h7.2l1.8 8.6H10.6z" />
      <rect x="8.6" y="24.6" width="14.8" height="3.6" rx="1.4" />
      <path d="M12.4 16.2h7.2" strokeWidth="1.6" />
    </g>
  ),
  volleyball: (hl) => (
    <>
      <circle cx="16" cy="16" r="11.5" fill="#fff" />
      <path d="M16 16Q13 9.5 16 4.5A11.5 11.5 0 0 1 26.6 20.4Q22.5 15 16 16z" fill="#facc15" />
      <path d="M16 16Q16.5 22.5 10.6 26.2A11.5 11.5 0 0 1 4.6 14.2Q10 18 16 16z" fill="#3b82f6" />
      <path d="M16 16Q13 9.5 16 4.5M16 16Q22.5 15 26.6 20.4M16 16Q16.5 22.5 10.6 26.2M16 16Q10 18 4.6 14.2" fill="none" stroke="#1e3a8a" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="16" cy="16" r="11.5" fill="none" stroke="#1e3a8a" strokeWidth="1.2" />
      <circle cx="16" cy="16" r="11.5" fill={`url(#${hl})`} />
    </>
  ),
  tugofwar: () => (
    <>
      <path d="M3.5 23.5C10 18.5 22 14 28.5 8.5" fill="none" stroke="#c4904f" strokeWidth="5" strokeLinecap="round" />
      <path d="M3.5 23.5C10 18.5 22 14 28.5 8.5" fill="none" stroke="#8a5a2b" strokeWidth="5" strokeDasharray="1.3 2.6" />
      <path d="M16 16.4v9" stroke="#57534e" strokeWidth="1.2" />
      <path d="M16 18.4l5.6 2.4-5.6 2.4z" fill="#be123c" />
    </>
  ),
  basketball: (hl) => (
    <>
      <circle cx="16" cy="16" r="11.5" fill="#f97316" stroke="#7c2d12" strokeWidth="1.1" />
      <path d="M16 4.5v23M4.5 16h23M8.2 7.6c4.2 4.4 4.2 12.4 0 16.8M23.8 7.6c-4.2 4.4-4.2 12.4 0 16.8" fill="none" stroke="#431407" strokeWidth="1.2" />
      <circle cx="16" cy="16" r="11.5" fill={`url(#${hl})`} />
    </>
  ),
  throwball: (hl) => (
    <>
      <path d="M2.5 11.5h6M1.5 16h6M2.5 20.5h6" stroke="#a21caf" strokeWidth="1.6" strokeLinecap="round" opacity=".55" />
      <circle cx="19.5" cy="16" r="10" fill="#fff" stroke="#86198f" strokeWidth="1.1" />
      <path d="M10.6 12.6c5.6 2 12.2 2 17.8 0M10.6 19.4c5.6-2 12.2-2 17.8 0" fill="none" stroke="#c026d3" strokeWidth="2.4" />
      <circle cx="19.5" cy="16" r="10" fill={`url(#${hl})`} />
    </>
  ),
  foosball: () => (
    <>
      <rect x="12.6" y="11" width="6.8" height="9.6" rx="2.4" fill="#4d7c0f" />
      <rect x="13.9" y="19.4" width="4.2" height="8" rx="1.8" fill="#365314" />
      <circle cx="16" cy="8" r="3" fill="#fcd9b0" stroke="#92400e" strokeWidth="0.7" />
      <path d="M2.5 12.6h27" stroke="#9ca3af" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M2.5 12.6h27" stroke="#fff" strokeWidth="0.7" strokeLinecap="round" opacity=".7" />
      <circle cx="24.5" cy="25.5" r="2.8" fill="#fff" stroke="#57534e" strokeWidth="0.8" />
    </>
  ),
  esports: () => (
    <>
      <path d="M9 10.5h14a5.2 5.2 0 0 1 5.1 5.9l-.8 6.2a3.6 3.6 0 0 1-6.2 1.9L19 22h-6l-2.1 2.5a3.6 3.6 0 0 1-6.2-1.9l-.8-6.2A5.2 5.2 0 0 1 9 10.5z" fill="#6d28d9" />
      <path d="M10.2 14.3v5M7.7 16.8h5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="21.6" cy="15.3" r="1.4" fill="#f472b6" />
      <circle cx="24.4" cy="18.1" r="1.4" fill="#22d3ee" />
      <path d="M9 10.5h14" stroke="#a78bfa" strokeWidth="1" strokeLinecap="round" />
    </>
  ),
};
