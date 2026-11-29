import { useRef, useState, type ChangeEvent } from 'react';
import { ArrowLeft, ArrowRight, Building2, CalendarRange, Check, Palette, Trophy, Upload, Users, User, X, FileUp, Plus } from 'lucide-react';
import { exportState, useStore, validateImport } from '../lib/store';
import type { AppState, Brand } from '../lib/types';
import { GAMES } from '../lib/games';
import { daySpan, toISO } from '../lib/tournament';
import { PRESETS, inkOn, alpha, readableOnLight } from '../lib/theme';
import { Chip, Crest, DatePicker, HexColorInput, Swatch, TextField, cx } from '../components/ui';
import { IconOrb, Pattern } from '../components/game-ui';
import { Object3D } from '../components/Object3D';
import { navigate } from '../lib/router';

const STEPS = [
  { label: 'Company', icon: Building2 },
  { label: 'Event', icon: CalendarRange },
  { label: 'Games', icon: Trophy },
  { label: 'Brand', icon: Palette },
];

/** Downscale raster logos so they fit comfortably in localStorage. SVGs are kept as-is. */
function readLogo(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.onload = () => {
      const url = reader.result as string;
      if (file.type === 'image/svg+xml') return resolve(url);
      const img = new Image();
      img.onload = () => {
        const max = 256;
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('That image could not be opened.'));
      img.src = url;
    };
    reader.readAsDataURL(file);
  });
}

type Props = {
  editing?: boolean;
  /** Create mode: persist the finished setup (e.g. to Supabase). Throw to show an error. */
  onCreate?: (state: AppState) => Promise<void>;
  /** Create mode: an imported export file. */
  onImportFile?: (state: AppState) => Promise<void>;
  startStep?: number;
  notice?: string;
};

