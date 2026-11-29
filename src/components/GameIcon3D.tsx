import type { GameDef } from '../lib/games';
import { alpha } from '../lib/theme';
import { Object3D } from './Object3D';

/** Natural size (px) of each game's 3D object, measured, so every one fits a small tile. */
const NATURAL: Record<string, number> = {
  cricket: 68, football: 68, badminton: 70, tabletennis: 68, carrom: 96, chess: 104,
  volleyball: 70, tugofwar: 92, basketball: 68, throwball: 54, foosball: 86, esports: 58,
};

/** The game's animated 3D object shrunk onto a tile in the game's colour (same art as the cards). */
export function GameIcon3D({ game, size = 34 }: { game: GameDef; size?: number }) {
  const fit = (size * 0.92) / (NATURAL[game.id] ?? 80);
  return (
    <span
      className="relative shrink-0 overflow-hidden"
      style={{ width: size, height: size, borderRadius: size * 0.3, background: `radial-gradient(90% 90% at 50% 30%, ${alpha(game.accent, 0.75)}, ${game.accent})`, boxShadow: 'inset 0 -2px 4px rgba(0,0,0,.18)' }}
      aria-hidden
    >
      <span className="pointer-events-none absolute left-1/2 top-1/2" style={{ transform: `translate(-50%, -50%) scale(${fit})` }}>
        <Object3D game={game} />
      </span>
    </span>
  );
}
