import { useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Hand, Lock, Mail, User } from 'lucide-react';
import { supabase } from '../lib/cloud';
import { Segmented, TextField, cx } from '../components/ui';
import { BallPit, kickOff } from '../components/BallPit';

/** Email + password sign in / sign up over an interactive ball pit. */
export function AuthPage({ slug }: { slug?: string }) {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [flicks, setFlicks] = useState(0);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const card = useRef<HTMLDivElement>(null);

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (mode === 'up' && name.trim().length < 2) return setMsg({ tone: 'err', text: 'Tell us your name.' });
    if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg({ tone: 'err', text: 'Enter a valid email address.' });
    if (password.length < 8) return setMsg({ tone: 'err', text: 'Passwords need at least 8 characters.' });
    kickOff();
    setBusy(true);
    setMsg(null);
    const { data, error } = mode === 'in'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.href, data: { full_name: name.trim() } } });
    setBusy(false);
    if (error) return setMsg({ tone: 'err', text: error.message });
    if (mode === 'up' && !data.session) setMsg({ tone: 'ok', text: 'Check your inbox and confirm your email, then sign in here.' });
  };

  const forgot = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg({ tone: 'err', text: 'Enter your email first, then choose “Forgot password”.' });
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    setMsg(error ? { tone: 'err', text: error.message } : { tone: 'ok', text: 'If that email has an account, a reset link is on its way.' });
  };

  return (
    <div className="relative min-h-[100svh] overflow-hidden bg-[#0b0d12] text-white">
      {/* night pitch */}
      <div className="absolute inset-0" style={{ background: 'radial-gradient(90% 55% at 50% 100%, rgba(194,65,12,.55), transparent 70%), radial-gradient(60% 50% at 15% 0%, #1c2233, transparent 70%)' }} aria-hidden />
      <div className="pat pat-dots text-white opacity-[0.05]" style={{ backgroundSize: '28px 28px' }} aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] [perspective:600px]" aria-hidden>
        <div className="absolute bottom-[-35%] left-1/2 h-[170%] w-[160%] origin-bottom" style={{ transform: 'translateX(-50%) rotateX(62deg)' }}>
          <div className="absolute inset-[6%] rounded-sm border-2 border-white/15" />
          <div className="absolute inset-y-[6%] left-1/2 w-0.5 bg-white/15" />
          <div className="absolute left-1/2 top-1/2 h-[30%] w-[18%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-white/15" />
        </div>
      </div>
      {/* floodlight */}
      <div className="pointer-events-none absolute -top-10 right-[12%] h-[120%] w-[60%] origin-top-right" style={{ background: 'conic-gradient(from 195deg at 100% 0%, transparent 0deg, rgba(255,255,255,.1) 10deg, transparent 24deg)', animation: 'beam-right 8s ease-in-out infinite alternate' }} aria-hidden />

      <BallPit obstacle={card} onFlick={() => setFlicks((n) => n + 1)} />

      {/* brand + headline (balls pass behind; clicks fall through) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 px-5 pt-5 sm:px-10 sm:pt-8">
        <div className="flex items-center gap-2.5">
          <img src="/favicon.svg" alt="" className="h-10 w-10 rounded-xl shadow-lift" />
          <span className="font-display text-lg font-extrabold">Fixturely</span>
        </div>
        <h1 className="mt-8 max-w-[560px] text-[40px] font-extrabold leading-[0.9] tracking-[-0.04em] [text-shadow:0_4px_30px_rgba(0,0,0,.6)] sm:mt-14 sm:text-[72px]">
          Kick off<br />your games <span className="text-outline text-orange-400">day.</span>
        </h1>
        <p className="mt-4 hidden max-w-md text-white/70 sm:block">Fixtures, scores, tables and podiums for every game, on one link for your whole event.</p>
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold ring-1 ring-white/15 backdrop-blur">
          <Hand size={14} className="animate-bounce" aria-hidden />Grab a ball and flick it
        </div>
      </div>

      {/* sign-in card */}
      <div className="pointer-events-none relative z-20 flex min-h-[100svh] items-end justify-center px-4 pb-5 pt-[236px] sm:pt-[380px] lg:absolute lg:inset-y-0 lg:right-[7vw] lg:items-center lg:p-0">
        <div ref={card} className="pointer-events-auto w-full max-w-[400px] overflow-hidden rounded-[28px] bg-white text-ink shadow-[0_30px_80px_-20px_rgba(0,0,0,.7)]">
          {/* scoreboard strip */}
          <div className="flex items-center justify-between bg-[#121317] px-5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white">
            <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />Organiser entry</span>
            <span key={flicks} className={cx('rounded-md bg-white/10 px-2 py-0.5', flicks > 0 && 'pop-in text-amber-300')}>Flicks {String(flicks).padStart(2, '0')}</span>
          </div>
          <form onSubmit={submit} className="space-y-4 p-5 sm:p-6" noValidate>
            <div>
              <h2 className="text-[26px] font-extrabold leading-tight">{mode === 'in' ? 'Welcome back' : 'Create your account'}</h2>
              <p className="mt-1 text-sm text-muted">
                {slug ? <>Sign in to open <b className="font-mono text-ink">/{slug}</b>.</> : mode === 'in' ? 'Sign in to manage your events.' : 'One account can run as many events as you like.'}
              </p>
            </div>
            <Segmented ariaLabel="Account" value={mode} onChange={(v) => { setMode(v); setMsg(null); }} options={[{ value: 'in', label: 'Sign in' }, { value: 'up', label: 'Create account' }]} />
            {mode === 'up' && <TextField label="Your name" maxLength={60} value={name} onChange={setName} placeholder="e.g. Priya Sharma" icon={<User size={16} />} onEnter={submit} />}
            <TextField label="Work email" type="email" maxLength={120} value={email} onChange={setEmail} placeholder="you@company.com" icon={<Mail size={16} />} onEnter={submit} />
            <TextField label="Password" type="password" maxLength={72} value={password} onChange={setPassword} placeholder="At least 8 characters" icon={<Lock size={16} />} onEnter={submit} />
            {msg && <p role={msg.tone === 'err' ? 'alert' : 'status'} className={msg.tone === 'err' ? 'rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-800 ring-1 ring-red-200' : 'rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200'}>{msg.text}</p>}
            <button type="submit" className="btn btn-primary shine w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'in' ? 'Kick off · Sign in' : 'Create account'}<ArrowRight size={16} aria-hidden /></button>
            {mode === 'in' && <button type="button" onClick={forgot} className="w-full text-center text-sm font-semibold text-muted hover:text-ink">Forgot password?</button>}
          </form>
        </div>
      </div>
    </div>
  );
}
