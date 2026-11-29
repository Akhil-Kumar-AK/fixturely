import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type KeyboardEvent } from 'react';
import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Minus, Plus, X, AlertTriangle, Info } from 'lucide-react';
import { crestGradient, initials, normalizeHex, inkOn } from '../lib/theme';
import { parseISO, toISO, fromMin } from '../lib/tournament';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/* ------------------------------------------------------------ popover */

function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
    };
  }, [open]);
  return { open, setOpen, ref };
}

/** Keeps a floating panel inside the viewport horizontally. */
function Panel({ children, className, width }: { children: ReactNode; className?: string; width?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth;
    if (r.right > vw - 8) setShift(Math.min(r.left - 8, r.right - vw + 8));
  }, []);
  return (
    <div
      ref={ref}
      style={{ transform: `translateX(${-shift}px)`, width }}
      className={cx('pop-in absolute left-0 top-full z-50 mt-2 rounded-2xl border border-line bg-white p-1.5 shadow-lift', className)}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------ dropdown */

export type Option<T extends string = string> = { value: T; label: string; hint?: string; icon?: ReactNode; disabled?: boolean };

export function Dropdown<T extends string>({
  value, options, onChange, placeholder = 'Select…', label, className, icon, ariaLabel, buttonClass,
}: {
  value: T | '' | undefined;
  options: Option<T>[];
  onChange: (v: T) => void;
  placeholder?: string;
  label?: string;
  className?: string;
  icon?: ReactNode;
  ariaLabel?: string;
  buttonClass?: string;
}) {
  const { open, setOpen, ref } = usePopover();
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const id = useId();
  const current = options.find((o) => o.value === value);

  useEffect(() => {
    if (open) {
      const i = Math.max(0, options.findIndex((o) => o.value === value));
      setActive(i);
      requestAnimationFrame(() => listRef.current?.children[i]?.scrollIntoView({ block: 'nearest' }));
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const move = (d: number) => {
    let i = active;
    for (let k = 0; k < options.length; k++) {
      i = (i + d + options.length) % options.length;
      if (!options[i].disabled) break;
    }
    setActive(i);
    listRef.current?.children[i]?.scrollIntoView({ block: 'nearest' });
  };
  const onKey = (e: KeyboardEvent) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setOpen(true); return; }
    if (!open) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const o = options[active];
      if (o && !o.disabled) { onChange(o.value); setOpen(false); }
    } else if (e.key === 'Escape' || e.key === 'Tab') setOpen(false);
  };

  return (
    <div ref={ref} className={cx('relative', className)}>
      {label && <span className="ctl-label" id={`${id}-l`}>{label}</span>}
      <button
        type="button"
        className={cx('ctl flex w-full items-center gap-2 text-left', buttonClass)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={label ? `${id}-l` : undefined}
        aria-label={label ? undefined : ariaLabel}
        onClick={() => setOpen(!open)}
        onKeyDown={onKey}
      >
        {current?.icon ?? icon}
        <span className={cx('flex-1 truncate', !current && 'text-muted')}>{current?.label ?? placeholder}</span>
        <ChevronDown size={16} className={cx('shrink-0 text-muted transition', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <Panel className="min-w-full">
          <ul ref={listRef} role="listbox" className="max-h-64 overflow-auto" aria-activedescendant={`${id}-${active}`}>
            {options.length === 0 && <li className="px-3 py-2 text-sm text-muted">Nothing to choose yet</li>}
            {options.map((o, i) => (
              <li
                key={o.value}
                id={`${id}-${i}`}
                role="option"
                aria-selected={o.value === value}
                aria-disabled={o.disabled}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => { if (!o.disabled) { onChange(o.value); setOpen(false); } }}
                className={cx(
                  'flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-[14px]',
                  i === active && 'bg-paper',
                  o.disabled && 'cursor-not-allowed opacity-40',
                )}
              >
                {o.icon}
                <span className="flex-1 truncate">{o.label}</span>
                {o.hint && <span className="text-xs text-muted">{o.hint}</span>}
                {o.value === value && <Check size={15} className="text-[color:var(--brand-text)]" aria-hidden />}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ date picker */

const WD = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
export const fmtDate = (iso?: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  iso ? parseISO(iso).toLocaleDateString(undefined, opts) : '';

export function DatePicker({ value, onChange, label, min, max, className }: { value?: string; onChange: (v: string) => void; label?: string; min?: string; max?: string; className?: string }) {
  const { open, setOpen, ref } = usePopover();
  const id = useId();
  const base = value ? parseISO(value) : new Date();
  const [view, setView] = useState({ y: base.getFullYear(), m: base.getMonth() });
  const [focus, setFocus] = useState(value ?? toISO(new Date()));
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      const d = value ? parseISO(value) : new Date();
      setView({ y: d.getFullYear(), m: d.getMonth() });
      setFocus(value ?? toISO(d));
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (open) (gridRef.current?.querySelector(`[data-iso="${focus}"]`) as HTMLButtonElement | null)?.focus();
  }, [focus, open, view]);

  const first = new Date(view.y, view.m, 1);
  const lead = (first.getDay() + 6) % 7;
  const daysIn = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => toISO(new Date(view.y, view.m, i + 1)))];
  const shiftMonth = (d: number) => setView((v) => { const n = new Date(v.y, v.m + d, 1); return { y: n.getFullYear(), m: n.getMonth() }; });
  const out = (iso: string) => (min && iso < min) || (max && iso > max);
  const today = toISO(new Date());

  const onGridKey = (e: KeyboardEvent) => {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (step[e.key] !== undefined) {
      e.preventDefault();
      const d = parseISO(focus);
      d.setDate(d.getDate() + step[e.key]);
      const iso = toISO(d);
      setFocus(iso);
      setView({ y: d.getFullYear(), m: d.getMonth() });
    } else if (e.key === 'Escape') setOpen(false);
  };

  return (
    <div ref={ref} className={cx('relative', className)}>
      {label && <span className="ctl-label" id={`${id}-l`}>{label}</span>}
      <button type="button" className="ctl flex w-full items-center gap-2 text-left" aria-haspopup="dialog" aria-expanded={open} aria-labelledby={label ? `${id}-l` : undefined} aria-label={label ? undefined : 'Choose date'} onClick={() => setOpen(!open)}>
        <Calendar size={16} className="text-muted" aria-hidden />
        <span className={cx('flex-1 truncate', !value && 'text-muted')}>{value ? fmtDate(value, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : 'Pick a date'}</span>
        <ChevronDown size={16} className="text-muted" aria-hidden />
      </button>
      {open && (
        <Panel width={296} className="p-3">
          <div role="dialog" aria-label="Calendar">
            <div className="mb-2 flex items-center justify-between">
              <button type="button" className="icon-btn" aria-label="Previous month" onClick={() => shiftMonth(-1)}><ChevronLeft size={18} /></button>
              <div className="font-display text-sm font-bold">{first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</div>
              <button type="button" className="icon-btn" aria-label="Next month" onClick={() => shiftMonth(1)}><ChevronRight size={18} /></button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-muted">{WD.map((w) => <div key={w}>{w}</div>)}</div>
            <div ref={gridRef} role="grid" className="mt-1 grid grid-cols-7 gap-1" onKeyDown={onGridKey}>
              {cells.map((iso, i) =>
                iso ? (
                  <button
                    key={iso}
                    type="button"
                    data-iso={iso}
                    tabIndex={iso === focus ? 0 : -1}
                    disabled={!!out(iso)}
                    aria-pressed={iso === value}
                    aria-label={fmtDate(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                    onClick={() => { onChange(iso); setOpen(false); }}
                    className={cx(
                      'h-9 rounded-xl text-sm font-medium transition disabled:opacity-25',
                      iso === value ? 'bg-brand text-brand-ink' : 'hover:bg-paper',
                      iso === today && iso !== value && 'ring-1 ring-inset ring-line font-bold',
                    )}
                  >
                    {parseISO(iso).getDate()}
                  </button>
                ) : <div key={`x${i}`} />,
              )}
            </div>
          </div>
        </Panel>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ time picker (15-min steps) */

const TIMES: Option[] = Array.from({ length: (23 - 6) * 4 }, (_, i) => {
  const t = fromMin(6 * 60 + i * 15);
  return { value: t, label: t };
});
export function TimePicker({ value, onChange, label, className }: { value?: string; onChange: (v: string) => void; label?: string; className?: string }) {
  return (
    <Dropdown
      label={label}
      ariaLabel="Choose time"
      className={className}
      value={value ?? ''}
      options={TIMES}
      onChange={onChange}
      placeholder="--:--"
      icon={<Clock size={16} className="text-muted" aria-hidden />}
      buttonClass="font-mono"
    />
  );
}

/* ------------------------------------------------------------ stepper */

export function Stepper({ value, onChange, min = 0, max = 99, step = 1, label: shown, srLabel, format, size = 'md' }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; label?: string; srLabel?: string; format?: (v: number) => string; size?: 'sm' | 'md' }) {
  const label = shown ?? srLabel;
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 100) / 100));
  const h = size === 'sm' ? 'h-10' : 'h-11';
  return (
    <div>
      {shown && <span className="ctl-label">{shown}</span>}
      <div className={cx('inline-flex items-center rounded-ctl border border-line bg-white', h)} role="group" aria-label={label}>
        <button type="button" className={cx('grid w-11 place-items-center rounded-l-ctl text-ink/70 hover:bg-paper disabled:opacity-30', h)} aria-label={`Decrease ${label ?? ''}`} disabled={value <= min} onClick={() => onChange(clamp(value - step))}><Minus size={16} /></button>
        <output className="min-w-[3rem] px-1 text-center font-mono text-[15px] font-bold" aria-live="polite">{format ? format(value) : value}</output>
        <button type="button" className={cx('grid w-11 place-items-center rounded-r-ctl text-ink/70 hover:bg-paper disabled:opacity-30', h)} aria-label={`Increase ${label ?? ''}`} disabled={value >= max} onClick={() => onChange(clamp(value + step))}><Plus size={16} /></button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ hex colour input */

export function HexColorInput({ value, onChange, label }: { value: string; onChange: (v: string) => void; label?: string }) {
  const [text, setText] = useState(value);
  const id = useId();
  useEffect(() => setText(value), [value]);
  const valid = normalizeHex(text);
  return (
    <div>
      {label && <label htmlFor={id} className="ctl-label">{label}</label>}
      <div className={cx('ctl flex items-center gap-2 px-2', !valid && 'border-red-400')}>
        <span className="h-7 w-7 shrink-0 rounded-lg border border-black/10" style={{ background: valid ?? value }} aria-hidden />
        <input
          id={id}
          className="w-full bg-transparent font-mono text-[15px] uppercase outline-none"
          value={text}
          maxLength={7}
          spellCheck={false}
          aria-invalid={!valid}
          onChange={(e) => {
            setText(e.target.value);
            const n = normalizeHex(e.target.value);
            if (n && n.length === 7 && e.target.value.replace('#', '').length === 6) onChange(n);
          }}
          onBlur={() => { const n = normalizeHex(text); if (n) onChange(n); else setText(value); }}
        />
      </div>
      {!valid && <p className="mt-1 text-xs font-medium text-red-700">Use a hex value like #C2410C</p>}
    </div>
  );
}

/* ------------------------------------------------------------ segmented */

export function Segmented<T extends string>({ value, options, onChange, ariaLabel, size = 'md', className }: { value: T; options: { value: T; label: string; icon?: ReactNode; count?: number }[]; onChange: (v: T) => void; ariaLabel: string; size?: 'sm' | 'md'; className?: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + options.length) % options.length;
    onChange(options[n].value);
    refs.current[n]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cx('inline-flex rounded-[14px] border border-line bg-paper p-1', className)}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onKeyDown={(e) => onKey(e, i)}
            onClick={() => onChange(o.value)}
            className={cx(
              'inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] px-3 font-semibold transition',
              size === 'sm' ? 'h-9 text-[13px]' : 'h-10 text-sm',
              on ? 'bg-white text-ink shadow-card' : 'text-muted hover:text-ink',
            )}
          >
            {o.icon}
            {o.label}
            {o.count !== undefined && <span className="rounded-full bg-black/5 px-1.5 font-mono text-[11px]">{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------ chip */

export function Chip({ children, tone = 'neutral', icon, className }: { children: ReactNode; tone?: 'neutral' | 'live' | 'done' | 'setup' | 'warn' | 'brand'; icon?: ReactNode; className?: string }) {
  const tones = {
    neutral: 'bg-paper text-ink/80 border border-line',
    live: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    done: 'bg-ink text-white',
    setup: 'bg-amber-50 text-amber-900 border border-amber-200',
    warn: 'bg-red-50 text-red-800 border border-red-200',
    brand: 'bg-brand text-brand-ink',
  };
  return <span className={cx('pill', tones[tone], className)}>{icon}{children}</span>;
}

export function StatusChip({ status }: { status: 'Setup' | 'Live' | 'Completed' }) {
  if (status === 'Live') return <Chip tone="live" icon={<span className="relative mr-0.5 inline-flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" /></span>}>Live</Chip>;
  if (status === 'Completed') return <Chip tone="done" icon={<Check size={12} aria-hidden />}>Completed</Chip>;
  return <Chip tone="setup">Setup</Chip>;
}

/* ------------------------------------------------------------ crest */

export function Crest({ name, size = 40, className, ring }: { name: string; size?: number; className?: string; ring?: boolean }) {
  const g = crestGradient(name);
  return (
    <span
      className={cx('inline-grid shrink-0 place-items-center font-display font-extrabold text-white', ring && 'ring-2 ring-white', className)}
      style={{ width: size, height: size, borderRadius: size * 0.32, background: g.css, fontSize: Math.max(10, size * 0.36), letterSpacing: '-0.02em' }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

export function TbdCrest({ size = 40 }: { size?: number }) {
  return <span className="inline-grid shrink-0 place-items-center border-2 border-dashed border-line font-mono text-[11px] text-muted" style={{ width: size, height: size, borderRadius: size * 0.32 }} aria-hidden>?</span>;
}

/* ------------------------------------------------------------ progress ring */

export function ProgressRing({ value, total, size = 64, color = 'var(--accent)', label, track = '#eee9de' }: { value: number; total: number; size?: number; color?: string; label?: string; track?: string }) {
  const stroke = 7;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = total ? value / total : 0;
  const [shown, setShown] = useState(0);
  useEffect(() => { const id = requestAnimationFrame(() => setShown(pct)); return () => cancelAnimationFrame(id); }, [pct]);
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={label ?? `${value} of ${total} played`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle className="ring-track" cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - shown)} />
      </svg>
      <span className="absolute font-mono font-bold leading-none" style={{ fontSize: Math.max(12, size * 0.14) }}>{value}<span className="opacity-50">/{total}</span></span>
    </div>
  );
}

/* ------------------------------------------------------------ text field */

export function TextField({ label, value, onChange, placeholder, error, maxLength = 60, autoFocus, className, onEnter, ariaLabel, type = 'text', icon }: { label?: string; value: string; onChange: (v: string) => void; placeholder?: string; error?: string; maxLength?: number; autoFocus?: boolean; className?: string; onEnter?: () => void; ariaLabel?: string; type?: 'text' | 'email' | 'password'; icon?: ReactNode }) {
  const id = useId();
  return (
    <div className={className}>
      {label && <label htmlFor={id} className="ctl-label">{label}</label>}
      <div className="relative">
      {icon && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden>{icon}</span>}
      <input
        id={id}
        type={type}
        autoComplete={type === 'password' ? 'current-password' : type === 'email' ? 'email' : undefined}
        className={cx('ctl w-full', icon ? 'pl-9' : '', error && 'border-red-400')}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        autoFocus={autoFocus}
        aria-label={label ? undefined : ariaLabel}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-e` : undefined}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && onEnter) { e.preventDefault(); onEnter(); } }}
      />
      </div>
      {error && <p id={`${id}-e`} className="mt-1 text-xs font-medium text-red-700">{error}</p>}
    </div>
  );
}

/* ------------------------------------------------------------ toggle */

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="inline-flex min-h-[44px] items-center gap-3 text-sm font-semibold">
      <span className={cx('relative h-6 w-11 rounded-full transition', checked ? 'bg-brand' : 'bg-[#d9d3c6]')}>
        <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </span>
      {label}
    </button>
  );
}

/* ------------------------------------------------------------ empty state & notice */

export function Empty({ icon, title, body, action }: { icon: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="card relative flex flex-col items-center overflow-hidden px-6 py-12 text-center">
      <div className="pat pat-dots" style={{ color: '#141414', opacity: 0.06 }} aria-hidden />
      <div className="relative mb-4">
        <div className="absolute inset-0 -m-3 rounded-[26px] border-2 border-dashed border-line" aria-hidden />
        <div className="relative grid h-16 w-16 rotate-[-6deg] place-items-center rounded-[20px] bg-[var(--accent)] text-[color:var(--accent-ink)] shadow-lift">{icon}</div>
      </div>
      <h3 className="relative text-xl font-extrabold">{title}</h3>
      {body && <p className="relative mt-1 max-w-md text-sm text-muted">{body}</p>}
      {action && <div className="relative mt-5">{action}</div>}
    </div>
  );
}

export function Notice({ children, tone = 'warn', onClose }: { children: ReactNode; tone?: 'warn' | 'info'; onClose?: () => void }) {
  return (
    <div role="status" className={cx('flex items-start gap-2 rounded-2xl border px-3.5 py-2.5 text-sm', tone === 'warn' ? 'border-amber-300 bg-amber-50 text-amber-950' : 'border-sky-200 bg-sky-50 text-sky-950')}>
      {tone === 'warn' ? <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden /> : <Info size={16} className="mt-0.5 shrink-0" aria-hidden />}
      <div className="flex-1">{children}</div>
      {onClose && <button type="button" className="-m-1 grid h-8 w-8 place-items-center rounded-lg hover:bg-black/5" aria-label="Dismiss" onClick={onClose}><X size={14} /></button>}
    </div>
  );
}

/* ------------------------------------------------------------ dialog */

export function Dialog({ open, title, children, onClose, actions }: { open: boolean; title: string; children: ReactNode; onClose: () => void; actions: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('button, [href], input')?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus(); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-ink/40 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className="pop-in w-full max-w-md rounded-card bg-white p-6 shadow-lift">
        <h2 className="text-xl font-bold">{title}</h2>
        <div className="mt-2 text-sm text-muted">{children}</div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">{actions}</div>
      </div>
    </div>
  );
}

/** Small swatch button used in colour pickers. */
export function Swatch({ color, selected, onClick }: { color: string; selected: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={`Use ${color}`} aria-pressed={selected} className={cx('grid h-10 w-10 place-items-center rounded-xl border border-black/10 transition hover:-translate-y-0.5', selected && 'ring-2 ring-ink ring-offset-2')} style={{ background: color }}>
      {selected && <Check size={16} color={inkOn(color)} aria-hidden />}
    </button>
  );
}
