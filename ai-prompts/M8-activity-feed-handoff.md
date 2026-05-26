# M8 — Activity Feed: Agent Execution Handoff

> Self-contained. Do not ask for clarification — all decisions are made. Execute in order, verify at the end, update the logs.

---

## Project Context

- **Repo:** `C:\Users\jwmil\dev\side-quest`
- **Next.js app:** lives in `app/` subfolder. All `npm` commands run inside `app/`.
- **Framework:** Next.js App Router, Tailwind CSS, TypeScript
- **Backend:** Supabase (DB + Auth + RLS). Use the Supabase MCP tool for all DB changes.
- **Supabase client:** `@/lib/supabase/server` for server components and server actions. `@/lib/supabase/client` for client components.
- **Server actions:** `'use server'` at top of file. Use hidden form inputs to pass parameters (not `.bind()`). See existing `app/app/actions.ts` for the pattern.
- **Route protection:** handled globally in `middleware.ts` — no per-page redirect needed.
- **Color palette:** zinc-950 background, zinc-900 cards, zinc-800 borders, amber-400/500 accent, emerald-400 success, red-500 danger.
- **Session protocol:** Plan is already approved. Do not re-plan. Execute and verify.

---

## What Is Already Built

- Auth (login, signup, logout) — `app/app/(auth)/`
- Dashboard with daily quest assignment + completion — `app/app/page.tsx` + `app/app/actions.ts`
- Profile page — `app/app/profile/page.tsx`
- Edit profile — `app/app/profile/edit/page.tsx`
- Public profile — `app/app/profile/[username]/page.tsx`
- Friends system (search, send/accept/decline requests, block/unblock, remove) — `app/app/friends/`
- DB tables in use: `profiles`, `quests`, `user_quests`, `friendships`, `levels`

### Current nav situation
Every page has its own copy-pasted `<header>` block. This is being replaced by a shared component in this session.

---

## Decisions Already Made — Do Not Revisit

| Decision | Answer |
|---|---|
| Photos in feed | Not in M8. Feed cards are text-only. Photo slot added when M2 ships. |
| Completion gate | `requires_proof = true` quests → `validation_status = 'pending'`, no XP. Others → `completed_at` set immediately, XP awarded. |
| Realtime | Deferred. Manual page refresh only. |
| Reaction UX | Server action + full page reload. No client component needed. |
| Own completions in feed | Yes — your own completed quests appear in your feed. |
| Blocked users | Excluded from feed. |
| Pagination | LIMIT 50, no load-more. |
| Comment count on cards | Omit entirely for M8. Comments UI is M10. |
| Preset reaction emojis | 🔥 💪 👏 😂 ❤️ |

---

## Step 1 — DB Changes (Supabase MCP)

Run these SQL statements via the Supabase MCP tool. Run them in order.

### 1a. Add `validation_status` to `user_quests`

```sql
ALTER TABLE user_quests
  ADD COLUMN IF NOT EXISTS validation_status text NOT NULL DEFAULT 'approved'
  CHECK (validation_status IN ('pending', 'approved', 'rejected'));
```

### 1b. Create `reactions` table

```sql
CREATE TABLE IF NOT EXISTS reactions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_quest_id uuid NOT NULL REFERENCES user_quests(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  emoji text NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  UNIQUE (user_quest_id, user_id)
);

ALTER TABLE reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read reactions"
  ON reactions FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can insert their own reactions"
  ON reactions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own reactions"
  ON reactions FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own reactions"
  ON reactions FOR DELETE TO authenticated USING (auth.uid() = user_id);
```

### 1c. Create `comments` table (scaffold only — UI ships in M10)

```sql
CREATE TABLE IF NOT EXISTS comments (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_quest_id uuid NOT NULL REFERENCES user_quests(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  text text NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read comments"
  ON comments FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can insert their own comments"
  ON comments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own comments"
  ON comments FOR DELETE TO authenticated USING (auth.uid() = user_id);
```

---

## Step 2 — Update `completeQuest` action

File: `app/app/actions.ts`

Replace the entire `completeQuest` function with the version below. The only change is:
- Fetch `requires_proof` from the quest
- If `requires_proof = true`: set `validation_status = 'pending'`, do NOT set `completed_at`, do NOT award XP
- If `requires_proof = false`: existing behavior (set `completed_at`, award XP, `validation_status = 'approved'`)

