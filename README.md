# Fixturely

Fixturely is a white-label tournament manager for corporate sports and games events. You set up the company and event, register teams or players, generate fixtures, record scores, and follow tables, brackets, the schedule and the podium.

Each event lives at its own link, `https://<your-site>/<company-name>`. Organisers sign in with email and password; events are saved to Supabase and stay editable until the event's end date. After that the link is read-only (export only), and a daily job deletes the event 7 days later. An exported file can be imported again as a new event with new dates.

## Hosting: Supabase (data + login) and Vercel (website)

Both work on their free plans. Supabase stores the data and handles sign-in; Vercel serves the built React app.

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the contents of [`supabase/migrations/0001_events.sql`](supabase/migrations/0001_events.sql) and run it. It creates the `events` table, the access rules and the daily clean-up job. If the `pg_cron` line fails, enable **pg_cron** under *Database → Extensions* and run the file again.
3. Under **Authentication → Sign In / Providers**, keep **Email** enabled. Leave *Confirm email* on if you want organisers to verify their address.
4. Under **Project Settings → API**, copy the **Project URL** and the **anon public** key. Never use the `service_role` key in the app.

### 2. Vercel

1. Import this GitHub repository at [vercel.com/new](https://vercel.com/new). The framework (Vite), build command and output folder come from [`vercel.json`](vercel.json), which also sends every path such as `/northwind-labs` to the app.
2. Add two **Environment Variables**: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then deploy.
3. Back in Supabase, open **Authentication → URL Configuration** and set **Site URL** to your Vercel address (for example `https://fixturely.vercel.app`). Add the same address followed by `/**` to **Redirect URLs**, so confirmation and password-reset emails return to the app.

### Free-plan notes

- A free Supabase project pauses after about a week with no activity; resume it from the dashboard. Use a paid plan if events are weeks apart.
- The database holds 500 MB. One event is typically tens of kilobytes (logos are downscaled), so thousands fit.
- Dates are compared in UTC: an event is editable through its end date (UTC) and becomes read-only the day after.
- If two organisers edit the same event at the same moment, the last save wins.

## Local development

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase URL and anon key
npm run dev                  # http://localhost:5173
npm test                     # unit tests (Vitest)
npm run build                # type-check + production build to dist/
```

Requires Node 18 or later. Without the two environment variables the app shows a "Connect Supabase" screen.

## How links and access work

| Path | What it shows |
|---|---|
| `/` | Sign in, then *Your events*: create, import, or open an event |
| `/new` | The 4-step setup wizard; finishing it creates the event and its link |
| `/<company>` | The event overview (organiser must be signed in) |
| `/<company>/game/<game>/<tab>` | A game page tab |
| `/<company>/settings` | Event settings |

- The link is made from the company name (`Northwind Labs` → `/northwind-labs`). If it's taken, `-2`, `-3`… is added. The link never changes after creation, even if the company is renamed.
- Only the organiser who created an event can open it. Row-level security in Postgres enforces this, plus the end-date rule, so it can't be bypassed from the browser.
- Changes autosave about a second after you stop typing; the header shows *Saving…*, *Saved* or *Not saved, retrying*.
- Importing a file from *Your events* creates a new event. If the file's dates have passed, the wizard opens at the dates step first. *Import into this event* (⋮ menu) replaces the open event's contents and keeps its link and dates.

## Using it

1. **Onboarding** (4 steps): company name and logo, event name and dates, games, and brand colours. *Event settings* in the header re-opens the wizard with your current values.
2. **Overview**: one card per game with its status, leader or champion, next fixture, a progress ring and the entry count.
3. **Game page** tabs:
   - **Teams/Players**: the squad builder, with one captain (C) and one vice-captain (VC) per squad.
   - **Fixtures**: an automatic generator (round robin, knockout, league + knockout, groups + knockout) or manual building (quick add, or drag-and-drop or tap-to-fill pairing).
   - **Scores**: game-specific score sheets. Badminton, Table Tennis, Volleyball and Carrom score by sets or games. Chess uses 1–0, ½–½ and 0–1 buttons. Cricket records runs and wickets. Level knockout scores ask for a tie-break winner.
   - **Table**: editable points for a win, draw and loss. Ties are broken by points, then wins, score difference, head-to-head and name.
   - **Bracket**, **Schedule** (no venue clashes, overflow warnings) and **Podium**.
4. The **⋮ menu** in the header has *Copy event link*, *Export event (JSON)*, *Import into this event*, *All my events*, *Sign out* and *Delete event* (asks for confirmation first).

## Architecture

```
src/
  lib/
    types.ts         Data model (Brand, Entry, Fixture, Tournament, AppState)
    games.ts         Games catalogue: entry type, squad size, unit, draws, default points, venue word, accent, Lucide icon, scoring kind
    tournament.ts    Pure logic: circle-method round robin, seeded knockout with BYEs, groups,
                     bracket propagation, standings + tie-breakers, podium, greedy scheduler, clash detection
    tournament.test.ts  Unit tests for the above
    store.ts         Zustand store for the open event, import/export, save status
    cloud.ts         Supabase client, event CRUD, link (slug) generation, expiry helpers, session hook
    theme.ts         Contrast/luminance helpers, automatic ink colour, deterministic crest gradients
    router.ts        Small path router (/<company>/game/<id>/<tab>) using the History API
  components/
    ui.tsx           Custom controls: Dropdown, DatePicker, TimePicker (15-min), Stepper, HexColorInput,
                     Segmented, Chip, Crest, ProgressRing, Toggle, Dialog, Notice, Empty
    game-ui.tsx      Per-game accent variables, CSS-border field artwork, watermark, game badge
    FixtureTicket.tsx  Ticket-style fixture card with inline edit
    Header.tsx       App header: logo, game switcher, settings, export/import/reset
  pages/
    Auth.tsx         Sign in / create account / password reset
    Home.tsx         Your events list, new event, import
    EventShell.tsx   Loads an event by link, autosaves it, ended and not-found pages
    Onboarding.tsx, Overview.tsx, GamePage.tsx, tabs/*.tsx
supabase/migrations/0001_events.sql   Table, row-level security, daily clean-up job
vercel.json                           SPA rewrites for Vercel
```

**Data flow.** Components read slices of the Zustand store. Every fixture change goes through `propagate()`, which:

- fills the first knockout round from the final league or group standings (seed labels such as `L1` or `A1`),
- advances winners and BYEs to later rounds,
- clears the result of a downstream match whose participants changed.

The table, podium and overview progress are derived on render, so they never go stale.

**Scheduling.** Generating fixtures fits the matches into the event days. It sets matches per day to ⌈matches ÷ days⌉ and adds venues when a day's slots (from the first match until 20:00) can't hold them. The scheduler then places each match in the earliest free slot where:

- the venue is free and neither entry is already playing at that time,
- the day's match limit isn't reached,
- every earlier knockout round has finished.

Completed matches keep their slots when you reschedule.

**Theming.** The brand colours become CSS variables (`--brand`, `--brand-ink`). The ink colour is chosen by WCAG contrast, so a pale brand colour gets dark text. Each game page sets `--accent` from the catalogue.

**Accessibility.** The app has:

- focus rings,
- keyboard support for the dropdowns, date grid, segmented controls and dialogs,
- aria labels on icon buttons,
- hit targets of at least 44px on mobile,
- `prefers-reduced-motion` support, which turns off the lifts, confetti and ring animation.
