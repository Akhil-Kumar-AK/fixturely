import type { GameDef } from '../lib/games';
import { Object3D } from './Object3D';

/** Natural size (px) of each game's 3D object, measured, so every one fits a small tile. */
const NATURAL: Record<string, number> = {
  cricket: 68, football: 68, badminton: 70, tabletennis: 68, carrom: 96, chess: 104,
  volleyball: 70, tugofwar: 92, basketball: 68, throwball: 54, foosball: 86, esports: 58,
};

/** The game's 3D object, shrunk to icon size (same art as the cards), shown still with no background. */
export function GameIcon3D({ game, size = 34 }: { game: GameDef; size?: number }) {
  const fit = (size * 1.05) / (NATURAL[game.id] ?? 80);
  return (
    <span className="still relative shrink-0" style={{ width: size, height: size }} aria-hidden>
      <span className="pointer-events-none absolute left-1/2 top-1/2" style={{ transform: `translate(-50%, -50%) scale(${fit})` }}>
        <Object3D game={game} />
      </span>
    </span>
  );
}