```typescript
export async function completeQuest(formData: FormData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const userQuestId = formData.get('userQuestId') as string
  const proofText = (formData.get('proofText') as string) || null

  const { data: userQuest } = await supabase
    .from('user_quests')
    .select('id, quests(xp_reward, requires_proof)')
    .eq('id', userQuestId)
    .eq('user_id', user.id)
    .is('completed_at', null)
    .neq('validation_status', 'pending')
    .single()

  if (!userQuest) return

  const quest = userQuest.quests as unknown as { xp_reward: number; requires_proof: boolean } | null
  const xpReward = quest?.xp_reward ?? 10
  const requiresProof = quest?.requires_proof ?? false

  if (requiresProof) {
    await supabase
      .from('user_quests')
      .update({ validation_status: 'pending', proof_text: proofText })
      .eq('id', userQuestId)
    revalidatePath('/')
    return
  }

  await supabase
    .from('user_quests')
    .update({
      completed_at: new Date().toISOString(),
      proof_text: proofText,
      validation_status: 'approved',
    })
    .eq('id', userQuestId)

  const { data: profile } = await supabase
    .from('profiles')
    .select('xp, level, streak, last_quest_date')
    .eq('id', user.id)
    .single()

  const newXp = (profile?.xp ?? 0) + xpReward
  const newLevel = Math.floor(newXp / 100) + 1
  const today = new Date().toISOString().split('T')[0]
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]
  const newStreak =
    profile?.last_quest_date === yesterday ? (profile?.streak ?? 0) + 1 : 1

  await supabase
    .from('profiles')
    .update({ xp: newXp, level: newLevel, streak: newStreak, last_quest_date: today })
    .eq('id', user.id)

  revalidatePath('/')
}
```

---

## Step 3 — Update Dashboard to handle `pending` state

File: `app/app/page.tsx`

The dashboard query needs to also fetch `validation_status`. Update the select in `existingUserQuest`:

Change:
```typescript
.select('id, completed_at, proof_text, quests(title, description, xp_reward, difficulty, requires_proof)')
```
To:
```typescript
.select('id, completed_at, proof_text, validation_status, quests(title, description, xp_reward, difficulty, requires_proof)')
```

Update the `UserQuest` type to include `validation_status`:
```typescript
type UserQuest = {
  id: string
  completed_at: string | null
  proof_text: string | null
  validation_status: string
  quests: Quest
}
```

Also update the same select inside the `if (!userQuest)` insert block to match.

Then update the completion check:
```typescript
const isCompleted = !!userQuest?.completed_at
const isPending = userQuest?.validation_status === 'pending'
```

Update the quest card JSX — replace the current completed/form conditional with a three-way check:
```tsx
{isCompleted ? (
  <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium pt-2 border-t border-zinc-800">
    <span>Quest complete!</span>
    <span className="text-zinc-600">Come back tomorrow for your next quest.</span>
  </div>
) : isPending ? (
  <div className="flex items-center gap-2 text-amber-400 text-sm font-medium pt-2 border-t border-zinc-800">
    <span>Submitted — awaiting validation.</span>
    <span className="text-zinc-600">Friends can approve your completion.</span>
  </div>
) : (
  <form action={completeQuest} className="flex flex-col gap-3 pt-4 border-t border-zinc-800">
    <input type="hidden" name="userQuestId" value={userQuest!.id} />
    <textarea
      name="proofText"
      placeholder={
        quest.requires_proof
          ? 'Describe how you completed it (required)'
          : 'Describe how you completed it (optional)'
      }
      required={quest.requires_proof}
      rows={3}
      className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500 transition-colors resize-none"
    />
    <button
      type="submit"
      className="self-start bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold rounded px-5 py-2 text-sm transition-colors cursor-pointer"
    >
      Complete Quest
    </button>
  </form>
)}
```

---

## Step 4 — Create shared `AppHeader` component

Create new file: `app/app/components/AppHeader.tsx`

```typescript
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { logout } from '@/app/actions'

export function AppHeader() {
  const pathname = usePathname()

  function navClass(href: string) {
    const isActive = pathname === href || (href !== '/' && pathname.startsWith(href))
    return isActive
      ? 'text-sm text-zinc-100 font-medium transition-colors'
      : 'text-sm text-zinc-400 hover:text-zinc-200 transition-colors'
  }

  return (
    <header className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
      <Link href="/" className="text-xl font-bold text-amber-400 tracking-widest uppercase">
        Side Quest
      </Link>
      <nav className="flex items-center gap-4">
        <Link href="/" className={navClass('/')}>
          Dashboard
        </Link>
        <Link href="/feed" className={navClass('/feed')}>
          Feed
        </Link>
        <Link href="/friends" className={navClass('/friends')}>
          Friends
        </Link>
        <Link href="/profile" className={navClass('/profile')}>
          Profile
        </Link>
        <form action={logout}>
          <button
            type="submit"
            className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
          >
            Log out
          </button>
        </form>
      </nav>
    </header>
  )
}
```

---

## Step 5 — Replace hardcoded headers in all existing pages

