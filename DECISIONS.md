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

- Product name **Crew Board** is a placeholder; rename freely (`app/layout.tsx`, `components/shell/logo.tsx`).
- Next.js 16 with Cache Components is on (scaffold default). Data-reading components sit inside `Suspense` with skeleton fallbacks.
- `lib/supabase/database.types.ts` is a hand-written subset until the project is linked; then regenerate with `supabase gen types`.
- Dependencies are added only when first used (TanStack Query, react-hook-form, Framer Motion, dnd-kit, ... arrive in the phase that needs them).
- The default 9-column content workflow from the spec is seeded as workspace-level statuses.
- "Today" and the greeting hour are computed in the workspace timezone (Asia/Kolkata by default) on the server.
