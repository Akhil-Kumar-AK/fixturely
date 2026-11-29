export const INK = '#141414';

export const isHex = (s: string) => /^#([0-9a-f]{6})$/i.test(s);

export function normalizeHex(s: string): string | null {
  let v = s.trim().replace(/^#?/, '#');
  if (/^#[0-9a-f]{3}$/i.test(v)) v = '#' + v.slice(1).split('').map((c) => c + c).join('');
  return isHex(v) ? v.toLowerCase() : null;
}

export function rgb(hex: string): [number, number, number] {
  const h = normalizeHex(hex) ?? '#000000';
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

export function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** Ink to print on a coloured surface: white when it reads better, otherwise dark ink. */
export const inkOn = (bg: string) => (contrast(bg, '#ffffff') >= contrast(bg, INK) ? '#ffffff' : INK);

export const alpha = (hex: string, a: number) => {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};

/** Darken a colour until dark text-on-light contrast reaches `min` (for coloured text on white). */
export function readableOnLight(hex: string, min = 4.5) {
  let [r, g, b] = rgb(hex);
  for (let i = 0; i < 20 && contrast(toHex(r, g, b), '#ffffff') < min; i++) {
    r *= 0.88; g *= 0.88; b *= 0.88;
  }
  return toHex(r, g, b);
}
const toHex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Deterministic crest gradient from a name. Saturation/lightness keep white initials legible. */
export function crestGradient(name: string) {
  const h = hash(name.trim().toLowerCase() || '?');
  const hue = h % 360;
  const hue2 = (hue + 28 + ((h >> 9) % 40)) % 360;
  const c1 = `hsl(${hue} 62% 38%)`;
  const c2 = `hsl(${hue2} 70% 30%)`;
  return { c1, c2, css: `linear-gradient(135deg, ${c1}, ${c2})` };
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const PRESETS = ['#c2410c', '#1f6feb', '#0f8b6c', '#7c3aed', '#d9480f', '#c2185b', '#0e7490', '#141414', '#f5b700', '#2b8a3e'];
