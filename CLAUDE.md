# Side Quest — Claude Session Log

## Project
RPG-style social web app where users get daily real-world challenges (side quests).
Working directory: `C:\Users\jwmil\dev\side-quest`

---

## Current Status
**Phase:** 0 — Project Setup  
**Last session:** 2026-05-21 — Next.js scaffolded, module plan written (16 modules), dev agent prompt created.  
**Next task:** Create Supabase project + grab keys, connect to GitHub, deploy to Vercel.

---

## Tech Stack (decided)
| Layer | Choice |
|---|---|
| Frontend + API | Next.js + Tailwind CSS |
| Database + Auth + Storage | Supabase |
| Hosting | Vercel (frontend) + Supabase |
| AI (Phase 3) | Claude API |
| CI/CD | GitHub Actions |

---

## Build Phases

### Phase 0 — Setup (CURRENT)
- [x] Memory/session log created
- [x] Scaffold Next.js project (lives in `app/`)
- [ ] Create Supabase project + grab keys
- [ ] Connect to GitHub + deploy to Vercel
- [ ] Configure `.env.local`

### Phase 1 — Core MVP
- [ ] Auth (Supabase Auth — email + Google)
- [ ] DB schema: users, quests, quest_categories, user_quests
- [ ] Seed quest library (50-100 quests across 6 categories)
- [ ] Daily quest assignment (one per user per day)
- [ ] Quest completion UI + optional text proof
- [ ] Basic XP system
- [ ] User profile page (level, XP, streak)

### Phase 2 — Social + Gamification
- [ ] Streaks + level thresholds
- [ ] Badges
- [ ] Friend system + activity feed
- [ ] Photo proof uploads (Supabase Storage)
- [ ] Leaderboard (weekly XP)

### Phase 3 — AI + Advanced
- [ ] Claude API quest generation
- [ ] Quest moderation/safety
- [ ] Co-op quests
- [ ] Notifications/reminders
- [ ] Seasonal events

---

## Session Log
| Date | Summary |
|---|---|
| 2026-05-21 | Project kickoff. Stack decided. CLAUDE.md created. No code yet. |
| 2026-05-21 | Nested folder structure established. Next.js 16 scaffolded into `app/`. Dev server confirmed working (localhost:3000 → 200). |
| 2026-05-21 | 16-module plan written to `ai-prompts/` + Claude plans. Dev agent prompt template created. Session closed. |

---

## Important Notes / Decisions
- **NOT building yet:** real-time features, mobile apps, payments, complex co-op
- Supabase free tier limits: 500MB DB, 1GB storage, 50k MAU — fine for MVP
- MVP target cost: ~$0/month
