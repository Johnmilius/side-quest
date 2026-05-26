# Side Quest — Modular Build Plan

---

## Session Protocol (mandatory every session)

```
1. PLAN      → Present numbered plan listing all files, logic, and DB changes
2. APPROVE   → Wait for explicit approval before touching anything
3. IMPLEMENT → Execute the approved plan; note any deviations
4. VERIFY    → Start dev server, confirm the feature works locally
5. LOG       → Update CLAUDE.md session log + memory file
```

---

## Locked Architectural Decisions

These are final. Do not revisit without a deliberate conversation.

| Decision | Answer |
|---|---|
| **Validation model** | AI runs automatically after photo upload. Friends comment only — no approve/reject voting. |
| **Mobile strategy** | PWA first (installable web app). React Native is deferred until web product is proven. |
| **Completion state** | `completed_at` is NOT set on submit. Set only after AI approves. New `validation_status` field (pending → approved → rejected) gates XP. Users can resubmit on rejection. |

### Completion flow (all future code must follow this)
```
User submits photo + caption
  → user_quests.validation_status = 'pending'
  → AI validation runs (Claude Vision)
      → approved: set completed_at = now(), award XP, update streak
      → rejected: validation_status = 'rejected', user prompted to resubmit
```

Every screen that currently checks `completed_at` must also handle `pending` and `rejected` states.

---

## Pillars (how the codebase is organized)

Each module belongs to one pillar. Never mix pillars in the same PR.

| Pillar | Owns |
|---|---|
| **Core Loop** | Quest assignment, completion, XP, streaks |
| **Photo & Storage** | Photo upload, Supabase Storage, proof display |
| **Social Graph** | Friends, parties, reactions, feed, comments, validation |
| **Intelligence** | Smart assignment, preferences, AI generation, identity paths |
| **Content** | Quest library, categories, events, seasonal quests |
| **Growth** | Skills, badges, levels, leaderboard, momentum |

---

## The 16 Modules

### Build order rule
Never start a module until all its dependencies are marked complete.
Each module = one focused build session = one PR.

---

### FOUNDATION TIER

#### M1 — Profile Page `[Core Loop]` · Size: S
**Delivers:** `/profile` route — username, level title, XP bar, streak, quest history list, longest streak
**Depends on:** Nothing (builds on existing auth + dashboard)
**Unlocks:** Everything that links to a user's profile
**Done when:** `/profile` renders correctly for the logged-in user and shows full quest history

---

#### M2 — Photo Proof + Supabase Storage `[Photo & Storage]` · Size: M
**Delivers:** Required photo on quest completion, Supabase Storage bucket (`proof-photos`), photo displayed on dashboard after completion, pending/approved/rejected states throughout UI
**Depends on:** M1
**Unlocks:** Memories (M9), AI validation (M11), Feed photos (M8), Collaborative photos (M15)
**DB changes:**
- New column: `user_quests.validation_status (text, default 'approved')` — values: `pending | approved | rejected`
- `user_quests.proof_image_url` already exists — now required at app level
- Supabase Storage bucket: `proof-photos` with RLS (owner upload, authenticated read)
**Done when:** User can take/upload a photo, it uploads to Storage, AI mock returns approved, XP is awarded, photo shows on dashboard

---

#### M3 — Friends System `[Social Graph]` · Size: M
**Delivers:** `friendships` table, send/accept/block friend requests, `/friends` page with search, friend list
**Depends on:** M1
**Unlocks:** Feed (M8), Memories friends view (M9), Friend comments (M10), Collaborative (M15)
**DB changes:**
- New table: `friendships (id, requester_id → profiles, addressee_id → profiles, status: pending|accepted|blocked, created_at)` + unique `(requester_id, addressee_id)`
**Done when:** Two test accounts can add each other, see each other in friends list, and block works

---

### CORE SYSTEMS TIER (parallel — no dependencies between M4/M5/M6/M7)

#### M4 — Streaks Complete `[Growth]` · Size: S
**Delivers:** Grace days, streak shields, momentum score, longest streak tracking, missed-day cron job
**Depends on:** Nothing (extends existing streak logic)
**Unlocks:** Streak-gated badges (M5), streak milestone rewards
**DB changes:**
- New columns on `profiles`: `grace_days_remaining (int, default 0)`, `streak_shield_count (int, default 0)`, `momentum_score (float, default 0)`, `longest_streak (int, default 0)`
- Supabase Edge Function cron: runs nightly, checks for missed days, applies grace/shield before resetting
**Done when:** Grace day is consumed on a missed day instead of resetting, momentum score updates on completion

---

