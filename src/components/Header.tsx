import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { AlertTriangle, Check, CloudUpload, Copy, Download, Home, LayoutGrid, LogOut, MoreVertical, Settings2, Trash2, Upload } from 'lucide-react';
import { exportState, useStore, useSync, validateImport } from '../lib/store';
import { gameById } from '../lib/games';
import { go, href, navigate, type Route } from '../lib/router';
import { deleteEvent, downloadJSON, supabase } from '../lib/cloud';
import { Crest, Dialog, Dropdown, cx } from './ui';
import { GameEmblem } from './GameEmblem';

export function Header({ route, eventId }: { route: Route; eventId: string }) {
  const brand = useStore((s) => s.brand);
  const games = useStore((s) => s.games);
  const importState = useStore((s) => s.importState);
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => menuRef.current && !menuRef.current.contains(e.target as Node) && setMenu(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [menu]);

  useEffect(() => { if (msg) { const t = setTimeout(() => setMsg(''), 3000); return () => clearTimeout(t); } }, [msg]);

  const doExport = () => {
    downloadJSON(exportState());
    setMenu(false);
  };
  const copyLink = async () => {
    setMenu(false);
    try {
      await navigator.clipboard.writeText(window.location.origin + href({ page: 'overview' }));
      setMsg('Event link copied');
    } catch {
      setMsg(window.location.origin + href({ page: 'overview' }));
    }
  };
  const removeEvent = async () => {
    setBusy(true);
    try {
      await deleteEvent(eventId);
      go('/');
    } catch (e) {
      setMsg((e as Error).message || 'Could not delete the event');
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  };
  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const data = validateImport(JSON.parse(await f.text()));
      if (!data) throw new Error();
      // Keeps this event's link and dates window; the imported data replaces the current contents.
      importState({ ...data, brand: { ...data.brand, start: brand.start, end: brand.end } });
      setMsg('Event imported into this link');
      navigate({ page: 'overview' });
    } catch {
      setMsg('That file is not a Fixturely export');
    }
  };

  const gameOptions = games.map((id) => {
    const g = gameById(id);
    return { value: id, label: g.name, icon: <GameEmblem game={g} size={30} /> };
  });
  const onOverview = route.page === 'overview';

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/85 backdrop-blur-md">
      <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg, var(--brand), var(--secondary))' }} aria-hidden />
      <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-2 px-4 sm:gap-3 sm:px-6">
        <a href={href({ page: 'overview' })} className="flex min-w-0 items-center gap-2.5 rounded-xl" aria-label={`${brand.company} — overview`}>
          {brand.logo ? <img src={brand.logo} alt="" className="h-10 w-10 shrink-0 rounded-xl object-contain" /> : <Crest name={brand.company} size={40} />}
          <div className="hidden min-w-0 leading-tight min-[420px]:block">
            <div className="truncate font-display text-[15px] font-bold tracking-tight">{brand.company}</div>
            <div className="flex items-center gap-1.5 truncate text-xs text-muted">{brand.event}<SyncDot /></div>
          </div>
        </a>
        <div className="flex-1" />
        <nav className="flex items-center gap-1.5 sm:gap-2" aria-label="Main">
          <a href={href({ page: 'overview' })} aria-current={onOverview ? 'page' : undefined} className={cx('btn h-10 px-3', onOverview ? 'bg-paper text-ink' : 'text-muted hover:text-ink')}>
            <LayoutGrid size={16} aria-hidden /><span className="hidden md:inline">Overview</span>
          </a>
          <Dropdown
            className="w-[150px] sm:w-[200px]"
            ariaLabel="Switch game"
            value={route.page === 'game' ? route.id : ''}
            placeholder="Games"
            options={gameOptions}
            onChange={(id) => navigate({ page: 'game', id, tab: route.page === 'game' ? route.tab : 'teams' })}
            buttonClass="h-10"
          />
          <a href={href({ page: 'settings' })} className="btn h-10 px-3 text-muted hover:text-ink" aria-label="Event settings">
            <Settings2 size={16} aria-hidden /><span className="hidden lg:inline">Event settings</span>
          </a>
          <div ref={menuRef} className="relative">
            <button type="button" className="icon-btn" aria-label="More actions" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><MoreVertical size={18} /></button>
            {menu && (
              <div role="menu" className="pop-in absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-line bg-white p-1.5 shadow-lift">
                <MenuItem icon={<Copy size={16} />} onClick={copyLink}>Copy event link</MenuItem>
                <MenuItem icon={<Download size={16} />} onClick={doExport}>Export event (JSON)</MenuItem>
                <MenuItem icon={<Upload size={16} />} onClick={() => { setMenu(false); fileRef.current?.click(); }}>Import into this event</MenuItem>
                <div className="my-1 border-t border-line" />
                <MenuItem icon={<Home size={16} />} onClick={() => { setMenu(false); go('/'); }}>All my events</MenuItem>
                <MenuItem icon={<LogOut size={16} />} onClick={() => { setMenu(false); supabase.auth.signOut(); go('/'); }}>Sign out</MenuItem>
                <div className="my-1 border-t border-line" />
                <MenuItem icon={<Trash2 size={16} />} danger onClick={() => { setMenu(false); setConfirm(true); }}>Delete event</MenuItem>
              </div>
            )}
            <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={onImport} aria-label="Import event file" />
          </div>
        </nav>
      </div>
      {msg && <div role="status" className="pop-in fixed bottom-4 left-1/2 z-[120] -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white shadow-lift">{msg}</div>}
      <Dialog
        open={confirm}
        title="Delete this event?"
        onClose={() => setConfirm(false)}
        actions={<>
          <button type="button" className="btn btn-ghost" onClick={() => setConfirm(false)}>Cancel</button>
          <button type="button" className="btn bg-red-700 text-white hover:bg-red-800" disabled={busy} onClick={removeEvent}>Delete event</button>
        </>}
      >
        This permanently deletes {brand.event || 'this event'}, its link, entries, fixtures and results from Fixturely. It can't be undone. Export a JSON copy first if you might need it.
      </Dialog>
    </header>
  );
}

/** Tiny cloud save indicator next to the event name. */
function SyncDot() {
  const { status, error } = useSync();
  if (status === 'idle') return null;
  const map = {
    saving: { icon: <CloudUpload size={12} className="animate-pulse" />, label: 'Saving…', cls: 'text-muted' },
    saved: { icon: <Check size={12} />, label: 'Saved', cls: 'text-emerald-700' },
    error: { icon: <AlertTriangle size={12} />, label: 'Not saved, retrying', cls: 'text-red-700' },
  } as const;
  const m = map[status];
  return <span className={cx('inline-flex shrink-0 items-center gap-0.5 font-semibold', m.cls)} role="status" title={error}>{m.icon}<span className="hidden sm:inline">{m.label}</span></span>;
}

function MenuItem({ icon, children, onClick, danger }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className={cx('flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-medium hover:bg-paper', danger && 'text-red-700')}>
      <span aria-hidden>{icon}</span>{children}
    </button>
  );
}
