import { createClient } from '@/lib/supabase/server'
import { logout, completeQuest } from '@/app/actions'
import Link from 'next/link'

type Quest = {
  title: string
  description: string | null
  xp_reward: number
  difficulty: string
  requires_proof: boolean
}

type UserQuest = {
  id: string
  completed_at: string | null
  proof_text: string | null
  quests: Quest
}

const DIFFICULTY_STYLES: Record<string, string> = {
  easy: 'bg-emerald-500/20 text-emerald-400',
  medium: 'bg-yellow-500/20 text-yellow-400',
  hard: 'bg-red-500/20 text-red-400',
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const today = new Date().toISOString().split('T')[0]

  const [{ data: profile }, { data: existingUserQuest }] = await Promise.all([
    supabase
      .from('profiles')
      .select('username, level, xp, streak')
      .eq('id', user!.id)
      .single(),
    supabase
      .from('user_quests')
      .select('id, completed_at, proof_text, quests(title, description, xp_reward, difficulty, requires_proof)')
      .eq('user_id', user!.id)
      .eq('assigned_date', today)
      .maybeSingle(),
  ])

  let userQuest = existingUserQuest as UserQuest | null

  if (!userQuest) {
    const { count } = await supabase
      .from('quests')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true)

    if (count && count > 0) {
      const offset = Math.floor(Math.random() * count)
      const { data: questRow } = await supabase
        .from('quests')
        .select('id')
        .eq('is_active', true)
        .range(offset, offset)
        .single()

      if (questRow) {
        const { data: newUserQuest } = await supabase
          .from('user_quests')
          .insert({ user_id: user!.id, quest_id: questRow.id, assigned_date: today })
          .select('id, completed_at, proof_text, quests(title, description, xp_reward, difficulty, requires_proof)')
          .single()

        userQuest = newUserQuest as UserQuest | null
      }
    }
  }

  const quest = userQuest?.quests ?? null
  const isCompleted = !!userQuest?.completed_at
  const xpIntoLevel = (profile?.xp ?? 0) % 100
  const xpPercent = Math.min(xpIntoLevel, 100)
  const difficultyStyle =
    DIFFICULTY_STYLES[quest?.difficulty ?? 'easy'] ?? DIFFICULTY_STYLES.easy

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-amber-400 tracking-widest uppercase">Side Quest</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-zinc-500">{user!.email}</span>
          <Link href="/friends" className="text-sm text-zinc-400 hover:text-zinc-200 transition-colors">
            Friends
          </Link>
          <Link href="/profile" className="text-sm text-zinc-400 hover:text-zinc-200 transition-colors">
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
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-12 flex flex-col gap-6">
        {/* Profile */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold">{profile?.username ?? 'Adventurer'}</h2>
              <p className="text-sm text-amber-400 font-medium">Level {profile?.level ?? 1}</p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-amber-400">{profile?.xp ?? 0}</p>
              <p className="text-xs text-zinc-500 uppercase tracking-wider">Total XP</p>
            </div>
          </div>
          <div className="w-full bg-zinc-800 rounded-full h-1.5">
            <div
              className="bg-amber-400 h-1.5 rounded-full transition-all"
              style={{ width: `${xpPercent}%` }}
            />
          </div>
          <div className="flex justify-between mt-1">
            <p className="text-xs text-zinc-500">{xpIntoLevel}/100 XP to next level</p>
            {(profile?.streak ?? 0) > 0 && (
              <p className="text-xs text-amber-500">{profile?.streak}-day streak</p>
            )}
          </div>
        </div>

        {/* Daily quest */}
        {quest ? (
          <div
            className={`bg-zinc-900 rounded-lg p-6 border ${
              isCompleted ? 'border-emerald-900/50' : 'border-amber-900/40'
            }`}
          >
            <div className="flex items-center gap-2 mb-4 flex-wrap">
              <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded uppercase tracking-wider font-semibold">
                Daily Quest
              </span>
              <span
                className={`text-xs px-2 py-0.5 rounded uppercase tracking-wider font-semibold ${difficultyStyle}`}
              >
                {quest.difficulty}
              </span>
              <span className="ml-auto text-xs text-amber-400 font-semibold">
                +{quest.xp_reward} XP
              </span>
            </div>

            <h3 className="text-lg font-semibold mb-2">{quest.title}</h3>
            {quest.description && (
              <p className="text-sm text-zinc-400 mb-4">{quest.description}</p>
            )}

            {isCompleted ? (
              <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium pt-2 border-t border-zinc-800">
                <span>Quest complete!</span>
                <span className="text-zinc-600">Come back tomorrow for your next quest.</span>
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
          </div>
        ) : (
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6">
            <p className="text-zinc-500 text-sm">No quests available right now. Check back soon.</p>
          </div>
        )}
      </main>
    </div>
  )
}