For each file below, remove the entire `<header>...</header>` block and its imports (`logout`, any nav `Link` imports used only for the header), and replace with `<AppHeader />`.

Add this import to each file:
```typescript
import { AppHeader } from '@/app/components/AppHeader'
```

Remove the `logout` import from each file (it's now inside AppHeader). Keep any other `Link` imports that are used in the page body.

### Files to update:
1. `app/app/page.tsx` (Dashboard)
2. `app/app/friends/page.tsx`
3. `app/app/profile/page.tsx`
4. `app/app/profile/edit/page.tsx`
5. `app/app/profile/[username]/page.tsx`

Pattern — before:
```tsx
<div className="min-h-screen bg-zinc-950 text-zinc-100">
  <header className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
    <h1 className="text-xl font-bold text-amber-400 tracking-widest uppercase">Side Quest</h1>
    <div className="flex items-center gap-4">
      {/* various nav links */}
      <form action={logout}>...</form>
    </div>
  </header>
  <main ...>
```

Pattern — after:
```tsx
<div className="min-h-screen bg-zinc-950 text-zinc-100">
  <AppHeader />
  <main ...>
```

---

## Step 6 — Create feed server action

Create new file: `app/app/feed/actions.ts`

```typescript
'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

export async function addReaction(formData: FormData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const userQuestId = formData.get('userQuestId') as string
  const emoji = formData.get('emoji') as string

  if (!userQuestId || !emoji) return

  const { data: existing } = await supabase
    .from('reactions')
    .select('id, emoji')
    .eq('user_quest_id', userQuestId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (existing) {
    if (existing.emoji === emoji) {
      await supabase.from('reactions').delete().eq('id', existing.id)
    } else {
      await supabase.from('reactions').update({ emoji }).eq('id', existing.id)
    }
  } else {
    await supabase.from('reactions').insert({
      user_quest_id: userQuestId,
      user_id: user.id,
      emoji,
    })
  }

  revalidatePath('/feed')
}
```

---

## Step 7 — Create the feed page

Create new file: `app/app/feed/page.tsx`

```typescript
import { createClient } from '@/lib/supabase/server'
import { AppHeader } from '@/app/components/AppHeader'
import { addReaction } from './actions'

const DIFFICULTY_STYLES: Record<string, string> = {
  easy: 'bg-emerald-500/20 text-emerald-400',
  medium: 'bg-yellow-500/20 text-yellow-400',
  hard: 'bg-red-500/20 text-red-400',
}

const PRESET_EMOJIS = ['🔥', '💪', '👏', '😂', '❤️']

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

type Reaction = { id: string; emoji: string; user_id: string }
type FeedItem = {
  id: string
  completed_at: string
  proof_text: string | null
  user_id: string
  profiles: { username: string } | null
  quests: { title: string; difficulty: string; xp_reward: number } | null
  reactions: Reaction[]
}

export default async function FeedPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Get all friendships for this user
  const { data: rawFriendships } = await supabase
    .from('friendships')
    .select('requester_id, addressee_id, status')
    .or(`requester_id.eq.${user!.id},addressee_id.eq.${user!.id}`)

  const friendships = rawFriendships ?? []

  const acceptedFriendIds = friendships
    .filter((f) => f.status === 'accepted')
    .map((f) => (f.requester_id === user!.id ? f.addressee_id : f.requester_id))

  const blockedIds = new Set(
    friendships
      .filter((f) => f.status === 'blocked')
      .map((f) => (f.requester_id === user!.id ? f.addressee_id : f.requester_id))
  )

  const feedUserIds = [user!.id, ...acceptedFriendIds].filter((id) => !blockedIds.has(id))

  const { data: raw } = await supabase
    .from('user_quests')
    .select(
      'id, completed_at, proof_text, user_id, profiles!user_id(username), quests(title, difficulty, xp_reward), reactions(id, emoji, user_id)'
    )
    .in('user_id', feedUserIds)
    .eq('validation_status', 'approved')
    .not('completed_at', 'is', null)
    .order('completed_at', { ascending: false })
    .limit(50)

  const feedItems = (raw ?? []) as unknown as FeedItem[]

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <AppHeader />

      <main className="max-w-2xl mx-auto px-6 py-12 flex flex-col gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
          Activity Feed
        </h2>

        {feedItems.length === 0 ? (
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg px-6 py-12 text-center">
            <p className="text-zinc-500 text-sm">No activity yet — add some friends to see their quests here.</p>
          </div>
        ) : (
          feedItems.map((item) => {
            const reactionCounts: Record<string, { count: number; myReaction: boolean }> = {}
            for (const r of item.reactions) {
              if (!reactionCounts[r.emoji]) reactionCounts[r.emoji] = { count: 0, myReaction: false }
              reactionCounts[r.emoji].count++
              if (r.user_id === user!.id) reactionCounts[r.emoji].myReaction = true
            }

            const diffStyle =
              DIFFICULTY_STYLES[item.quests?.difficulty ?? 'easy'] ?? DIFFICULTY_STYLES.easy
            const isMine = item.user_id === user!.id

            return (
              <div key={item.id} className="bg-zinc-900 border border-zinc-800 rounded-lg p-5">
                {/* Card header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <a
                      href={`/profile/${item.profiles?.username}`}
                      className="text-sm font-semibold hover:text-amber-400 transition-colors"
                    >
                      {isMine ? 'You' : item.profiles?.username ?? 'Unknown'}
                    </a>
                    <span className="text-zinc-600 text-xs">completed a quest</span>
                  </div>
                  <span className="text-xs text-zinc-600">{timeAgo(item.completed_at)}</span>
                </div>

                {/* Quest info */}
                <div className="mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium text-zinc-100">{item.quests?.title}</p>
                    {item.quests?.difficulty && (
                      <span className={`text-xs px-2 py-0.5 rounded uppercase tracking-wider font-semibold ${diffStyle}`}>
                        {item.quests.difficulty}
                      </span>
                    )}
                    <span className="text-xs text-amber-400 font-semibold ml-auto">
                      +{item.quests?.xp_reward ?? 0} XP
                    </span>
                  </div>
                  {item.proof_text && (
                    <p className="text-xs text-zinc-500 mt-1.5 italic">"{item.proof_text}"</p>
                  )}
                </div>

                {/* Reaction bar */}
                <div className="flex items-center gap-1 pt-3 border-t border-zinc-800 flex-wrap">
                  {PRESET_EMOJIS.map((emoji) => {
                    const data = reactionCounts[emoji]
                    const active = data?.myReaction ?? false
                    return (
                      <form key={emoji} action={addReaction}>
                        <input type="hidden" name="userQuestId" value={item.id} />
                        <input type="hidden" name="emoji" value={emoji} />
                        <button
                          type="submit"
                          className={`flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors cursor-pointer ${
                            active
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                          }`}
                        >
                          <span>{emoji}</span>
                          {data?.count ? <span>{data.count}</span> : null}
                        </button>
                      </form>
                    )
                  })}
                </div>
              </div>
            )
          })
        )}
      </main>
    </div>
  )
}
```

---

## Step 8 — Verify

1. Start the dev server: `cd app && npm run dev`
2. Check these routes respond:
   - `GET /` → 200 (dashboard, AppHeader visible with Feed link)
   - `GET /feed` → 200 (feed page renders)
   - `GET /friends` → 200 (AppHeader visible)
   - `GET /profile` → 200 (AppHeader visible)
3. Functional test with two test accounts:
   - Log in as user A. Complete today's quest (non-hard, so it completes immediately).
   - Log in as user B (who is friends with A). Navigate to `/feed`. User A's completion should appear.
   - React with an emoji. Page reloads. Emoji shows with count 1.
   - React with the same emoji again. Page reloads. Emoji count returns to 0 (toggled off).
4. Hard quest pending state: if any quest has `requires_proof = true` in the DB, completing it should show "Submitted — awaiting validation" on the dashboard instead of the form.

---

## Step 9 — Update session logs

### Update `CLAUDE.md`

In the **Current Status** section, change:
- `**Next task:** M8 — Activity Feed...`
→ `**Next task:** M4 — Streaks Complete`

Add a new row to the **Session Log** table:
```
| 2026-05-25 | M8 Activity Feed complete. Global AppHeader component. reactions + comments tables. validation_status on user_quests. completeQuest branches on requires_proof. /feed with emoji reactions. |
```

Update the **Completed so far** line to include: `activity feed (/feed), reactions, global nav component`.

### Update `WORKFLOW.md`

In the **Current Module Status** table, change M8 from `Not started` → `**Complete**`.

### Update memory file

Update `C:\Users\jwmil\.claude\projects\C--Users-jwmil-dev-side-quest\memory\project_session_progress.md`:
- Mark M8 complete
- Note new tables: `reactions`, `comments`
- Note new column: `user_quests.validation_status`
- Set next task to M4

---

## Notes / Known Deferred Items

- **Realtime feed updates** — tracked in `TODO_LATER.md`. Not in scope for M8.
- **Optimistic reactions** — tracked in `TODO_LATER.md`. Currently full-page reload.
- **Photo in feed cards** — will slot in when M2 (Photo Proof) ships. The feed card div already has a clear section break where the photo would go (between quest info and reaction bar).
- **Comment count** — `comments` table is scaffolded. UI ships in M10.
- **Hard quest approval flow** — pending quests are shown in the dashboard. The approval mechanic (friend tapping approve) is part of M2.