export function Onboarding({ editing, onCreate, onImportFile, startStep = 0, notice }: Props) {
  const store = useStore();
  const [step, setStep] = useState(startStep);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const [b, setB] = useState<Brand>(store.brand);
  const [games, setGames] = useState<string[]>(store.games);
  const [touched, setTouched] = useState(false);
  const [logoErr, setLogoErr] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const set = (p: Partial<Brand>) => setB((x) => ({ ...x, ...p }));

  const errors: Record<number, string[]> = {
    0: b.company.trim() ? [] : ['company'],
    1: [...(b.event.trim() ? [] : ['event']), ...(b.end < b.start ? ['dates'] : []), ...(b.end < toISO(new Date()) ? ['past'] : [])],
    2: games.length ? [] : ['games'],
    3: [],
  };
  const canNext = errors[step].length === 0;
  const days = b.end >= b.start ? daySpan(b.start, b.end) : 0;

  const next = () => {
    setTouched(true);
    if (!canNext) return;
    setTouched(false);
    if (step < 3) setStep(step + 1);
    else finish();
  };

  const finish = async () => {
    store.completeSetup({ ...b, company: b.company.trim(), event: b.event.trim() }, games);
    if (editing || !onCreate) return navigate({ page: 'overview' });
    setBusy(true);
    setFailure('');
    try {
      await onCreate(exportState());
    } catch (err) {
      setFailure((err as Error).message || 'Could not save the event. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const onLogo = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) return setLogoErr('Choose an image file (PNG, JPG, SVG or WebP).');
    if (f.size > 4 * 1024 * 1024) return setLogoErr('That file is over 4 MB. Try a smaller logo.');
    try {
      setLogoErr('');
      set({ logo: await readLogo(f) });
    } catch (err) {
      setLogoErr((err as Error).message);
    }
  };

  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const data = validateImport(JSON.parse(await f.text()));
      if (!data) throw new Error();
      if (onImportFile) {
        setBusy(true);
        await onImportFile(data);
      } else {
        store.importState(data);
        navigate({ page: 'overview' });
      }
    } catch (err) {
      setFailure(err instanceof SyntaxError || !(err as Error).message ? 'That file is not a Fixturely event export.' : (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const toggleGame = (id: string) => setGames((g) => (g.includes(id) ? g.filter((x) => x !== id) : [...g, id]));

  const ink = inkOn(b.primary);
  const picked = GAMES.filter((g) => games.includes(g.id));
  const steps = (
    <ol className="grid grid-cols-4 gap-2" aria-label="Setup progress">
      {STEPS.map((s, i) => {
        const Icon = s.icon;
        const state = i < step ? 'done' : i === step ? 'now' : 'todo';
        return (
          <li key={s.label} aria-current={state === 'now' ? 'step' : undefined}>
            <button type="button" disabled={i > step && !editing} onClick={() => (i <= step || editing) && setStep(i)} className="group w-full text-left disabled:cursor-default">
              <div className="h-1.5 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full transition-all duration-500" style={{ width: state === 'todo' ? '0%' : '100%', background: b.primary }} />
              </div>
              <div className={cx('mt-2 flex items-center gap-1.5 text-xs font-semibold sm:text-sm', state === 'todo' ? 'text-muted' : 'text-ink')}>
                {state === 'done' ? <Check size={14} aria-hidden /> : <Icon size={14} aria-hidden />}
                <span className="truncate">{s.label}</span>
              </div>
            </button>
          </li>
        );
      })}
    </ol>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[minmax(320px,420px)_1fr]">
      {/* ---------- brand panel ---------- */}
      <aside className="relative isolate hidden overflow-hidden p-8 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col" style={{ background: b.primary, color: ink }}>
        <Pattern kind="stripes" opacity={0.1} />
        <div className="noise-glow absolute inset-0" aria-hidden />
        <div className="absolute -bottom-32 -left-24 h-80 w-80 rounded-full opacity-25" style={{ background: b.secondary }} aria-hidden />
        <div className="absolute -right-16 top-24 h-48 w-48 rounded-full border-[22px] opacity-15" style={{ borderColor: 'currentColor' }} aria-hidden />
        <div className="relative flex items-center gap-2.5">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-ink shadow-lift"><Trophy size={22} aria-hidden /></span>
          <div>
            <div className="font-display text-lg font-extrabold leading-tight tracking-tight">Fixturely</div>
            <div className="text-xs opacity-80">{editing ? 'Event settings' : 'Corporate games, sorted'}</div>
          </div>
        </div>
        <h2 className="relative mt-10 text-[40px] font-extrabold leading-[0.95] tracking-[-0.03em]">{editing ? 'Tune your event.' : <>Let's set up<br />your games day.</>}</h2>
        <ol className="relative mt-8 space-y-1" aria-label="Setup steps">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const state = i < step ? 'done' : i === step ? 'now' : 'todo';
            return (
              <li key={s.label} className="relative">
                {i < STEPS.length - 1 && <span className="absolute left-[19px] top-10 h-[calc(100%-24px)] w-0.5 rounded-full" style={{ background: 'currentColor', opacity: i < step ? 0.6 : 0.2 }} aria-hidden />}
                <button type="button" disabled={i > step && !editing} onClick={() => (i <= step || editing) && setStep(i)} aria-current={state === 'now' ? 'step' : undefined} className={cx('flex w-full items-center gap-3 rounded-2xl py-2 pr-3 text-left transition disabled:cursor-default', state === 'now' && 'bg-black/10 pl-0')}>
                  <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 transition', state === 'todo' ? 'opacity-50' : '')} style={state === 'todo' ? { borderColor: 'currentColor' } : { background: '#fff', borderColor: '#fff', color: '#141414' }}>
                    {state === 'done' ? <Check size={17} aria-hidden /> : <Icon size={17} aria-hidden />}
                  </span>
                  <span>
                    <span className="block text-[11px] font-bold uppercase tracking-[0.16em] opacity-70">Step {i + 1}</span>
                    <span className="block font-display text-[17px] font-bold">{s.label}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="relative mt-auto">
          {picked.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {picked.slice(0, 8).map((g, i) => (
                <div key={g.id} className="floaty" style={{ animationDelay: `${i * 0.4}s` }}><IconOrb game={g} size={40} invert /></div>
              ))}
              {picked.length > 8 && <span className="grid h-10 w-10 place-items-center rounded-full bg-white/20 text-xs font-bold">+{picked.length - 8}</span>}
            </div>
          )}
          <div className="flex items-center gap-3 rounded-2xl bg-white/95 p-3 text-ink shadow-lift">
            {b.logo ? <img src={b.logo} alt="" className="h-10 w-10 rounded-xl object-contain" /> : <Crest name={b.company || 'Co'} size={40} />}
            <div className="min-w-0">
              <div className="truncate text-sm font-bold">{b.company || 'Your company'}</div>
              <div className="truncate text-xs text-muted">{b.event || 'Your event'}{days ? ` · ${days} ${days === 1 ? 'day' : 'days'}` : ''}</div>
            </div>
          </div>
        </div>
      </aside>

      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 py-6 sm:px-8 sm:py-10">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 lg:invisible">
          <span className="grid h-10 w-10 place-items-center rounded-xl text-white" style={{ background: b.primary, color: ink }}><Trophy size={20} aria-hidden /></span>
          <div>
            <div className="font-display text-lg font-extrabold leading-tight tracking-tight">Fixturely</div>
            <div className="text-xs text-muted">{editing ? 'Event settings' : 'Set up your company games'}</div>
          </div>
        </div>
        {editing ? (
          <button type="button" className="btn btn-ghost" onClick={() => navigate({ page: 'overview' })}><X size={16} aria-hidden />Cancel</button>
        ) : (
          <div className="flex gap-2">
            <a href="/" className="btn btn-ghost"><ArrowLeft size={16} aria-hidden /><span className="hidden sm:inline">My events</span></a>
            <button type="button" className="btn btn-ghost" onClick={() => importRef.current?.click()}><FileUp size={16} aria-hidden /><span className="hidden sm:inline">Import event</span></button>
            <input ref={importRef} type="file" accept="application/json" className="hidden" onChange={onImport} />
          </div>
        )}
      </div>
      {notice && <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 ring-1 ring-amber-200" role="status">{notice}</p>}
      {failure && <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800 ring-1 ring-red-200" role="alert">{failure}</p>}

      <div className="mb-5 lg:hidden">{steps}</div>

      <div className="card relative flex-1 overflow-hidden p-5 sm:p-8">
        <div className="absolute inset-x-0 top-0 h-1.5" style={{ background: `linear-gradient(90deg, ${b.primary}, ${b.secondary})` }} aria-hidden />
        {step === 0 && (
          <section className="pop-in space-y-5">
            <header>
              <h1 className="text-2xl font-extrabold sm:text-3xl">Who's hosting?</h1>
              <p className="mt-1 text-sm text-muted">Your name and logo appear across the app.</p>
            </header>
            <TextField label="Company name" value={b.company} onChange={(v) => set({ company: v })} placeholder="e.g. Northwind Labs" autoFocus error={touched && errors[0].length ? 'Enter your company name' : undefined} onEnter={next} />
            <div>
              <span className="ctl-label">Logo</span>
              <div className="flex flex-wrap items-center gap-4">
                <div className="grid h-24 w-24 place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-line bg-paper">
                  {b.logo ? <img src={b.logo} alt="Logo preview" className="h-full w-full object-contain p-2" /> : b.company.trim() ? <Crest name={b.company} size={56} /> : <Building2 className="text-muted" aria-hidden />}
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}><Upload size={16} aria-hidden />{b.logo ? 'Replace logo' : 'Upload logo'}</button>
                    {b.logo && <button type="button" className="btn btn-ghost" onClick={() => set({ logo: undefined })}><X size={16} aria-hidden />Remove</button>}
                  </div>
                  <p className="text-xs text-muted">PNG, JPG, SVG or WebP. Optional.</p>
                </div>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onLogo} aria-label="Upload logo" />
              </div>
              {logoErr && <p className="mt-2 text-xs font-medium text-red-700">{logoErr}</p>}
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="pop-in space-y-5">
            <header>
              <h1 className="text-2xl font-extrabold sm:text-3xl">The event</h1>
              <p className="mt-1 text-sm text-muted">Fixtures are scheduled inside these dates.</p>
            </header>
            <TextField label="Event name" value={b.event} onChange={(v) => set({ event: v })} placeholder="e.g. Sports Week 2026" autoFocus error={touched && errors[1].includes('event') ? 'Give the event a name' : undefined} onEnter={next} />
            <div className="grid gap-4 sm:grid-cols-2">
              <DatePicker label="Start date" value={b.start} onChange={(v) => set({ start: v, end: b.end < v ? v : b.end })} />
              <DatePicker label="End date" value={b.end} min={b.start} onChange={(v) => set({ end: v })} />
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-paper px-4 py-3">
              <CalendarRange size={18} className="text-muted" aria-hidden />
              <span className="text-sm">
                {days ? <><b className="font-mono">{days}</b> {days === 1 ? 'day' : 'days'} of play</> : <span className="text-red-700">End date must be on or after the start date</span>}
              </span>
            </div>
            {errors[1].includes('past') && <p className="text-sm font-medium text-red-700">The end date has passed. Pick dates from today onwards; the event link works until the end date.</p>}
            <p className="text-xs text-muted">Your event link stays open until the end date, then becomes read-only for export and is deleted after 7 days.</p>
          </section>
        )}

        {step === 2 && (
          <section className="pop-in space-y-4">
            <header className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h1 className="text-2xl font-extrabold sm:text-3xl">Pick the games</h1>
                <p className="mt-1 text-sm text-muted">Each game gets its own fixtures, table and podium.</p>
              </div>
              <Chip tone={games.length ? 'brand' : 'neutral'}>{games.length} selected</Chip>
            </header>
            {touched && !games.length && <p className="text-sm font-medium text-red-700">Choose at least one game.</p>}

            {/* line-up board: one slot per game, filled as you draft */}
            <div className="relative overflow-hidden rounded-[22px] bg-[#121317] p-3 text-white shadow-lift sm:p-3.5">
              <div className="pointer-events-none absolute -left-10 -top-16 h-40 w-40 rounded-full opacity-40 blur-3xl" style={{ background: b.primary }} aria-hidden />
              <div className="relative flex items-center gap-3">
                <div className="shrink-0 pl-1">
                  <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/50">Line-up</div>
                  <div className="font-display text-2xl font-extrabold leading-none">{games.length}<span className="text-base text-white/40">/{GAMES.length}</span></div>
                </div>
                <ul className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-1" aria-label="Selected games">
                  {GAMES.map((g) => {
                    const on = games.includes(g.id);
                    return (
                      <li key={g.id} className="shrink-0">
                        {on ? (
                          <button type="button" onClick={() => toggleGame(g.id)} className="group relative block rounded-full" aria-label={`Remove ${g.name}`} title={`Remove ${g.name}`}>
                            <span key={g.id + '-in'} className="block" style={{ animation: 'slot-in .4s cubic-bezier(.2,.8,.2,1.4)' }}><IconOrb game={g} size={34} /></span>
                            <span className="absolute inset-0 grid place-items-center rounded-full bg-black/60 opacity-0 transition group-hover:opacity-100"><X size={14} aria-hidden /></span>
                          </button>
                        ) : (
                          <span className="block h-[34px] w-[34px] rounded-full border-2 border-dashed border-white/15" aria-hidden />
                        )}
                      </li>
                    );
                  })}
                </ul>
                <div className="hidden shrink-0 gap-1 sm:flex">
                  <button type="button" onClick={() => setGames(GAMES.map((g) => g.id))} className="h-9 rounded-full bg-white/10 px-3 text-xs font-bold transition hover:bg-white/20">All</button>
                  <button type="button" onClick={() => setGames([])} disabled={!games.length} className="h-9 rounded-full px-3 text-xs font-bold text-white/70 transition hover:bg-white/10 disabled:opacity-30">Clear</button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {GAMES.map((g) => {
                const on = games.includes(g.id);
                const ink = inkOn(g.accent);
                return (
                  <button
                    key={g.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleGame(g.id)}
                    className={cx('group relative flex flex-col overflow-hidden rounded-[24px] bg-white text-left transition duration-200 hover:-translate-y-1', on ? 'shadow-lift' : 'shadow-card ring-1 ring-line')}
                    style={on ? { boxShadow: `0 0 0 2.5px ${g.accent}, 0 18px 30px -16px ${alpha(g.accent, 0.8)}` } : undefined}
                  >
                    {/* stage */}
                    <div
                      key={on ? 'on' : 'off'}
                      className="relative h-[96px] w-full overflow-hidden sm:h-[112px]"
                      style={{ background: on ? `radial-gradient(90% 90% at 50% 30%, ${alpha(g.accent, 0.7)}, ${g.accent})` : '#f4f1ea', color: on ? ink : g.accent, animation: on ? 'stage-flip .5s cubic-bezier(.2,.8,.2,1)' : undefined }}
                    >
                      <Pattern kind={g.pattern} opacity={on ? 0.1 : 0.07} />
                      <div className="absolute bottom-2 left-1/2 h-3 w-16 -translate-x-1/2 rounded-[50%] bg-black/25 blur-[3px]" aria-hidden />
                      <div className={cx('absolute inset-0 grid place-items-center transition duration-300', !on && 'opacity-50 grayscale group-hover:opacity-80 group-hover:grayscale-0')} aria-hidden>
                        <div className="scale-[.62] sm:scale-[.72]"><Object3D game={g} /></div>
                      </div>
                      <span className={cx('absolute left-2.5 top-2.5 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold', on ? 'bg-black/20 text-white' : 'bg-white text-muted ring-1 ring-line')}>{g.short}</span>
                      <span className={cx('absolute right-2.5 top-2.5 inline-flex h-7 min-w-7 items-center justify-center gap-1 rounded-full px-1.5 text-[11px] sm:px-2.5 font-bold transition', on ? 'bg-white text-ink shadow-card' : 'bg-white text-ink ring-1 ring-line group-hover:bg-ink group-hover:text-white')} aria-hidden>
                        {on ? <><Check size={12} /><span className="hidden sm:inline">In</span></> : <><Plus size={12} /><span className="hidden sm:inline">Add</span></>}
                      </span>
                    </div>
                    {/* body */}
                    <div className="flex flex-1 flex-col gap-1 p-3">
                      <div className="truncate font-display text-[15px] font-extrabold leading-tight sm:text-base">{g.name}</div>
                      <div className="truncate text-[11px] font-semibold italic" style={{ color: readableOnLight(g.accent) }}>{g.tag}</div>
                      <div className="mt-auto flex flex-wrap items-center gap-1 pt-1.5 text-[11px] font-semibold text-muted">
                        <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2 py-0.5">
                          {g.entry === 'individual' ? <User size={11} aria-hidden /> : <Users size={11} aria-hidden />}
                          {g.entry === 'both' ? 'Solo or teams' : g.entry === 'team' ? `Teams of ${g.squad}` : 'Solo'}
                        </span>
                        <span className="hidden rounded-full bg-paper px-2 py-0.5 min-[400px]:inline">{g.venue}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="pop-in grid gap-6 lg:grid-cols-[1fr_300px]">
            <div className="space-y-5">
              <header>
                <h1 className="text-2xl font-extrabold sm:text-3xl">Brand colours</h1>
                <p className="mt-1 text-sm text-muted">Text colour on buttons is picked automatically for contrast.</p>
              </header>
              {(['primary', 'secondary'] as const).map((key) => (
                <div key={key}>
                  <span className="ctl-label capitalize">{key}</span>
                  <div className="mb-2.5 flex flex-wrap gap-2">
                    {PRESETS.map((c) => <Swatch key={c} color={c} selected={b[key].toLowerCase() === c} onClick={() => set({ [key]: c })} />)}
                  </div>
                  <div className="max-w-[220px]"><HexColorInput value={b[key]} onChange={(v) => set({ [key]: v })} label={`${key === 'primary' ? 'Primary' : 'Secondary'} hex`} /></div>
                </div>
              ))}
            </div>
            <BrandPreview b={b} />
          </section>
        )}
      </div>

      <div className="sticky bottom-0 -mx-4 mt-4 flex items-center justify-between gap-3 bg-paper/90 px-4 py-3 backdrop-blur">
        <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)} disabled={step === 0}><ArrowLeft size={16} aria-hidden />Back</button>
        <span className="font-mono text-xs text-muted">Step {step + 1} of 4</span>
        <button type="button" className="btn btn-primary" style={{ background: b.primary, color: inkOn(b.primary) }} onClick={next} disabled={busy}>
          {busy ? 'Saving…' : step === 3 ? (editing ? 'Save changes' : 'Launch event') : 'Next'}
          {step === 3 ? <Check size={16} aria-hidden /> : <ArrowRight size={16} aria-hidden />}
        </button>
      </div>
    </div>
    </div>
  );
}

function BrandPreview({ b }: { b: Brand }) {
  return (
    <div aria-label="Live preview" className="overflow-hidden rounded-[22px] border border-line bg-paper">
      <div className="flex items-center gap-2 border-b border-line bg-white px-3 py-2.5">
        {b.logo ? <img src={b.logo} alt="" className="h-7 w-7 rounded-lg object-contain" /> : <Crest name={b.company || 'Co'} size={28} />}
        <div className="min-w-0">
          <div className="truncate text-[13px] font-bold">{b.company || 'Your company'}</div>
          <div className="truncate text-[11px] text-muted">{b.event || 'Your event'}</div>
        </div>
      </div>
      <div className="space-y-3 p-3">
        <div className="rounded-2xl bg-white p-3 shadow-card">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-display text-sm font-bold">Football</span>
            <span className="pill" style={{ background: alpha(b.secondary, 0.12), color: readableOnLight(b.secondary) }}>Live</span>
          </div>
          <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full w-3/5 rounded-full" style={{ background: b.primary }} /></div>
          <button type="button" tabIndex={-1} className="btn w-full" style={{ background: b.primary, color: inkOn(b.primary) }}>View details</button>
        </div>
        <div className="flex gap-2">
          <span className="pill" style={{ background: b.secondary, color: inkOn(b.secondary) }}>Secondary</span>
          <span className="pill border border-line bg-white" style={{ color: readableOnLight(b.primary) }}>Link text</span>
        </div>
      </div>
    </div>
  );
}
