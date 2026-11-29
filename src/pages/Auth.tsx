import { useState, type FormEvent } from 'react';
import { ArrowRight, Lock, Mail, Trophy } from 'lucide-react';
import { supabase } from '../lib/cloud';
import { GAMES } from '../lib/games';
import { IconOrb } from '../components/game-ui';
import { Segmented, TextField } from '../components/ui';

/** Email + password sign in / sign up. Shown for any page when nobody is signed in. */
export function AuthPage({ slug }: { slug?: string }) {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg({ tone: 'err', text: 'Enter a valid email address.' });
    if (password.length < 8) return setMsg({ tone: 'err', text: 'Passwords need at least 8 characters.' });
    setBusy(true);
    setMsg(null);
    const { data, error } = mode === 'in'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.href } });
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
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-[#0d0f14] p-10 text-white lg:flex lg:flex-col">
        <div className="absolute inset-0" style={{ background: 'radial-gradient(80% 60% at 30% 100%, rgba(228,87,46,.55), transparent 70%)' }} aria-hidden />
        <div className="pat pat-dots text-white opacity-[0.06]" aria-hidden />
        <div className="relative flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-ink"><Trophy size={20} aria-hidden /></span>
          <span className="font-display text-lg font-extrabold">Fixturely</span>
        </div>
        <h2 className="relative mt-auto text-[52px] font-extrabold leading-[0.92] tracking-[-0.04em]">Run your company<br />games day.</h2>
        <p className="relative mt-4 max-w-md text-white/70">Fixtures, scores, tables and podiums for every game, on one link for your whole event.</p>
        <div className="relative mt-8 flex flex-wrap gap-2" aria-hidden>
          {GAMES.map((g, i) => <span key={g.id} className="floaty" style={{ animationDelay: `${i * 0.3}s` }}><IconOrb game={g} size={40} invert /></span>)}
        </div>
      </aside>

      <main className="flex items-center justify-center px-4 py-10">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5" noValidate>
          <div>
            <div className="mb-6 flex items-center gap-2.5 lg:hidden">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink text-white"><Trophy size={20} aria-hidden /></span>
              <span className="font-display text-lg font-extrabold">Fixturely</span>
            </div>
            <h1 className="text-3xl font-extrabold">{mode === 'in' ? 'Welcome back' : 'Create your account'}</h1>
            <p className="mt-1 text-sm text-muted">
              {slug ? <>Sign in to open <b className="font-mono text-ink">/{slug}</b>.</> : mode === 'in' ? 'Sign in to manage your events.' : 'One account can run as many events as you like.'}
            </p>
          </div>
          <Segmented ariaLabel="Account" value={mode} onChange={(v) => { setMode(v); setMsg(null); }} options={[{ value: 'in', label: 'Sign in' }, { value: 'up', label: 'Create account' }]} />
          <TextField label="Work email" type="email" maxLength={120} value={email} onChange={setEmail} placeholder="you@company.com" autoFocus icon={<Mail size={16} />} onEnter={submit} />
          <TextField label="Password" type="password" maxLength={72} value={password} onChange={setPassword} placeholder="At least 8 characters" icon={<Lock size={16} />} onEnter={submit} />
          {msg && <p role={msg.tone === 'err' ? 'alert' : 'status'} className={msg.tone === 'err' ? 'rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-800 ring-1 ring-red-200' : 'rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200'}>{msg.text}</p>}
          <button type="submit" className="btn btn-primary w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Create account'}<ArrowRight size={16} aria-hidden /></button>
          {mode === 'in' && <button type="button" onClick={forgot} className="w-full text-center text-sm font-semibold text-muted hover:text-ink">Forgot password?</button>}
        </form>
      </main>
    </div>
  );
}
