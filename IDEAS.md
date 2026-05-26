# Side Quest — Feature Ideas & Future Vision

> This file is a living document. Add ideas freely — nothing here commits to building it.
> When an idea moves to active development, copy it into WORKFLOW.md under the right phase.

---

## Core Vision (evolving)

Side Quest is moving toward a **mobile-first, photo-centric social app**.
The core loop is: get a challenge → go do it in the real world → photograph it → share proof → get validated.
Think BeReal meets RPG quest system.

---

## Photo Proof System

**The idea:** Completing a quest requires a photo. No photo = no XP.

### Validation options (pick one or layer them)
- **Friend validation** — friends in your party can upvote/approve your photo submission. Quest only counts when N friends approve (or after a time window with no rejections).
- **AI validation** — send the photo to Claude Vision (or similar) with the quest description. AI checks whether the photo reasonably proves the quest was completed. Returns pass/fail + a confidence note.
- **Both layered** — AI does a first pass (obvious fakes/irrelevant photos filtered out), then friends can still react/comment.

### What needs to be built
**DB changes:**
- `user_quests.proof_image_url` already exists — make it required at the app level (not DB-level nullable) once photo upload is wired
- New table: `quest_validations (id, user_quest_id, validator_user_id, verdict: approved|rejected, created_at)` — stores each friend's vote
- New column: `user_quests.validation_status (pending | approved | rejected)` — computed from votes or AI result
- Delay setting `completed_at` until validation passes (or after a grace window)

**Backend:**
- Supabase Storage bucket (`proof-photos`) with RLS: owner can upload, friends can read
- Server action: `uploadProofPhoto(file, userQuestId)` — uploads to Storage, writes URL back to `user_quests`
- Server action or Edge Function: `validatePhotoWithAI(userQuestId)` — calls Claude Vision with quest description + image URL, writes result to `quest_validations`

**UI:**
- Replace current optional textarea with: photo picker/camera button (required) + optional caption field
- Pending validation state: "Waiting for friends to approve" with a countdown or approve count
- Friend validation card: show photo + quest name + Approve / Reject buttons

**Infrastructure:**
- Supabase Storage bucket and storage policies
- `ANTHROPIC_API_KEY` in `.env.local` and Vercel env vars (for AI validation path)

### Open questions
- What's the minimum threshold for "approved"? (1 friend? 2? Majority?)
- What hap pens if a friend rejects it? Can you resubmit?
- How strict is AI validation? (Should err on the side of generous for fun)
- Is there a time window to complete after quest is assigned? (24h? End of day?)

---

## BeReal-Style Memories

**The idea:** Every completed quest + its proof photo becomes a "memory" — a permanent timestamped record of real-world things you did.

- Your profile shows a photo grid / timeline of completed quests
- Each memory has: quest title, date, photo, proof caption, who validated it
- Could eventually become a "life scrapbook" of adventures
- Filter by category, date range, friends' reactions

### What needs to be built
**DB changes:**
- New column: `user_quests.visibility (public | friends | private)` — defaults to `friends`
- No new tables needed — memories are just completed `user_quests` rows with a photo

**Backend:**
- Query: `user_quests WHERE user_id = X AND proof_image_url IS NOT NULL AND completed_at IS NOT NULL ORDER BY completed_at DESC`
- For friends' timelines: same query but `user_id IN (accepted friend IDs)` — requires friends system first

**UI:**
- New route `/memories` or section on `/profile`: photo grid sorted by date
- Tap a memory → full-screen view with quest title, date, caption, validator names, reactions
- Filter bar: by category, date range, friends vs. own
- "On this day" surface (future): resurface a memory from a year ago

**Dependencies:** Photo Proof System must ship first (no photos = no memories). Friends system needed for friends' timelines.

### Open questions
- Public vs. private memories? (Option to make a memory visible only to friends, or globally)
- Can you look back at friends' memory timelines?

---

## Mobile App Direction

**The idea:** The web app is the MVP/prototype, but the real product is a mobile app.

