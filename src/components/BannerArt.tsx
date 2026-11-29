import type { CSSProperties, ReactNode } from 'react';
import type { GameDef } from '../lib/games';
import { inkOn } from '../lib/theme';
import { cx } from './ui';

/**
 * Sport-specific banner artwork drawn purely with CSS (borders, gradients, transforms):
 * cricket pitch + mowing stripes, football markings, badminton court + net mesh, etc.
 * Lines use the banner's ink colour at low opacity so text on top stays readable.
 */
export function BannerArt({ game, className, strength = 1 }: { game: GameDef; className?: string; strength?: number }) {
  const dark = inkOn(game.accent) !== '#ffffff';
  const c = (a: number) => (dark ? `rgba(20,20,20,${a * strength})` : `rgba(255,255,255,${a * strength})`);
  const line = c(0.38);
  const soft = c(0.09);
  const fill = c(0.16);
  const B = (style: CSSProperties, key?: string | number, children?: ReactNode) => (
    <div key={key} className="absolute" style={style}>{children}</div>
  );
  const mesh = (size = 6): CSSProperties => ({
    backgroundImage: `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px)`,
    backgroundSize: `${size}px ${size}px`,
  });

  let art: ReactNode = null;
  switch (game.id) {
    case 'cricket':
      art = (
        <>
          {B({ inset: 0, backgroundImage: `repeating-linear-gradient(90deg, ${soft} 0 30px, transparent 30px 60px)` })}
          {B({ left: '30%', top: '-40%', width: '95%', height: '180%', border: `2px dashed ${line}`, borderRadius: '50%' })}
          {B({ left: '44%', top: '40%', width: '44%', height: 30, background: fill, border: `1.5px solid ${line}`, borderRadius: 3 })}
          {[0, 1].map((k) =>
            B({ [k ? 'right' : 'left']: k ? '15%' : '47%', top: 'calc(40% - 10px)', width: 0, height: 50, borderLeft: `2px solid ${line}` }, `cr${k}`),
          )}
          {[0, 1].map((k) =>
            B({ left: k ? 'calc(88% - 8px)' : '44.6%', top: 'calc(40% + 7px)', width: 5, height: 16, backgroundImage: `repeating-linear-gradient(0deg, ${line} 0 3px, transparent 3px 6px)` }, `st${k}`),
          )}
        </>
      );
      break;
    case 'football':
      art = (
        <>
          {B({ inset: 0, backgroundImage: `repeating-linear-gradient(90deg, ${soft} 0 34px, transparent 34px 68px)` })}
          {B({ inset: 12, border: `2px solid ${line}`, borderRadius: 4 })}
          {B({ top: 12, bottom: 12, left: '58%', borderLeft: `2px solid ${line}` })}
          {B({ top: '50%', left: '58%', width: 78, height: 78, border: `2px solid ${line}`, borderRadius: '50%', transform: 'translate(-50%,-50%)' })}
          {B({ top: '50%', left: '58%', width: 6, height: 6, background: line, borderRadius: '50%', transform: 'translate(-50%,-50%)' })}
          {B({ right: 12, top: '24%', bottom: '24%', width: 48, border: `2px solid ${line}`, borderRight: 'none' })}
          {B({ right: 12, top: '38%', bottom: '38%', width: 18, border: `2px solid ${line}`, borderRight: 'none' })}
          {B({ right: 44, top: '50%', width: 34, height: 34, border: `2px solid ${line}`, borderRadius: '50%', transform: 'translate(50%,-50%)', clipPath: 'inset(0 50% 0 0)' })}
          {B({ left: 12, top: '24%', bottom: '24%', width: 48, border: `2px solid ${line}`, borderLeft: 'none' })}
        </>
      );
      break;
    case 'badminton':
      art = (
        <>
          {B({ inset: '14px 12px', border: `2px solid ${line}` })}
          {B({ left: 12, right: 12, top: 26, bottom: 26, borderTop: `2px solid ${line}`, borderBottom: `2px solid ${line}` })}
          {B({ top: 14, bottom: 14, left: 'calc(52% - 46px)', borderLeft: `2px solid ${line}` })}
          {B({ top: 14, bottom: 14, left: 'calc(52% + 46px)', borderLeft: `2px solid ${line}` })}
          {B({ left: 12, width: 'calc(52% - 58px)', top: '50%', borderTop: `2px solid ${line}` })}
          {B({ right: 12, left: 'calc(52% + 46px)', top: '50%', borderTop: `2px solid ${line}` })}
          {B({ top: 4, bottom: 4, left: 'calc(52% - 9px)', width: 18, ...mesh(5), borderLeft: `3px solid ${line}`, borderRight: `1px solid ${line}` })}
        </>
      );
      break;
    case 'tabletennis':
      art = (
        <>
          {B({ inset: '18px 16px', border: `3px solid ${line}`, borderRadius: 4, background: soft })}
          {B({ left: 16, right: 16, top: '50%', borderTop: `1.5px solid ${line}` })}
          {B({ top: 8, bottom: 8, left: 'calc(55% - 5px)', width: 10, ...mesh(4), borderLeft: `2px solid ${line}`, borderRight: `2px solid ${line}` })}
          {[[30, 32, 12], [72, 66, 9], [86, 26, 7]].map(([x, y, d], i) => B({ left: `${x}%`, top: `${y}%`, width: d, height: d, borderRadius: '50%', background: line }, i))}
          {B({ left: '31%', top: '36%', width: '42%', height: 60, borderTop: `2px dotted ${line}`, borderRadius: '50% 50% 0 0' })}
        </>
      );
      break;
    case 'carrom':
      art = (
        <>
          {B({ inset: 10, border: `4px solid ${line}`, borderRadius: 10 })}
          {[['18px', '18px'], ['18px', 'auto'], ['auto', '18px'], ['auto', 'auto']].map(([t, l], i) =>
            B({ top: t === 'auto' ? undefined : t, bottom: t === 'auto' ? 18 : undefined, left: l === 'auto' ? undefined : l, right: l === 'auto' ? 18 : undefined, width: 20, height: 20, borderRadius: '50%', background: fill, border: `2px solid ${line}` }, `p${i}`),
          )}
          {B({ left: 46, right: 46, top: 34, height: 8, borderTop: `1.5px solid ${line}`, borderBottom: `1.5px solid ${line}` })}
          {B({ left: 46, right: 46, bottom: 34, height: 8, borderTop: `1.5px solid ${line}`, borderBottom: `1.5px solid ${line}` })}
          {B({ top: '50%', left: '62%', width: 64, height: 64, borderRadius: '50%', border: `2px solid ${line}`, transform: 'translate(-50%,-50%)' })}
          {B({ top: '50%', left: '62%', width: 30, height: 30, borderRadius: '50%', border: `2px solid ${line}`, transform: 'translate(-50%,-50%)' })}
          {[[40, 40], [48, 62], [76, 38], [82, 60]].map(([x, y], i) => B({ left: `${x}%`, top: `${y}%`, width: 11, height: 11, borderRadius: '50%', border: `2px solid ${line}`, background: soft }, `c${i}`))}
        </>
      );
      break;
    case 'chess':
      art = (
        <>
          {B({ left: '38%', right: '-12%', top: '34%', bottom: '-8%', backgroundImage: `conic-gradient(${c(0.24)} 25%, transparent 0 50%, ${c(0.24)} 0 75%, transparent 0)`, backgroundSize: '30px 30px', transform: 'skewX(-32deg)', border: `2px solid ${line}`, borderRadius: 4 })}
          {B({ left: '6%', top: '10%', width: '26%', height: '80%', backgroundImage: `conic-gradient(${c(0.08)} 25%, transparent 0 50%, ${c(0.08)} 0 75%, transparent 0)`, backgroundSize: '18px 18px' })}
        </>
      );
      break;
    case 'volleyball':
      art = (
        <>
          {B({ inset: 0, backgroundImage: `radial-gradient(${soft} 1.2px, transparent 1.6px)`, backgroundSize: '9px 9px' })}
          {B({ inset: '16px 12px', border: `2px solid ${line}` })}
          {B({ top: 16, bottom: 16, left: '38%', borderLeft: `2px dashed ${line}` })}
          {B({ top: 16, bottom: 16, left: '74%', borderLeft: `2px dashed ${line}` })}
          {B({ top: 0, bottom: 6, left: 'calc(56% - 14px)', width: 28, ...mesh(6), borderTop: `5px solid ${line}` })}
          {B({ top: 0, bottom: 6, left: 'calc(56% - 18px)', borderLeft: `3px solid ${line}` })}
          {B({ top: 0, bottom: 6, left: 'calc(56% + 15px)', borderLeft: `3px solid ${line}` })}
        </>
      );
      break;
    case 'tugofwar':
      art = (
        <>
          {B({ left: 0, right: 0, bottom: 0, height: '30%', background: soft })}
          {B({ left: '-5%', right: '-5%', top: 'calc(50% - 9px)', height: 18, borderRadius: 9, backgroundImage: `repeating-linear-gradient(60deg, ${line} 0 5px, ${fill} 5px 10px)`, transform: 'rotate(-4deg)' })}
          {B({ left: '60%', top: 'calc(50% - 28px)', width: 8, height: 50, background: line, borderRadius: 2, transform: 'rotate(-4deg)' })}
          {B({ top: 10, bottom: 10, left: '42%', borderLeft: `2px dashed ${line}` })}
          {B({ top: 10, bottom: 10, left: '78%', borderLeft: `2px dashed ${line}` })}
        </>
      );
      break;
    case 'basketball':
      art = (
        <>
          {B({ inset: 0, backgroundImage: `repeating-linear-gradient(0deg, ${soft} 0 1px, transparent 1px 15px), repeating-linear-gradient(90deg, transparent 0 70px, ${soft} 70px 71px)` })}
          {B({ top: 12, bottom: 12, right: 12, borderRight: `2px solid ${line}` })}
          {B({ right: 12, top: '32%', bottom: '32%', width: 74, background: fill, border: `2px solid ${line}`, borderRight: 'none' })}
          {B({ right: 86, top: '50%', width: 52, height: 52, borderRadius: '50%', border: `2px solid ${line}`, transform: 'translate(50%,-50%)' })}
          {B({ right: 12, top: '50%', width: 300, height: 300, borderRadius: '50%', border: `2px solid ${line}`, transform: 'translate(50%,-50%)' })}
          {B({ right: 26, top: '50%', width: 14, height: 14, borderRadius: '50%', border: `2.5px solid ${line}`, transform: 'translate(50%,-50%)' })}
        </>
      );
      break;
    case 'throwball':
      art = (
        <>
          {B({ inset: '14px 12px', border: `2px solid ${line}` })}
          {B({ top: 14, bottom: 14, left: '30%', borderLeft: `2px solid ${line}` })}
          {B({ top: 14, bottom: 14, left: '82%', borderLeft: `2px solid ${line}` })}
          {B({ top: 2, bottom: 8, left: 'calc(56% - 10px)', width: 20, ...mesh(5), borderTop: `4px solid ${line}` })}
          {B({ left: '36%', top: '22%', width: '40%', height: 90, borderTop: `2.5px dashed ${line}`, borderRadius: '50% 50% 0 0' })}
          {B({ left: 'calc(76% - 7px)', top: 'calc(22% + 30px)', width: 14, height: 14, borderRadius: '50%', background: line })}
        </>
      );
      break;
    case 'foosball':
      art = (
        <>
          {B({ inset: 0, backgroundImage: `repeating-linear-gradient(90deg, ${soft} 0 26px, transparent 26px 52px)` })}
          {B({ inset: '14px 10px', border: `2px solid ${line}`, borderRadius: 4 })}
          {B({ left: 10, top: '36%', bottom: '36%', width: 8, border: `2px solid ${line}`, borderLeft: 'none' })}
          {B({ right: 10, top: '36%', bottom: '36%', width: 8, border: `2px solid ${line}`, borderRight: 'none' })}
          {[18, 30, 44, 58, 72, 86].map((x, i) =>
            B({ left: `${x}%`, top: -4, bottom: -4, width: 2, background: line }, `r${i}`, (
              <div className="absolute left-1/2 -translate-x-1/2" style={{ top: `${18 + (i % 2) * 14}%`, bottom: `${18 + ((i + 1) % 2) * 14}%`, width: 10, backgroundImage: `repeating-linear-gradient(180deg, ${line} 0 12px, transparent 12px ${i % 3 === 0 ? 42 : 30}px)`, borderRadius: 3 }} />
            )),
          )}
        </>
      );
      break;
    case 'esports':
      art = (
        <>
          {B({ inset: 0, backgroundImage: `repeating-linear-gradient(0deg, ${soft} 0 2px, transparent 2px 5px)` })}
          {B({ inset: 0, backgroundImage: `linear-gradient(${soft} 1px, transparent 1px), linear-gradient(90deg, ${soft} 1px, transparent 1px)`, backgroundSize: '16px 16px' })}
          {/* d-pad */}
          {B({ left: '50%', top: '50%', width: 54, height: 18, background: fill, border: `2px solid ${line}`, borderRadius: 4, transform: 'translate(-50%,-50%)' })}
          {B({ left: '50%', top: '50%', width: 18, height: 54, background: fill, border: `2px solid ${line}`, borderRadius: 4, transform: 'translate(-50%,-50%)' })}
          {/* face buttons */}
          {[[0, -16], [16, 0], [0, 16], [-16, 0]].map(([dx, dy], i) => B({ left: `calc(76% + ${dx}px)`, top: `calc(56% + ${dy}px)`, width: 14, height: 14, borderRadius: '50%', border: `2px solid ${line}`, background: i === 1 ? line : soft, transform: 'translate(-50%,-50%)' }, `b${i}`))}
          {[[20, 30], [24, 30], [20, 34], [86, 18], [90, 22]].map(([x, y], i) => B({ left: `${x}%`, top: `${y}%`, width: 6, height: 6, background: line }, `px${i}`))}
        </>
      );
      break;
    default:
      art = B({ inset: 12, border: `2px solid ${line}`, borderRadius: 8 });
  }
  return <div className={cx('pointer-events-none absolute inset-0 overflow-hidden', className)} aria-hidden>{art}</div>;
}
