# Side Quest — Development Agent Prompt Template

> Copy the **Active Prompt** block below, fill in the `[MODULE]` and `[TASK]` fields,
> and paste it into a new Claude Code session to implement that segment.
> Update the task status in the module plan after each session.

---

## Project Context (always include this)

```
Project: Side Quest — RPG-style social web app where users get daily real-world challenges.

Working directory: C:\Users\jwmil\dev\side-quest
Next.js app lives in: C:\Users\jwmil\dev\side-quest\app\

Stack:
- Frontend + API: Next.js 16 (App Router) + Tailwind CSS v4
- Database + Auth + Storage: Supabase
- Hosting: Vercel (app/ subfolder, Root Directory = app)
- AI (Phase 3): Claude API
- CI/CD: GitHub Actions

Folder structure:
  side-quest/
    app/              ← Next.js project (what gets deployed)
      app/            ← App Router pages and layouts
      public/
      package.json
    ai-prompts/       ← This file lives here
    ai-logs/          ← Session notes
    CLAUDE.md         ← Project log and phase tracker

Module plan: C:\Users\jwmil\.claude\plans\lets-not-create-a-happy-pine.md
```

---

## Active Prompt — Fill in and use

```
[PASTE PROJECT CONTEXT ABOVE]

## Session Goal
Implement MODULE [XX] — [Name] from the Side Quest module plan.

## What's already built
[List any modules marked "done" in the plan at time of this session]
- Supabase project: [project URL / ref ID if known]
- Auth: [done / not yet]
- DB schema: [tables that exist]

## This session's task
[Describe the specific sub-task within the module, e.g.:]
- Create the DB schema for quests and quest_categories
- Build the /api/quests seed endpoint
- Build the QuestCard UI component
- Wire up the daily assignment logic

## Constraints
- Do not create features outside this module's scope
- Match existing Tailwind and component patterns in app/app/
- Server actions or Route Handlers for API logic (no pages/ router)
- Supabase client: use @supabase/ssr for server components, @supabase/supabase-js for client
- TypeScript strict mode — no `any`

## Definition of done
[Describe what "finished" looks like for this task, e.g.:]
- Quest seed data in DB (visible in Supabase dashboard)
- /app/quests page renders a list of today's quest
- Quest card shows title, category, difficulty, XP reward
- Completion button awards XP and updates user record
- No TypeScript errors, no console errors in browser

## Files likely involved
[List files you expect to touch or create]
```

---

## Session Log — Module Progress

Track which modules have been started or completed per session.
Update this table after each dev session.

| Module | Name | Status | Session Date | Notes |
|--------|------|--------|--------------|-------|
| 01 | Quest Library & Categories | idea | — | — |
| 02 | Daily Quest Assignment | idea | — | — |
| 03 | Quest Completion & Proof | idea | — | — |
| 04 | XP & Leveling System | idea | — | — |
| 05 | Streaks | idea | — | — |
| 06 | Badges & Achievements | idea | — | — |
| 07 | User Profile | idea | — | — |
| 08 | Photo Proof & Media | idea | — | — |
| 09 | Friend System & Activity Feed | idea | — | — |
| 10 | Leaderboard | idea | — | — |
| 11 | Notifications & Reminders | idea | — | — |
| 12 | AI Quest Generation | idea | — | — |
| 13 | Co-op Quests | idea | — | — |
| 14 | Seasonal Events | idea | — | — |
| 15 | Onboarding Flow | idea | — | — |
| 16 | Admin & Content Dashboard | idea | — | — |

---

## Reusable Patterns (fill in as you build)

> As you implement modules, record reusable patterns here so future sessions don't reinvent them.

### Supabase client (server component)
```ts
// app/lib/supabase/server.ts  (add path once created)
```

### Supabase client (client component)
```ts
// app/lib/supabase/client.ts  (add path once created)
```

### XP award function
```ts
// app/lib/xp.ts  (add path once created)
```

### Quest card component
```ts
// app/components/QuestCard.tsx  (add path once created)
```

---

## Notes & Decisions (append as you go)

- 2026-05-21: Module plan created (16 modules, Phases 1–3)
- 2026-05-21: Next.js 16 scaffolded into app/, dev server confirmed on localhost:3000
- Supabase setup: NEXT SESSION