- Camera integration is first-class (not an afterthought)
- Push notifications for daily quest drop (like BeReal's random-time notification)
- Notifications when a friend validates your quest
- Could start as a PWA (installable web app) before going full React Native / Expo

### What needs to be built
**PWA path (faster):**
- Add `app/public/manifest.json` with app name, icons, theme color, `display: standalone`
- Add `<link rel="manifest">` to `app/layout.tsx`
- Camera access: `<input type="file" accept="image/*" capture="environment">` — works on iOS/Android Safari with no extra packages
- Web Push notifications: Service worker + `PushManager` API; requires HTTPS (Vercel handles this)

**React Native / Expo path (later):**
- New repo: `mobile/` with Expo project
- Shared backend — same Supabase project, same DB, no backend changes needed
- `expo-camera` for native camera, `expo-notifications` for push notifications
- `expo-image-picker` for photo selection
- Auth: `@supabase/supabase-js` works in React Native with AsyncStorage adapter

**Quest drop time (random/scheduled):**
- Supabase pg_cron or Edge Function cron job: assign quests at a scheduled time per user rather than lazily on dashboard load
- New column: `profiles.quest_drop_time (time)` — user's preferred drop time or random within a window

**Dependencies:** No backend dependencies — this is mostly a frontend/infrastructure concern.

### Open questions
- PWA first (faster) or jump straight to React Native/Expo?
- Should the daily quest drop at a random time (BeReal-style surprise) or fixed time?
- Offline support needed? (Probably not for MVP)

---

## Social / Party System

- **Friends / Party** — add friends, form a "party" together
- **Party quests** — everyone in the party gets the same quest; all must complete for a group bonus
- **Activity feed** — see friends' completions in real time (photo + quest title + reactions)
- **Reactions** — emoji react to a friend's quest photo
- **Validation** — tap to "vouch" for a friend's completion (replaces or augments AI)

### What needs to be built
**DB changes:**
- New table: `friendships (id, requester_id uuid → profiles, addressee_id uuid → profiles, status: pending|accepted|blocked, created_at)` + unique constraint on `(requester_id, addressee_id)`
- New table: `parties (id, name, created_by uuid → profiles, created_at)`
- New table: `party_members (party_id, user_id, role: owner|member, joined_at)` + unique `(party_id, user_id)`
- New table: `reactions (id, user_quest_id, user_id, emoji, created_at)` + unique `(user_quest_id, user_id)`
- RLS on all new tables: friendships visible to both parties; reactions visible to friends

**Backend:**
- Server actions: `sendFriendRequest`, `acceptFriendRequest`, `blockUser`
- Helper query: `getFriendIds(userId)` — used everywhere friends' data is needed
- Party quest assignment: when assigning daily quest, check if user is in a party and all members get the same `quest_id`
- Vouching: `vouchForCompletion(userQuestId)` — inserts into `quest_validations` with `verdict: approved`

**UI:**
- `/friends` page: search users, pending requests, friend list
- Party panel on dashboard: see party members' quest status for today
- Reaction bar on each completed quest card in the feed (emoji picker → submit)
- Friend search: query `profiles.username` with `ilike`

**Dependencies:** This is the foundation for Feed, Memories (friends' timelines), and Collaborative Challenges — build it first.

---

## Quest Design Ideas

- **Surprise drop time** — quest drops at a random time during the day, not midnight (more BeReal-like)
- **Category selection** — users pick preferred categories (Fitness, Social, Creative, etc.) at onboarding; quests weighted toward those
- **Difficulty tiers** — easy/medium/hard with different XP rewards and different proof requirements
- **Repeatable vs. one-time** — some quests are evergreen (can repeat monthly); some are truly unique
- **Streak bonuses** — completing quests N days in a row unlocks bonus XP or rare quests
- **Seasonal/event quests** — holiday-specific, weather-triggered ("it's raining — do this"), location-aware

### What needs to be built
**DB changes:**
- New table or column: `user_category_preferences (user_id, category_id, weight int)` — set at onboarding, editable in settings
- New columns on `quests`: `is_repeatable (bool, default true)`, `repeat_interval_days (int, default 30)` — controls how soon a quest can be reassigned to the same user
- New columns on `quests`: `valid_from (date nullable)`, `valid_until (date nullable)` — for seasonal/event quests
- New column on `quests`: `drop_weight (int, default 1)` — higher = more likely to be assigned (used for rare quests)

**Backend — quest assignment algorithm (currently random, needs to become smart):**
1. Filter: `is_active = true`, within `valid_from/valid_until` if set
2. Exclude: quests assigned to this user within `repeat_interval_days`
3. Weight: multiply selection probability by `drop_weight` × category preference weight
4. Pick: weighted random from filtered pool
- Streak bonus XP: in `completeQuest` action, check current streak and apply a multiplier (e.g. 7-day streak → 1.5× XP)

**Backend — scheduled drop time:**
- Supabase Edge Function with cron trigger (pg_cron): runs at a configured time, calls the assignment logic for all active users
- Remove the lazy assignment from `page.tsx` once cron is live

**UI:**
- Onboarding flow: category preference selection (shown after first login)
- Settings page: update preferred categories, difficulty preference

---

## Gamification

- **Badges** — earned for milestones (first quest, 7-day streak, 10 friends, first AI-validated proof, etc.)
- **Levels & titles** — "Level 5 Wanderer", "Level 12 Adventurer", etc.
- **Weekly leaderboard** — XP earned this week among friends
- **Global leaderboard** — top questers globally (opt-in)
- **Party XP** — combined party score for co-op quests

### What needs to be built
**DB changes:**
- New table: `badge_definitions (id, slug, name, description, icon_url, trigger_type: streak|xp|friends|quest_count|category_count|first_x, trigger_value int)`
- New table: `user_badges (id, user_id, badge_id, earned_at)` + unique `(user_id, badge_id)`
- New column: `profiles.leaderboard_opt_in (bool, default true)` — for global leaderboard consent
- New column: `profiles.title (text)` — derived from level, updated when level changes

**Backend:**
- Badge check function: called inside `completeQuest` after XP update — evaluates all trigger conditions and inserts any newly earned badges
- Level title lookup: hardcoded map or DB table `(min_level, title)` e.g. `(1, Wanderer), (5, Explorer), (10, Adventurer), (20, Champion)...`
- Weekly leaderboard query: `SELECT user_id, SUM(xp_earned) FROM user_quests WHERE completed_at > now() - interval '7 days' GROUP BY user_id` — needs `xp_earned` column on `user_quests` (currently XP is only on profiles)
- New column on `user_quests`: `xp_earned (int)` — record XP awarded at completion time (so leaderboard doesn't rely on profile.xp which is cumulative)

**UI:**
- Badge display on profile: icon grid with tooltip on hover
- Badge unlock toast/animation when a new badge is earned
- Leaderboard page or section: `/leaderboard` with weekly friend + global tabs

---

## Streaks & Daily Momentum System

Streaks are a **first-class feature**, not just a number on a profile. The goal is to make users feel the rhythm they've built — and genuinely not want to break it — without the system feeling punishing or anxiety-inducing.

### What streaks unlock over time
- Milestone rewards at meaningful thresholds (7 days, 30 days, 100 days, etc.)
- New challenge categories gated behind streak milestones
- Profile customization (streak flame colors, borders, badges)
- Access to special events or harder/rarer quests
- Higher XP multipliers on collaborative challenges
- Streak-holder status visible to friends

### Keeping it human (not punishing)
- **Grace days** — miss one day, streak doesn't reset. Earnable, not automatic (e.g., awarded at streak milestones or purchasable with earned currency).
- **Streak protection** — a longer mechanic: after N days, you bank one "shield" that absorbs a missed day automatically.
- **Momentum score** — a secondary metric alongside raw streak count. Momentum decays slower than streak (so a 30-day streak that breaks doesn't wipe out all visible progress). Shows users they've built something real even if they stumble.
- Gentle push notifications framed as opportunity ("Your next quest is waiting") not guilt ("You're about to lose your streak").

### Social visibility
- Friend streaks visible on their profiles and in the feed
- Feed event when a friend hits a milestone streak (7, 30, 100 days)
- Subtle leaderboard of current active streaks among friends
- Seeing a friend's long streak creates organic motivation — same mechanic as Snapchat streaks or Duolingo

### What needs to be built
**DB changes:**
- `profiles.streak` already exists
- `profiles.last_quest_date` already exists
- New columns on `profiles`:
  - `grace_days_remaining (int, default 0)` — spendable grace days
  - `streak_shield_count (int, default 0)` — auto-absorb shields banked at milestones
  - `momentum_score (float, default 0)` — decays slower than streak; separate from raw count
  - `longest_streak (int, default 0)` — all-time best, never resets

**Backend:**
- Streak logic in `completeQuest` action (already partially there): check `last_quest_date`, increment or reset streak, update `longest_streak` if new record, award grace day at milestone thresholds (7, 30, 100 days)
- Missed-day detection: Supabase Edge Function cron (runs at end of day): for each user whose `last_quest_date < today` and `streak > 0`, check for grace days or shields before resetting
- Momentum score update: on completion, `momentum_score = momentum_score * 0.95 + (xp_earned * 0.05)` — decays daily toward zero without completions
- Streak milestone rewards: badge award + grace day grant at 7, 30, 100 day thresholds

**UI:**
- Prominent streak display on dashboard header (flame icon + count)
- Streak milestone celebration screen (modal or full-screen animation) at thresholds
- Grace day indicator on dashboard: "You have 1 grace day available"
- Profile: show longest streak alongside current streak

### Open questions
- How many grace days max? (1 seems right — generous but not trivializing)
- Do grace days auto-apply or does the user have to manually use one?
- Is the streak count prominent (Duolingo-style, always visible) or subtle?
- Should there be a "streak recovery" mechanic for long-time users who fall off? (e.g., complete 3 days in a row to restore a broken streak)
- Does missing a day reset to zero, or does it drop to a "protected minimum" after long streaks?

---

## AI Integration (Phase 3+)

- **Photo validation** — Claude Vision or GPT-4V: "Does this photo show someone doing [quest description]?"
- **Quest generation** — Claude generates new quests on demand, filtered by category + difficulty + safety
- **Quest moderation** — AI screens user-submitted quest ideas for safety/appropriateness
- **Personalized quests** — AI generates quests based on your history, location, preferences

### What needs to be built
**Infrastructure:**
- Install `@anthropic-ai/sdk` in `app/`
- Add `ANTHROPIC_API_KEY` to `.env.local` and Vercel env vars
- All Claude API calls must go through a Server Action or API Route — never expose the key client-side

**Photo validation:**
- Server Action: `validateQuestPhoto(userQuestId)` — fetches the stored image URL, downloads the image, sends to Claude Vision with a prompt like: `"The user was supposed to: [quest description]. Does this photo show evidence of that? Reply with PASS or FAIL and a one-sentence reason."`
- Write result to `quest_validations` table
- Trigger automatically after photo upload, or as a fallback if no friends validate within 24h

**Quest generation (admin tooling first):**
- Internal admin route `/admin/generate-quests` — protected by a service-role check
- Form: select category, difficulty, count → calls Claude → previews generated quests → approve to insert into `quests` table
- Prompt includes existing quest titles to avoid duplicates

**Personalized quest generation:**
- On quest assignment, if user has 20+ completions, optionally call Claude with: `"User's most completed categories: X, Y. Generate a quest that fits."` — insert as a one-off quest for this user only
- New column on `quests`: `generated_for_user_id (uuid nullable)` — marks user-specific AI quests

**Dependencies:** `@anthropic-ai/sdk`, Supabase Storage (for photo access), Photo Proof System.

---

## Infrastructure Notes (for when we get there)

| Feature | What's needed |
|---|---|
| Photo uploads | Supabase Storage (bucket already planned) |
| AI photo validation | Claude API with vision, or OpenAI Vision |
| Push notifications | Expo Push (if mobile) or web push (PWA) |
| Real-time feed | Supabase Realtime subscriptions |
| Mobile app | React Native + Expo (shares most logic with Next.js) |

---

## DB columns already in place that support this

- `user_quests.proof_image_url` — ready for photo URL storage
- `user_quests.proof_text` — caption / description
- `quests.requires_proof` — already a boolean per quest
- `user_quests.completed_at` — timestamp of completion

---

## Skill Growth System

Rather than leaning on heavy RPG stats, the app tracks **real-life trait development** tied to the types of challenges a user actually completes. Traits are things like:

- **Confidence** — social and performance-based challenges
- **Discipline** — consistency, fitness, habit-building challenges
- **Curiosity** — learning, exploration, trying new things
- **Creativity** — artistic, expressive, problem-solving challenges
- **Social Comfort** — challenges that involve other people
- **Consistency** — sustained by streaks and return visits

The system is designed to show users a visible sense of real-life progression over months of activity — not "grinding levels" but a genuine reflection of who they're becoming. Traits grow gradually and organically based on behavior patterns, not points farming.

### What needs to be built
**DB changes:**
- New table: `skill_definitions (id, slug, name, description, icon)` — seeded with 6 core traits (Confidence, Discipline, Curiosity, Creativity, Social Comfort, Consistency)
- New table: `category_skill_weights (category_id, skill_id, weight float)` — maps quest categories to trait contributions (e.g. "Social" category → Confidence +0.6, Social Comfort +0.8)
- New table: `user_skills (user_id, skill_id, score float, updated_at)` — one row per user per skill; score grows 0–100 over time

**Backend:**
- On `completeQuest`: look up the completed quest's category, find its `category_skill_weights`, increment the matching `user_skills` rows by a small amount (e.g. +0.5 to +2.0 depending on difficulty)
- Skill scores grow slowly on purpose — expect ~3–6 months of daily use to see significant movement
- Cap at 100; consider a "mastery" state at 100 that unlocks something

**UI:**
- Profile section: 6 trait bars or a hexagonal radar chart
- Show only traits with score > 0 initially (starts empty, fills in over time)
- Tooltip on each trait: "Grows from social and exploration challenges"
- Optional: visible to friends on profile, hidden trait scores if user prefers privacy

### Open questions
- How visible should traits be? (Subtle background stat vs. a prominent profile section?)
- How quickly should traits move? (Slow enough to feel meaningful, not gameable week-to-week)
- Should users be able to see which challenges contribute to which traits before accepting them?

---

## Personalized Identity Paths ("Classes" Without Feeling Like Classes)

Over time the app recognizes patterns in a user's completed challenges and subtly adapts recommendations to match their emerging identity. These are **soft identity paths** — never explicitly labeled as "classes" — that make the experience feel like the app truly understands who you are.

Example paths (internal labels only, never shown as-is to users):
- **Explorer** — outdoor, travel, discovery challenges
- **Creator** — artistic, expressive, maker challenges
- **Connector** — social, community, kindness challenges
- **Achiever** — fitness, discipline, performance challenges
- **Scholar** — learning, reading, skill-building challenges

The goal: challenge recommendations feel increasingly personal over time, and the app reflects who the user is *becoming* — not who they signed up as. The identity path is inferred, not chosen, which keeps it feeling authentic rather than like a profile-builder quiz.

### What needs to be built
**DB changes:**
- New column: `profiles.identity_path (text nullable)` — e.g. `explorer`, `creator`, `connector`; null until enough signal exists
- New column: `profiles.path_confidence (float)` — 0–1, how strong the signal is; only show path to user above a threshold (e.g. 0.6)
- No new quest columns needed — paths are inferred from existing `quest_categories`

**Backend:**
- Path computation function (runs after each quest completion): count completions per category over last 90 days → find dominant category cluster → map to path slug → update `profiles.identity_path` and `profiles.path_confidence`
- Quest assignment: once `path_confidence > 0.5`, weight quest pool to favor the user's path categories (2× weight for primary path, 1.5× for adjacent paths)
- Minimum signal threshold: 10 completed quests before path is computed at all

**UI:**
- Profile: subtle indicator once path is established — not labeled "class," more like a phrase: "You're becoming an Explorer" or "Your streak shows real discipline"
- No explicit path selection UI — the system watches behavior
- Settings: option to reset path (if user wants to shift direction)

### Open questions
- Should the user ever see their "path" explicitly, or just feel the personalization?
- How many completed challenges before the system has enough signal to adapt recommendations?
- Can users nudge their path by expressing preferences, or is it purely behavioral?

---

## Community Events & Shared Experiences

The app runs **platform-wide events** that create cultural moments — a shared experience happening across the entire user base at the same time.

Example events:
- "Try Something New Week" — every daily quest is outside your usual categories
- "Kindness Challenge Weekend" — all quests are acts of kindness or generosity
- "Offline Adventure Day" — no screens, go outside, document it in photos
- Seasonal themes (summer adventure month, winter creativity week)

Events create:
- Natural motivation from collective participation ("everyone is doing this right now")
- Social content spikes (feed lights up with similar quest completions)
- Discovery of new challenge types users wouldn't have tried otherwise
- A sense that the platform is **alive and constantly evolving**

### What needs to be built
**DB changes:**
- New table: `events (id, name, tagline, description, starts_at timestamptz, ends_at timestamptz, theme_category_id uuid nullable, banner_image_url text, is_active bool)`
- New table: `event_participants (event_id, user_id, joined_at)` — tracks who opted in
- New column: `user_quests.event_id (uuid nullable)` — marks which event (if any) a completion was part of

**Backend:**
- Quest assignment: during an active event, check if user has joined and optionally filter quest pool to the event's theme category
- Server action: `joinEvent(eventId)` — inserts into `event_participants`
- Event completion count: query `user_quests WHERE event_id = X AND completed_at IS NOT NULL` for live participant counts

**UI:**
- Event banner on dashboard when `events WHERE is_active = true` exists: name, tagline, days remaining, participant count, join button
- `/events` page: current event detail + past event archive
- Feed highlights event completions differently (event badge on the completion card)
- Admin: simple `/admin/events` page to create/schedule events

### Open questions
- How often? (Weekly micro-events? Monthly major events? Seasonal big ones?)
- Do events replace the daily quest or layer on top of it as optional?
- Community voting on upcoming event themes?

---

## Social Activity Feed & Progress Sharing

A **Strava-style feed** where completed challenges become social posts — not polished curated content, but authentic real-world moments.

Feed items could include:
- Completed quest with photo proof
- Streak milestones ("Day 14!")
- Badge unlocks
- Reactions and comments from friends
- Friends joining a collaborative challenge

The feed emphasizes **authenticity over performance** — the point is to see friends actually doing things in the real world, which creates organic motivation and social accountability. Seeing a friend complete a challenge you're both assigned creates a natural nudge to go do it yourself.

### What needs to be built
**DB changes:**
- Requires `friendships` table from Social / Party System
- New column: `user_quests.xp_earned (int)` — needed for accurate weekly XP leaderboard (cumulative `profiles.xp` can't be week-sliced)
- New table: `comments (id, user_quest_id, user_id, text, created_at)` — if text comments are added
- `reactions` table from Social / Party System covers emoji reactions

**Backend:**
- Feed query: `user_quests WHERE user_id IN (SELECT friend_ids) AND completed_at IS NOT NULL ORDER BY completed_at DESC LIMIT 50` — paginated
- Supabase Realtime subscription on `user_quests` for live feed updates (new completions appear without refresh)
- Shareable card: Vercel OG image endpoint (`/api/og/quest/[id]`) — generates a share image with quest title, username, photo

**UI:**
- New route: `/feed` — chronological list of friends' completions
- Each feed card: profile photo, username, quest title, proof photo, time ago, reaction bar, comment count
- Infinite scroll / load more (cursor-based pagination)
- Realtime: new card slides in at top when a friend completes a quest

**Dependencies:** Friends system must exist first. Reactions table from Social / Party System.

### Open questions
- Chronological feed or ranked/algorithmic?
- Can you comment with text, or reactions only (lower friction)?
- Can you share a completed quest as a Story-style card to Instagram/other platforms?
- How much of the feed is friends-only vs. global?

---

## Collaborative Challenges & Stranger Connections

Some challenges are marked **collaborative** — they can be completed with a friend or matched with a nearby stranger on the platform. Completing a challenge with someone else gives a bonus XP multiplier and unlocks unique memories.

This is one of the most differentiating features: it transforms Side Quest from a solo habit app into a **platform for genuine human connection**. Examples:

- "Find someone new and grab coffee" — pairs two users in the same city
- "Teach someone something you know" — match based on complementary skills
- "Explore a neighborhood you've never been to — with a partner"

The mechanic reinforces that experiences become more meaningful when shared. Over time, the collaborative layer could evolve into an organic community of people who met through shared real-world challenges.

### What needs to be built
**DB changes:**
- New column: `quests.is_collaborative (bool, default false)` — flags quests that support partner completion
- New table: `collab_sessions (id, quest_id, initiator_id, partner_id nullable, status: open|matched|completed|expired, created_at, expires_at)`
- New table: `collab_completions (session_id, user_id, user_quest_id, completed_at)` — both users must have a row for the session to count as complete
- New table: `reports (id, reporter_id, reported_user_id, reason, created_at)` — safety reporting
- `friendships` table with `status: blocked` handles blocking (already in Social / Party System)
- Optional: `profiles.location_city (text)`, `profiles.matching_opt_in (bool, default false)` — for location-based matching

**Backend:**
- Server action: `joinCollabQueue(questId)` — inserts into `collab_sessions` as open; looks for an existing open session for the same quest and matches if found
- Matching algorithm (MVP): find oldest open session for the same quest → match → notify both users
- Session expiry: Supabase cron job expires unmatched sessions after 24h
- Bonus XP: if both partners complete → `xp_earned * 1.5` for each
- Reporting: server action `reportUser(userId, reason)` — inserts into `reports`; auto-block after report

**UI:**
- Collaborative quest indicator on quest card: "This quest can be done with a partner"
- "Find a partner" button → shows queue status ("Looking for a partner…") or match confirmation
- Match notification: push notification or in-app alert when matched
- Shared completion screen: both users see each other's proof photos side by side
- Report button on any user profile (accessible from feed, party, or match screens)

**Safety requirements (must ship with the feature, not after):**
- Opt-in only for stranger matching (never automatic)
- Report flow: 3 reports → manual review queue; auto-block between reporter and reported
- No location data more specific than city-level shared between users

### Open questions
- Opt-in or opt-out for stranger matching? (Must be opt-in for safety)
- How is matching done? (Location proximity? Shared interests? Random within a city?)
- Safety considerations: verification, reporting, blocking
- Do both users need to be on the platform, or can you invite someone who isn't?

---

## Parking Lot (raw ideas, unsorted)

- Streaks that reset if you miss a day (harsh mode) vs. forgiveness mechanic
- "Rest day" token — skip one day without breaking streak, earned by long streaks
- Quest packs curated by influencers / communities
- Public quest walls (see what strangers completed today)
- Integration with Apple Health / Google Fit for fitness quests
- Shareable "quest card" image for Instagram Stories

---

## Memories

A personal archive of everything you've done — driven by photos.

The core idea: after completing enough quests, you should be able to scroll back through your history and actually *see* your life. Not a list of text entries — a photo timeline. Every completed quest with a photo becomes a memory. Think of it like a life scrapbook built automatically from the challenges you've finished.

**The experience:**
- A dedicated `/memories` page (or section on your profile) that shows a scrollable photo grid sorted by date
- Tap any photo → full-screen view with the quest title, date, your caption, and who reacted to it
- Filter by category (Fitness, Social, Creative, etc.) or date range
- Eventually: an "On This Day" resurface — "You did this one year ago today"

**What makes it meaningful:**
- It's a record of real things you actually did in the world, not digital achievements
- Over months of use it becomes genuinely personal — something you'd want to revisit
- Seeing your own history creates a motivation loop to keep going and keep documenting

**Dependencies:** Photo Proof (M2) must ship first — no photos, no memories. The DB column `user_quests.visibility` (public | friends | private) controls who can see each memory and will be added in M9.

**See also:** The "BeReal-Style Memories" section above has the full technical breakdown (DB changes, backend queries, UI spec).
