# Bugs to Fix

Known issues found during testing. Fix before shipping to production.

---

## Profile

- ~~**Longest streak not shown when it equals current streak**~~ **FIXED 2026-05-25**

## Feed

- **Empty feed state is too generic** — "No activity yet — add some friends to see their quests here." shows even when you have friends but they haven't completed any quests yet. Should distinguish: no friends → prompt to add friends; has friends but no activity → "Your friends haven't completed any quests yet." — On `/profile`, the stats row shows "Current Streak" and "Longest Streak" as separate values. If a user's current streak IS their longest streak, `longest_streak` is never updated to match `streak`, so the longest streak card shows a stale (lower) value. The `completeQuest` action needs to update `longest_streak` whenever `newStreak > profile.longest_streak`.
  - File: `app/app/actions.ts` → `completeQuest`
  - Fix: add `longest_streak: Math.max(newStreak, profile?.longest_streak ?? 0)` to the profiles update payload.