#### M5 — Badges + Level Titles `[Growth]` · Size: M
**Delivers:** `badge_definitions` seed data, `user_badges` table, badge check runs after every completion, level titles on profile, badge display grid, `xp_earned` column on `user_quests`
**Depends on:** M4 (streak milestones trigger badges)
**Unlocks:** Leaderboard (M16 needs `xp_earned`)
**DB changes:**
- New column: `user_quests.xp_earned (int)` — records XP awarded at completion time
- New table: `badge_definitions (id, slug, name, description, icon_url, trigger_type, trigger_value)`
- New table: `user_badges (id, user_id, badge_id, earned_at)` + unique `(user_id, badge_id)`
- Seed: first_quest, 7_day_streak, 30_day_streak, 100_day_streak, level_5, level_10
**Done when:** Completing first quest awards "First Quest" badge; badge appears on profile

---

#### M6 — Quest Intelligence `[Intelligence]` · Size: M
**Delivers:** Smart assignment algorithm (weighted, excludes recently seen quests), category preferences table, onboarding preference selection screen, repeatable/one-time quest flags
**Depends on:** M1
**Unlocks:** Community events quest filtering (M12), Identity paths (M14)
**DB changes:**
- New table: `user_category_preferences (user_id, category_id, weight int)` — set at onboarding
- New columns on `quests`: `is_repeatable (bool, default true)`, `repeat_interval_days (int, default 30)`, `drop_weight (int, default 1)`, `valid_from (date nullable)`, `valid_until (date nullable)`
**Assignment algorithm (replaces current random pick):**
  1. Filter: `is_active = true`, within `valid_from/valid_until`
  2. Exclude: assigned to this user within `repeat_interval_days`
  3. Weight: `drop_weight × category_preference_weight`
  4. Pick: weighted random from filtered pool
**Done when:** User with a fitness preference consistently gets fitness quests; recently completed quests don't repeat within 30 days

---

#### M7 — PWA + Camera `[Photo & Storage]` · Size: S
**Delivers:** `manifest.json`, app installable on iOS/Android home screen, native camera input on mobile, full-screen standalone mode, app icons
**Depends on:** M2 (camera input is the photo proof upload)
**Unlocks:** Mobile-first photo UX, push notifications (groundwork)
**Changes:**
- New file: `app/public/manifest.json`
- New file: `app/public/sw.js` (minimal service worker for installability)
- Update `app/layout.tsx`: add manifest link, theme-color meta, viewport meta
- Photo input: `<input type="file" accept="image/*" capture="environment">` on completion form
**Done when:** On mobile, "Add to Home Screen" works; tapping opens full-screen; camera opens directly on photo input

---

### SOCIAL LAYER (requires M3, ideally M2)

#### M8 — Activity Feed `[Social Graph]` · Size: M
**Delivers:** `/feed` route, friends' completed quests in reverse-chron order, reactions (emoji), Realtime updates when a friend completes
**Depends on:** M3 (friends), M2 (photos in feed cards)
**Unlocks:** Community engagement loop
**DB changes:**
- New table: `reactions (id, user_quest_id, user_id, emoji, created_at)` + unique `(user_quest_id, user_id)`
- New table: `comments (id, user_quest_id, user_id, text, created_at)`
**Done when:** Two friends both logged in — completing a quest appears in the other's feed in real time

---

