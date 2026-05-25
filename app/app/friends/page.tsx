import { createClient } from '@/lib/supabase/server'
import { logout } from '@/app/actions'
import { sendFriendRequest, acceptRequest, declineRequest, removeFriend } from './actions'
import { BlockButton } from './block-button'
import { UnblockButton } from './unblock-button'
import Link from 'next/link'

type Profile = { id: string; username: string }

type Friendship = {
  id: string
  status: string
  requester_id: string
  addressee_id: string
  requester: Profile
  addressee: Profile
}

function otherUser(f: Friendship, myId: string): Profile {
  return f.requester_id === myId ? f.addressee : f.requester
}

export default async function FriendsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { q } = await searchParams

  const { data: raw } = await supabase
    .from('friendships')
    .select(
      'id, status, requester_id, addressee_id, requester:profiles!requester_id(id, username), addressee:profiles!addressee_id(id, username)'
    )
    .or(`requester_id.eq.${user!.id},addressee_id.eq.${user!.id}`)

  const friendships = (raw ?? []) as unknown as Friendship[]

  const friends = friendships.filter((f) => f.status === 'accepted')
  const incoming = friendships.filter(
    (f) => f.status === 'pending' && f.addressee_id === user!.id
  )
  const outgoing = friendships.filter(
    (f) => f.status === 'pending' && f.requester_id === user!.id
  )
  const blocked = friendships.filter((f) => f.status === 'blocked')

  const existingIds = new Set(friendships.flatMap((f) => [f.requester_id, f.addressee_id]))

  let searchResults: Profile[] = []
  if (q?.trim()) {
    const { data } = await supabase
      .from('profiles')
      .select('id, username')
      .ilike('username', `%${q.trim()}%`)
      .neq('id', user!.id)
      .limit(10)

    searchResults = (data ?? []).filter((p) => !existingIds.has(p.id))
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-amber-400 tracking-widest uppercase">Side Quest</h1>
        <div className="flex items-center gap-4">
          <Link href="/" className="text-sm text-zinc-400 hover:text-zinc-200 transition-colors">
            Dashboard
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

      <main className="max-w-2xl mx-auto px-6 py-12 flex flex-col gap-8">

        {/* Search */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400 mb-4">
            Find Friends
          </h2>
          <form method="GET" className="flex gap-2">
            <input
              name="q"
              defaultValue={q ?? ''}
              placeholder="Search by username…"
              autoComplete="off"
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500 transition-colors"
            />
            <button
              type="submit"
              className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold rounded px-4 py-2 text-sm transition-colors cursor-pointer"
            >
              Search
            </button>
          </form>

          {q?.trim() && (
            <ul className="mt-4 flex flex-col gap-2">
              {searchResults.length === 0 ? (
                <li className="text-sm text-zinc-500">No users found.</li>
              ) : (
                searchResults.map((profile) => (
                  <li key={profile.id} className="flex items-center justify-between bg-zinc-800 rounded-lg px-4 py-3">
                    <span className="text-sm font-medium">{profile.username}</span>
                    <form
                      action={async () => {
                        'use server'
                        await sendFriendRequest(profile.id)
                      }}
                    >
                      <button
                        type="submit"
                        className="text-xs bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 font-semibold rounded px-3 py-1.5 transition-colors cursor-pointer"
                      >
                        Add Friend
                      </button>
                    </form>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>

        {/* Incoming requests */}
        {incoming.length > 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
                Friend Requests
              </h2>
              <span className="bg-amber-500 text-zinc-950 text-xs font-bold rounded-full px-1.5 py-0.5 leading-none">
                {incoming.length}
              </span>
            </div>
            <ul className="divide-y divide-zinc-800">
              {incoming.map((f) => {
                const other = otherUser(f, user!.id)
                return (
                  <li key={f.id} className="px-6 py-4 flex items-center justify-between gap-4">
                    <Link href={`/profile/${other.username}`} className="text-sm font-medium hover:text-amber-400 transition-colors">
                      {other.username}
                    </Link>
                    <div className="flex gap-2">
                      <form
                        action={async () => {
                          'use server'
                          await acceptRequest(f.id)
                        }}
                      >
                        <button
                          type="submit"
                          className="text-xs bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 font-semibold rounded px-3 py-1.5 transition-colors cursor-pointer"
                        >
                          Accept
                        </button>
                      </form>
                      <form
                        action={async () => {
                          'use server'
                          await declineRequest(f.id)
                        }}
                      >
                        <button
                          type="submit"
                          className="text-xs bg-zinc-700 text-zinc-400 hover:bg-zinc-600 font-semibold rounded px-3 py-1.5 transition-colors cursor-pointer"
                        >
                          Decline
                        </button>
                      </form>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {/* Sent requests */}
        {outgoing.length > 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg">
            <div className="px-6 py-4 border-b border-zinc-800">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
                Sent Requests · {outgoing.length}
              </h2>
            </div>
            <ul className="divide-y divide-zinc-800">
              {outgoing.map((f) => {
                const other = otherUser(f, user!.id)
                return (
                  <li key={f.id} className="px-6 py-4 flex items-center justify-between gap-4">
                    <div>
                      <Link href={`/profile/${other.username}`} className="text-sm font-medium hover:text-amber-400 transition-colors">
                        {other.username}
                      </Link>
                      <p className="text-xs text-zinc-600 mt-0.5">Pending</p>
                    </div>
                    <form
                      action={async () => {
                        'use server'
                        await declineRequest(f.id)
                      }}
                    >
                      <button
                        type="submit"
                        className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                    </form>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {/* Friends list */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg">
          <div className="px-6 py-4 border-b border-zinc-800">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
              Friends · {friends.length}
            </h2>
          </div>
          {friends.length === 0 ? (
            <div className="px-6 py-8 text-center">
              <p className="text-zinc-500 text-sm">No friends yet. Search for someone above!</p>
            </div>
          ) : (
            <ul className="divide-y divide-zinc-800">
              {friends.map((f) => {
                const other = otherUser(f, user!.id)
                return (
                  <li key={f.id} className="px-6 py-4 flex items-center justify-between gap-4">
                    <Link href={`/profile/${other.username}`} className="text-sm font-medium hover:text-amber-400 transition-colors">
                      {other.username}
                    </Link>
                    <div className="flex gap-2">
                      <form
                        action={async () => {
                          'use server'
                          await removeFriend(f.id)
                        }}
                      >
                        <button
                          type="submit"
                          className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
                        >
                          Remove
                        </button>
                      </form>
                      <BlockButton friendshipId={f.id} />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Blocked users */}
        {blocked.length > 0 && (
          <details className="group bg-zinc-900 border border-zinc-800 rounded-lg">
            <summary className="px-6 py-4 flex items-center justify-between cursor-pointer list-none select-none">
              <span className="text-sm font-semibold uppercase tracking-wider text-zinc-500">
                Blocked · {blocked.length}
              </span>
              <span className="text-zinc-600 text-xs group-open:hidden">Show</span>
              <span className="text-zinc-600 text-xs hidden group-open:inline">Hide</span>
            </summary>
            <ul className="divide-y divide-zinc-800 border-t border-zinc-800">
              {blocked.map((f) => {
                const other = otherUser(f, user!.id)
                return (
                  <li key={f.id} className="px-6 py-4 flex items-center justify-between gap-4">
                    <span className="text-sm text-zinc-500">{other.username}</span>
                    <UnblockButton friendshipId={f.id} />
                  </li>
                )
              })}
            </ul>
          </details>
        )}

      </main>
    </div>
  )
}
