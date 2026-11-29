import { ArrowLeft, CalendarClock, GitBranch, ListOrdered, Medal, Swords, Target, Users } from 'lucide-react';
import { useTournament } from '../lib/store';
import { gameById } from '../lib/games';
import { href, type Tab } from '../lib/router';
import { isKO, progressOf, statusOf } from '../lib/tournament';
import { inkOn } from '../lib/theme';

const FORMAT_NAME = { rr: 'Round robin', ko: 'Knockout', lko: 'League + Knockout', gko: 'Groups + Knockout' } as const;
import { Crest, ProgressRing, StatusChip, cx } from '../components/ui';
import { accentVars } from '../components/game-ui';
import { GameStage } from '../components/GameStage';
import { TeamsTab } from './tabs/TeamsTab';
import { FixturesTab } from './tabs/FixturesTab';
import { ScoresTab } from './tabs/ScoresTab';
import { TableTab } from './tabs/TableTab';
import { BracketTab } from './tabs/BracketTab';
import { ScheduleTab } from './tabs/ScheduleTab';
import { PodiumTab } from './tabs/PodiumTab';

export function GamePage({ id, tab }: { id: string; tab: Tab }) {
  const t = useTournament(id);
  const g = gameById(id);
  if (!t) return null;
  const ink = inkOn(g.accent);
  const status = statusOf(t);
  const prog = progressOf(t);
  const pct = prog.total ? Math.round((prog.done / prog.total) * 100) : 0;
  const real = t.fixtures.filter((f) => !f.bye);
  const tabs: { id: Tab; label: string; icon: typeof Users; count?: number }[] = [
    { id: 'teams', label: t.mode === 'team' ? 'Teams' : 'Players', icon: Users, count: t.entries.length },
    { id: 'fixtures', label: 'Fixtures', icon: Swords, count: real.length },
    { id: 'scores', label: 'Scores', icon: Target, count: real.filter((f) => !f.done && f.a && f.b).length },
    { id: 'table', label: 'Table', icon: ListOrdered },
    { id: 'bracket', label: 'Bracket', icon: GitBranch, count: real.filter(isKO).length || undefined },
    { id: 'schedule', label: 'Schedule', icon: CalendarClock, count: real.filter((f) => f.date).length || undefined },
    { id: 'podium', label: 'Podium', icon: Medal },
  ];

  return (
    <div style={accentVars(g)} className="space-y-5">
      {/* ---------- hero banner ---------- */}
      <section aria-label={`${g.name} summary`} className="grid grid-cols-2 gap-3 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)_minmax(0,.8fr)] lg:grid-rows-2">
        {/* Title tile */}
        <div className="relative col-span-2 flex min-h-[190px] flex-col overflow-hidden rounded-[28px] bg-[#121317] p-5 text-white shadow-lift sm:p-7 lg:col-span-1 lg:row-span-2">
          <div className="pointer-events-none absolute -left-24 -top-28 h-72 w-72 rounded-full blur-3xl" style={{ background: g.accent, opacity: 0.55 }} aria-hidden />
          <div className="pointer-events-none absolute -bottom-32 right-0 h-64 w-64 rounded-full blur-3xl" style={{ background: g.accent, opacity: 0.22 }} aria-hidden />
          <div className="relative flex items-center justify-between gap-2">
            <a href={href({ page: 'overview' })} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-sm font-semibold ring-1 ring-white/15 backdrop-blur transition hover:bg-white/20" aria-label="Back to overview"><ArrowLeft size={16} aria-hidden /><span className="hidden min-[400px]:inline">Overview</span></a>
            <span className="rounded-full bg-white"><StatusChip status={status} /></span>
          </div>
          <div className="relative mt-auto pt-8">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-white/60">
              <span className="h-px w-6" style={{ background: g.accent === '#292524' ? '#fff' : g.accent }} aria-hidden />{g.tag}
            </div>
            <h1 className="mt-2 text-[44px] font-extrabold leading-[0.9] tracking-[-0.04em] sm:text-[64px]">
              {g.name}<span style={{ color: g.accent === '#292524' ? '#fff' : g.accent }}>.</span>
            </h1>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {[
                g.entry === 'both' ? (t.mode === 'team' ? 'Teams' : 'Singles') : g.entry === 'team' ? `Teams of ${g.squad}` : 'Individual',
                `Scored in ${g.unit}`,
                FORMAT_NAME[t.format],
                `W ${t.pts.w} · D ${t.pts.d} · L ${t.pts.l}`,
              ].map((c) => <span key={c} className="rounded-full bg-white/[.08] px-3 py-1 text-xs font-semibold text-white/85 ring-1 ring-white/10">{c}</span>)}
            </div>
          </div>
        </div>

        {/* Stage tile with 3D object */}
        <div className="col-span-2 overflow-hidden rounded-[28px] shadow-lift lg:col-span-1 lg:row-span-2">
          <GameStage g={g} className="h-[190px] sm:h-[240px] lg:h-full lg:min-h-[240px]" />
        </div>

        {/* Entries tile */}
        <div className="relative overflow-hidden rounded-[24px] bg-white p-4 shadow-card ring-1 ring-line/70">
          <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">{t.mode === 'team' ? 'Teams' : 'Players'}</div>
          <div className="mt-1 font-display text-[40px] font-extrabold leading-none tracking-tight">{t.entries.length}</div>
          <div className="mt-3 flex items-center">
            {t.entries.length ? (
              <>
                <div className="flex -space-x-2.5">{t.entries.slice(0, 4).map((e) => <Crest key={e.id} name={e.name} size={30} ring />)}</div>
                {t.entries.length > 4 && <span className="ml-2 text-xs font-bold text-muted">+{t.entries.length - 4}</span>}
              </>
            ) : <span className="text-xs text-muted">No entries yet</span>}
          </div>
        </div>

        {/* Progress tile */}
        <div className="relative flex items-center gap-3 overflow-hidden rounded-[24px] bg-white p-4 shadow-card ring-1 ring-line/70">
          <ProgressRing value={prog.done} total={prog.total} size={68} color={g.accent} label={`${prog.done} of ${prog.total} matches played`} />
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Played</div>
            <div className="font-display text-[30px] font-extrabold leading-none tracking-tight">{pct}<span className="text-base text-muted">%</span></div>
            <div className="mt-0.5 text-xs text-muted">{prog.total - prog.done} to go</div>
          </div>
        </div>
      </section>

      {/* ---------- tab bar ---------- */}
      <nav aria-label={`${g.name} sections`} className="no-scrollbar sticky top-[68px] z-30 -mx-4 overflow-x-auto bg-paper/85 px-4 py-2 backdrop-blur-md sm:-mx-2 sm:px-2">
        <ul className="flex w-max gap-1 rounded-[20px] border border-line bg-white/90 p-1.5 shadow-card backdrop-blur-md sm:w-full">
          {tabs.map((x) => {
            const on = x.id === tab;
            const Icon = x.icon;
            return (
              <li key={x.id} className="sm:flex-1">
                <a
                  href={href({ page: 'game', id, tab: x.id })}
                  aria-current={on ? 'page' : undefined}
                  className={cx('relative flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-[14px] px-3 text-sm font-semibold transition', on ? 'bg-ink text-white shadow-lift' : 'text-muted hover:bg-paper hover:text-ink')}
                >
                  <Icon size={16} aria-hidden style={on ? { color: g.accent === '#44403c' ? '#fff' : g.accent } : undefined} />
                  {x.label}
                  {x.count !== undefined && <span className={cx('rounded-full px-1.5 font-mono text-[11px] font-bold', on ? '' : 'bg-paper')} style={on ? { background: g.accent, color: ink } : undefined}>{x.count}</span>}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <div key={tab} className="pop-in">
        {tab === 'teams' && <TeamsTab t={t} />}
        {tab === 'fixtures' && <FixturesTab t={t} />}
        {tab === 'scores' && <ScoresTab t={t} />}
        {tab === 'table' && <TableTab t={t} />}
        {tab === 'bracket' && <BracketTab t={t} />}
        {tab === 'schedule' && <ScheduleTab t={t} />}
        {tab === 'podium' && <PodiumTab t={t} />}
      </div>
    </div>
  );
}
