import { createClient } from '@/lib/supabase/server'
import { logout } from '@/app/actions'
import Link from 'next/link'

type QuestHistory = {
  id: string
  assigned_date: string
  completed_at: string | null
  quests: {
    title: string
    difficulty: string
    xp_reward: number
  }
}

const DIFFICULTY_STYLES: Record<string, string> = {
  easy: 'bg-emerald-500/20 text-emerald-400',
  medium: 'bg-yellow-500/20 text-yellow-400',
  hard: 'bg-red-500/20 text-red-400',
}

export default async function ProfilePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const email = user?.email ?? ''

  const [{ data: profile }, { data: history }] = await Promise.all([
    supabase
      .from('profiles')
      .select('username, level, xp, streak, longest_streak')
      .eq('id', user!.id)
      .single(),
    supabase
      .from('user_quests')
      .select('id, assigned_date, completed_at, quests(title, difficulty, xp_reward)')
      .eq('user_id', user!.id)
      .order('assigned_date', { ascending: false })
      .limit(50),
  ])

  const { data: levelRow } = await supabase
    .from('levels')
    .select('title')
    .eq('level', profile?.level ?? 1)
    .single()

  const levelTitle = levelRow?.title ?? 'Wanderer'
  const xp = profile?.xp ?? 0
  const xpIntoLevel = xp % 100
  const xpPercent = Math.min(xpIntoLevel, 100)
  const streak = profile?.streak ?? 0
  const longestStreak = profile?.longest_streak ?? 0
  const questHistory = (history ?? []) as unknown as QuestHistory[]
  const completedCount = questHistory.filter((q) => q.completed_at).length

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-amber-400 tracking-widest uppercase">Side Quest</h1>
        <div className="flex items-center gap-4">
          <Link href="/" className="text-sm text-zinc-400 hover:text-zinc-200 transition-colors">
            Dashboard
          </Link>
          <Link href="/friends" className="text-sm text-zinc-400 hover:text-zinc-200 transition-colors">
            Friends
          </Link>
          <form action={logout}>
            <button
              type="submit"
              className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
            >
              Log out
            </button>
          </form>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-12 flex flex-col gap-6">
        {/* Profile card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6">
          <div className="flex items-start justify-between mb-5">
            <div>
              <h2 className="text-2xl font-bold">{profile?.username ?? 'Adventurer'}</h2>
              <p className="text-amber-400 font-medium mt-0.5">{levelTitle}</p>
              <p className="text-xs text-zinc-500 mt-0.5">Level {profile?.level ?? 1}</p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-amber-400">{xp}</p>
              <p className="text-xs text-zinc-500 uppercase tracking-wider">Total XP</p>
            </div>
          </div>

          {/* XP bar */}
          <div className="w-full bg-zinc-800 rounded-full h-1.5 mb-1">
            <div
              className="bg-amber-400 h-1.5 rounded-full transition-all"
              style={{ width: `${xpPercent}%` }}
            />
          </div>
          <p className="text-xs text-zinc-500 mb-5">{xpIntoLevel}/100 XP to next level</p>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-zinc-800 rounded-lg p-3 text-center">
              <p className="text-xl font-bold text-amber-400">{streak}</p>
              <p className="text-xs text-zinc-500 mt-0.5">Current Streak</p>
            </div>
            <div className="bg-zinc-800 rounded-lg p-3 text-center">
              <p className="text-xl font-bold text-amber-400">{longestStreak}</p>
              <p className="text-xs text-zinc-500 mt-0.5">Longest Streak</p>
            </div>
            <div className="bg-zinc-800 rounded-lg p-3 text-center">
              <p className="text-xl font-bold text-amber-400">{completedCount}</p>
              <p className="text-xs text-zinc-500 mt-0.5">Quests Done</p>
            </div>
          </div>
        </div>

        {/* Account info */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
              Account
            </h3>
            <Link
              href="/profile/edit"
              className="text-xs text-amber-400 hover:text-amber-300 font-medium transition-colors"
            >
              Edit Profile
            </Link>
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-500 uppercase tracking-wider">Username</span>
              <span className="text-sm font-medium text-zinc-100">@{profile?.username ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-500 uppercase tracking-wider">Email</span>
              <span className="text-sm text-zinc-400">{email}</span>
            </div>
          </div>
        </div>

        {/* Quest history */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg">
          <div className="px-6 py-4 border-b border-zinc-800">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-zinc-400">
              Quest History
            </h3>
          </div>

          {questHistory.length === 0 ? (
            <div className="px-6 py-8 text-center">
              <p className="text-zinc-500 text-sm">No quests yet. Head to the dashboard to start!</p>
            </div>
          ) : (
            <ul className="divide-y divide-zinc-800">
              {questHistory.map((entry) => {
                const quest = entry.quests
                const diffStyle =
                  DIFFICULTY_STYLES[quest?.difficulty ?? 'easy'] ?? DIFFICULTY_STYLES.easy
                const isCompleted = !!entry.completed_at
                return (
                  <li key={entry.id} className="px-6 py-4 flex items-center gap-4">
                    {/* Completion indicator */}
                    <div
                      className={`w-2 h-2 rounded-full flex-shrink-0 ${
                        isCompleted ? 'bg-emerald-400' : 'bg-zinc-700'
                      }`}
                    />

                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          isCompleted ? 'text-zinc-100' : 'text-zinc-500'
                        }`}
                      >
                        {quest?.title ?? 'Unknown quest'}
                      </p>
                      <p className="text-xs text-zinc-600 mt-0.5">{entry.assigned_date}</p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      {quest?.difficulty && (
                        <span
                          className={`text-xs px-2 py-0.5 rounded uppercase tracking-wider font-semibold ${diffStyle}`}
                        >
                          {quest.difficulty}
                        </span>
                      )}
                      {isCompleted && (
                        <span className="text-xs text-amber-400 font-semibold">
                          +{quest?.xp_reward ?? 0} XP
                        </span>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </main>
    </div>
  )
}
