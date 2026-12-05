# Crew Board

Internal project-management app for a small digital marketing agency: Kanban boards, weekly cycles, daily standups, time tracking and reports, built around reels, posts, shoots and client approvals.

> **Status: Phase 1 (Foundation), open MVP.** There is **no login** yet: anyone who can reach the app can use it. A "Who are you?" menu in the top bar chooses whose day you see. Login (Google + magic link, invite-only) comes after the MVP has proven itself. See [DECISIONS.md](DECISIONS.md).

## What works today

- App shell: collapsible sidebar, top bar, mobile bottom tab bar, light/dark mode.
- **My Day**: greeting, streak, standup status, my tasks (Overdue / Due today / This cycle / Later), active-cycle progress ring, hours logged this week, team pulse.
- All other menu items are friendly "coming in Phase N" placeholders.
- Full database schema, triggers, RLS and a small demo dataset (see below).

## Tech

Next.js (App Router, Cache Components) · TypeScript strict · Tailwind CSS v4 · shadcn/ui (Base UI) · lucide-react · Supabase (Postgres) · zod · date-fns.

## Setup

You need Node 20+ and a free [Supabase](https://supabase.com) project. No Google credentials are needed for now.

### 1. Create the Supabase project

1. supabase.com → **New project**. Save the database password.
2. **Project Settings → API**: copy the **Project URL** and the **anon public** key.
   (The `service_role` key is *not* used; never put it in this app.)

### 2. Create the database

Pick one:

**A. SQL Editor (no tools needed).** In the Supabase dashboard open **SQL Editor** and run these files **in order**, each as a new query:

1. `supabase/migrations/20261205120000_core_schema.sql`
2. `supabase/migrations/20261205120100_triggers.sql`
3. `supabase/migrations/20261205120200_rls.sql`
4. `supabase/migrations/20261205120300_open_mode.sql`
5. `supabase/seed.sql` (demo data; run once)

**B. Supabase CLI.**

```bash
brew install supabase/tap/supabase
supabase init              # only creates supabase/config.toml; keeps existing files
supabase login
supabase link --project-ref <your-project-ref>
supabase db push           # applies the migrations
# then run supabase/seed.sql in the SQL Editor
```

### 3. Configure and run

```bash
cp .env.example .env.local   # then paste the URL and anon key
npm install
npm run dev                  # http://localhost:3000
```

If the keys or tables are missing, the app shows a friendly setup screen that says what to do.

### 4. Optional: generate full database types

`lib/supabase/database.types.ts` is a small hand-written subset. Once the project is linked:

```bash
npx supabase gen types typescript --linked > lib/supabase/database.types.ts
```

## How to test Phase 1

1. Open `/`. You land on **My Day** with seeded data.
2. Top-right avatar → **Who are you?** → switch between Priya, Rahul and Varun. Rahul has an overdue task (red) and tasks due tomorrow (orange).
3. Toggle dark mode (sun/moon icon).
4. Click through the sidebar. Placeholders show which phase delivers each screen.
5. Resize to phone width: the sidebar becomes a bottom tab bar with a **More** menu.
6. Database checks (SQL Editor):
   - `select * from activity_log order by created_at desc;` shows one row per seeded change.
   - Update a task's `status_id` and look at the new `moved` / `completed` row.
   - `update activity_log set action = 'x';` fails with "activity_log is append-only".

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript (strict) |

## Database notes

- All schema changes live in `supabase/migrations/`; never edit the schema by hand.
- **Open mode** (`..._open_mode.sql`) is a *temporary* set of policies that lets the anon key read and write the app tables. It is fine for a private MVP, **not** for a public launch. When login is added, a new migration drops every policy named `open_mode_*` and the membership RLS in `..._rls.sql` takes over. Everything is already written for that switch.
- The activity log is written only by database triggers and can't be edited or deleted.
- Tasks get keys like `VEGA-12` from an atomic per-project counter.

## Project layout

```
app/(app)/…            screens inside the shell (home = My Day)
components/{ui,shell,home,identity,fun}
lib/queries/           all Supabase reads, typed
lib/supabase/          client + database types
supabase/migrations/   SQL migrations
supabase/seed.sql      demo data
```
