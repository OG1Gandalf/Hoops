# Changelog

## Phase 1: Foundation (open MVP, no login)

### Added
- Next.js (App Router) + TypeScript strict + Tailwind v4 + shadcn/ui project.
- Design tokens: violet primary, warm-gray canvas, status-category colours, urgency colours, deep-navy dark mode, Plus Jakarta Sans, reduced-motion support.
- App shell: collapsible sidebar, top bar (search placeholder, bell, theme toggle, person switcher), mobile tab bar with "More".
- "Who are you?" person switcher (stored in the browser) as a stand-in for login.
- **My Day** screen with real data: greeting, streak, standup status, grouped tasks, cycle progress ring, hours this week, team pulse.
- Placeholder screens for Board, Backlog, Weekly Cycle, Calendar, Standups, Time, Reports, Team, Activity, Settings.
- Friendly setup screen (missing env / missing database), error page and 404.
- Supabase migrations: core schema, triggers (updated_at, task numbering, workspace inheritance, append-only activity log), RLS, private `attachments` bucket, realtime publication, badge definitions, temporary open-mode policies.
- `supabase/seed.sql`: 3 people, 2 clients, 2 projects, 8 tasks, 2 cycles, subtasks, a comment, time logs, standups.
- README, DECISIONS.
