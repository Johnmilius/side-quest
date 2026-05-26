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
            <p className="text-zinc-500 text-sm">
              No activity yet — add some friends to see their quests here.
            </p>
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
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <a
                      href={isMine ? '/profile' : `/profile/${item.profiles?.username}`}
                      className="text-sm font-semibold hover:text-amber-400 transition-colors"
                    >
                      {isMine ? 'You' : item.profiles?.username ?? 'Unknown'}
                    </a>
                    <span className="text-zinc-600 text-xs">completed a quest</span>
                  </div>
                  <span className="text-xs text-zinc-600">{timeAgo(item.completed_at)}</span>
                </div>

                <div className="mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium text-zinc-100">{item.quests?.title}</p>
                    {item.quests?.difficulty && (
                      <span
                        className={`text-xs px-2 py-0.5 rounded uppercase tracking-wider font-semibold ${diffStyle}`}
                      >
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