#### M9 — Memories `[Photo & Storage]` · Size: S
**Delivers:** Photo grid on `/profile`, memory detail view (quest title, date, caption, reactions), visibility setting (public/friends/private), friends' memory timelines
**Depends on:** M2 (photos), M3 (friends' timelines)
**DB changes:**
- New column: `user_quests.visibility (text, default 'friends')` — values: `public | friends | private`
**Done when:** Profile shows completed quest photos in a grid; tapping opens full detail

---

#### M10 — Friend Comments on Completions `[Social Graph]` · Size: S
**Delivers:** Comments visible on quest completion cards in feed and memory detail view (uses `comments` table from M8)
**Depends on:** M8
**Done when:** Friend can comment on a completion from the feed; comment appears on the memory detail

---

### ADVANCED TIER

#### M11 — AI Integration `[Intelligence]` · Size: M
**Delivers:** Real Claude Vision photo validation (replaces mock from M2), quest generation admin page (`/admin/generate-quests`), AI moderation of generated quests
**Depends on:** M2 (photo access via Storage)
**DB changes:**
- New column: `quests.generated_for_user_id (uuid nullable)` — user-specific AI quests
- New column: `quest_validations (id, user_quest_id, verdict, reason, created_at)` — stores AI result
**Infrastructure:**
- Install `@anthropic-ai/sdk` in `app/`
- Add `ANTHROPIC_API_KEY` to `.env.local` + Vercel env vars
**Done when:** Uploading a clearly relevant photo gets approved; uploading an irrelevant photo gets rejected with a reason

---

#### M12 — Community Events `[Content]` · Size: M
**Delivers:** `events` table, event banner on dashboard, `/events` page, event quest filtering in assignment algorithm
**Depends on:** M6 (smart assignment to filter by event category)
**DB changes:**
- New table: `events (id, name, tagline, description, starts_at, ends_at, theme_category_id nullable, banner_image_url, is_active)`
- New table: `event_participants (event_id, user_id, joined_at)`
- New column: `user_quests.event_id (uuid nullable)`
**Done when:** Active event shows banner on dashboard; joining assigns event-themed quest

---

#### M13 — Skill Growth System `[Growth]` · Size: M
**Delivers:** 6 traits seeded, skill scores update on every completion, trait bars visible on profile
**Depends on:** Nothing (standalone)
**DB changes:**
- New table: `skill_definitions (id, slug, name, description, icon)` — seed: Confidence, Discipline, Curiosity, Creativity, Social Comfort, Consistency
- New table: `category_skill_weights (category_id, skill_id, weight float)`
- New table: `user_skills (user_id, skill_id, score float, updated_at)`
**Done when:** Completing 5 social quests visibly moves Social Comfort trait bar on profile

---

#### M14 — Identity Paths `[Intelligence]` · Size: S
**Delivers:** Path computation after 10+ completions, quest assignment weighted toward path, subtle path phrase on profile
**Depends on:** M6 (smart assignment), M13 (skill data provides signal)
**DB changes:**
- New columns on `profiles`: `identity_path (text nullable)`, `path_confidence (float, default 0)`
**Done when:** After 10+ completions skewed toward one category, profile shows identity phrase and quests reflect that pattern

---

### COMPLEX TIER

#### M15 — Collaborative Challenges `[Social Graph]` · Size: L
**Delivers:** Collaborative quest flag, partner matching queue, shared completion screen, safety reporting + blocking
**Depends on:** M3 (friends), M2 (shared photos), M8 (feed integration)
**DB changes:**
- New column: `quests.is_collaborative (bool, default false)`
- New table: `collab_sessions (id, quest_id, initiator_id, partner_id nullable, status, created_at, expires_at)`
- New table: `collab_completions (session_id, user_id, user_quest_id, completed_at)`
- New table: `reports (id, reporter_id, reported_user_id, reason, created_at)`
- New columns on `profiles`: `location_city (text nullable)`, `matching_opt_in (bool, default false)`
**Safety ships with the feature — not after.**
**Done when:** Two users match on a collaborative quest, both complete it, both get bonus XP

---

#### M16 — Leaderboard `[Growth]` · Size: S
**Delivers:** `/leaderboard` with weekly XP (friends tab + global tab), opt-in setting
**Depends on:** M5 (`xp_earned` column must exist for accurate weekly totals)
**DB changes:**
- New column: `profiles.leaderboard_opt_in (bool, default true)`
**Done when:** Weekly leaderboard shows accurate XP for the last 7 days among friends

---

### PLATFORM

#### M17 — React Native / Expo `[Platform]` · Size: XL
**Delivers:** Native iOS + Android app, App Store listing, native camera/notifications
**Depends on:** Web product stable (M1–M11 complete minimum)
**Approach:** New `mobile/` repo, same Supabase backend, no DB changes needed
**Deferred until web is proven.**

---

## Current Module Status

| Module | Status |
|---|---|
| M1 Profile page | **Next up** |
| M2 Photo proof + Storage | Not started |
| M3 Friends system | Not started |
| M4 Streaks complete | Not started |
| M5 Badges + level titles | Not started |
| M6 Quest intelligence | Not started |
| M7 PWA + camera | Not started |
| M8 Activity feed | **Complete** (2026-05-25) |
| M9 Memories | Not started |
| M10 Friend comments | Not started |
| M11 AI integration | Not started |
| M12 Community events | Not started |
| M13 Skill growth system | Not started |
| M14 Identity paths | Not started |
| M15 Collaborative challenges | Not started |
| M16 Leaderboard | Not started |
| M17 React Native / Expo | Deferred |

---

## Key conventions

| Thing | Convention |
|---|---|
| Working dir | `C:\Users\jwmil\dev\side-quest\app` for all Next.js commands |
| Supabase client | `lib/supabase/server.ts` for server components + actions; `lib/supabase/client.ts` for client components |
| Server actions | `app/actions.ts` — all auth + quest actions live here |
| Route protection | Handled in `middleware.ts` — no per-page redirects needed |
| Date convention | UTC date string `new Date().toISOString().split('T')[0]` — matches Supabase `CURRENT_DATE` |
| Level formula | `Math.floor(xp / 100) + 1` |
| Streak columns | `profiles.streak`, `profiles.last_quest_date` (not streak_count) |
| Completion gate | XP awarded only after `validation_status = 'approved'` — never on submit |
| Photo storage | Supabase Storage bucket `proof-photos` — path: `{user_id}/{user_quest_id}.jpg` |
| Pillar rule | One pillar per PR — never mix Social + Growth changes in the same session |
| DB changes | `execute_sql` to iterate locally, then `supabase db pull` to generate migration file |
| AI calls | Always server-side (Server Action or API Route) — never expose `ANTHROPIC_API_KEY` to client |
