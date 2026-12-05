# Decisions & assumptions

Choices made where the spec was ambiguous or the scope was changed. Newest at the bottom of each section.

## Scope changes requested by the owner

- **No login for the MVP.** Google sign-in, magic link, the invite gate and onboarding are postponed until the MVP is validated. The app is open; the top-bar "Who are you?" menu picks the current person (saved in the browser's localStorage). Not a security boundary.
- **Minimal demo data** instead of the ~40-task dataset in the spec. 3 people, 2 clients, 8 tasks.

## Database

- `profiles.id` is its own uuid, not `auth.users.id`. A nullable, unique `auth_user_id` links a profile to Supabase Auth when login is added, so no data migration will be needed.
- **Open-mode RLS** is isolated in `20261205120300_open_mode.sql` (policies named `open_mode_*`). The real membership policies already exist in `20261205120200_rls.sql` and take over once the open-mode policies are dropped.
- With no login, the activity-log actor can't come from `auth.uid()`. Tracked tables (`tasks`, `projects`, `clients`, `cycles`) have an `updated_by` column; the trigger uses `auth.uid()`'s profile when present, otherwise `updated_by`, `author_id`, `user_id` or `reporter_id`. The app must set `updated_by` on writes.
- Child tables (subtasks, comments, attachments, ...) carry `workspace_id` as the spec requires, but a trigger always overwrites it from the parent so it can't be forged.
- `activity_log` has no foreign keys and no `updated_at` (immutable ledger). Updates, deletes and truncates are blocked by trigger as well as RLS.
- Rank-only changes (drag within a column) and `task_counter` bumps are not written to the activity log, to keep it readable.
- Join tables (`task_labels`, ...) have `created_at` only. `badges` and `user_badges` are global (no `workspace_id`).
- Status "Scheduled" uses category `done` (so it counts toward sprint math) and is distinguished from "Published / Done" by name only.
- Check constraints (text) are used instead of Postgres enums, which are simpler to change in migrations.
- Seed data is relative to today's date so the demo always looks current.

## App

- Product name is **Hoops** (chosen by the owner).
- Next.js 16 with Cache Components is on (scaffold default). Data-reading components sit inside `Suspense` with skeleton fallbacks.
- `lib/supabase/database.types.ts` is generated from the schema (`supabase gen types`); regenerate after each migration.
- Dependencies are added only when first used (TanStack Query, react-hook-form, Framer Motion, dnd-kit, ... arrive in the phase that needs them).
- The default 9-column content workflow from the spec is seeded as workspace-level statuses.
- "Today" and the greeting hour are computed in the workspace timezone (Asia/Kolkata by default) on the server.

## Phase 2: Tasks & Board

- **All of the workspace's tasks are loaded once** (TanStack Query) and filtered, grouped and sorted in the browser. Fine for a team of 2-10; revisit if a workspace passes a few thousand tasks.
- **Actor attribution without login**: the browser sends an `x-actor-id` header (the "Who are you?" person); SQL reads it with `request_actor_id()`, falling back to `updated_by`. Replaced by `auth.uid()` when login is added.
- `activity_log` gained a `task_id` column so a task's Activity tab is one indexed query.
- **Quick-add** is shown only on a single-project board without swimlanes. Elsewhere use **New task** or `C`.
- A **client swimlane blocks dragging between lanes** (a task can't change client by drag). Other swimlanes change the matching field on drop.
- Description edits are **last-write-wins** (no live co-editing).
- Images in descriptions are inserted by URL only; file uploads live in the Attachments section.
- Project-specific status overrides are only partly handled; the all-projects board uses the workspace default statuses.
- Project **Archive** sets the project status to `completed`; clients use `is_archived`. Deletes are soft (`deleted_at`).
- @mention rows are written to `notifications`; the notification UI arrives in Phase 6.
- Story points are hidden unless `workspace.settings.story_points_enabled` is true.

## UI refresh

- Reference: https://dribbble.com/shots/24948248-Ticket-Booking-Dashboard. Taken: palette, rounded white cards, top navigation, chip styles, dark primary buttons. Not taken: the ticket-specific content, the light-only assumption (dark mode is kept).
- Navigation is a top bar. Six tabs are shown at wide screens (My Day, Board, Projects, Backlog, Weekly Cycle, Calendar) and the rest live under "More"; Settings is the gear icon. Between tablet and laptop widths the tabs collapse into a menu button; phones keep the bottom tab bar.
- Emoji is not used anywhere in the product. Task types, platforms and empty states use Lucide icons; comment reactions store keys like `like` and `love`. The `emoji` database columns stay (no rename) but are empty.
- The app name is shown lowercase ("hoops") in the logo, like the reference wordmark.

## Phase 3: Backlog & Weekly Cycles

- **Capacity is 40 hours per person.** There is no `available_hours` column; the bar is `team size × 40`. Over 80% is "busy" (amber), over 100% is over capacity (hot).
- **Rollover is manual only.** Completing a cycle asks where unfinished work goes: next planned cycle (default; created if missing) or the backlog. No Monday cron.
- **Burndown is remaining task count**, not estimate hours. A task drops off the actual line on the UTC date of `completed_at`. Future days have no actual point.
- **Goal met** means every task in the cycle was done at complete time (and a goal text was set). That is also the "streak kept" badge. No separate streak counter for cycles.
- **Cycle reports** live in `workspaces.settings.cycle_reports` so Phase 3 needs no migration. A `cycles.report` column can wait.
- Backlog grouping is visual; drag-to-reorder is enabled on the flat list only. Grouped rows still support checkbox bulk actions and "move to cycle".
- Ideas dump creates a task in the workspace **Ideas** column of the first active project.

## Phase 4: My Day extras, Standups, Time

- **No new migration.** Daily plans, standups, reactions, time logs and active timers were already in the core schema.
- **Streak** (Phase 4): counted consecutive calendar days. **Superseded in Phase 5** — now workdays (weekends don't break a streak).
- **One timer per person** (`active_timers.user_id` is the primary key). Starting on another task stops and logs the previous one. Log `date` is workspace-today at stop. Runs shorter than 1 minute are discarded.
- After **4 hours** a prompt asks to keep going (remembered per timer in `localStorage`) or trim to 4h and stop.
- **Timesheet cell edit** deletes every log for that person/task/day and writes one manual row (or none if cleared). Fine for a 2–10 person team.
- Standup **replies are omitted**; reactions only (same keys as comments: `like`, `love`, `celebrate`, `smile`, `support`, `seen`).
- **Nudge** writes a `notifications` row (`type = nudge`). The inbox UI is Phase 6.
- The **10:00 IST standup reminder** is Phase 6.

## Phase 5: Calendar, Reports, Activity, Team, Settings, gamification

- **Client calendar export is print/PDF only.** PNG was skipped (no html-to-image dependency); the browser print stylesheet is enough to share with a client.
- **Cycle time** is average days from `created_at` to `completed_at` by task type (not "To Do → Done" status hops). Recorded because the activity log doesn't always have a clean first-move-into-todo.
- **Workload capacity** reuses the Phase 3 rule: 40h per person of open-task estimate minutes. Bars go red above 40h.
- **Blocked** on the overdue table means the task has an open dependency (`task_dependencies` whose blocker is not done).
- **Badges are SQL-only.** `user_badges` stays read-only to the app (open-mode select). Awards go through `award_badge` (security definer) and also write a `notifications` row for Phase 6.
- **`award_task_xp` / badge triggers** run `AFTER UPDATE` on `tasks` (not `OF completed_at`). Postgres only matches column-list triggers against columns named in the UPDATE statement; `completed_at` is set by a BEFORE trigger when status moves to done, so `OF completed_at` never fired.
- **Streak** counts consecutive workdays with a standup. Weekends don't break it (no holiday calendar yet). Bumped only on the first post of the day.
- **Sounds** off by default (`settings.sounds_enabled`). WebAudio sine chimes — no audio files.
- **Leaderboard** on by default (`settings.leaderboard_enabled !== false`). Tasks shipped this week, then total XP.
- **Invites** write `workspace_invites` rows for when login lands; until then the app is open.
- **Trash** restores soft-deletes from the last 30 days only; no purge UI.
- **Task description templates** stay code-defined (`lib/task-templates.ts`); no Settings editor this phase.
- **Auto-rollover** is stored in settings but not cron'd (same as Phase 3).

## Phase 6: deferred

- **Skipped for now** (owner request, Dec 2026): in-app bell, Resend email, WhatsApp Cloud API, crons and PWA. Reason: email/WhatsApp need paid or business accounts; scheduled jobs need Edge Functions / pg_cron setup.
- Mentions, nudges and badge unlocks still **write** `notifications` rows. The bell UI stays a placeholder toast until this phase is picked up.
- When resumed: ask again before enabling Resend or WhatsApp; in-app + PWA can ship without those keys.
