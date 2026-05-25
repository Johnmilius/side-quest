'use client'

import { useTransition } from 'react'
import { blockUser } from './actions'

export function BlockButton({ friendshipId }: { friendshipId: string }) {
  const [pending, startTransition] = useTransition()

  function handleClick() {
    if (!confirm('Block this person? They will no longer be able to see your activity or send you friend requests.')) return
    startTransition(async () => { await blockUser(friendshipId) })
  }

  return (
    <button
      onClick={handleClick}
      disabled={pending}
      className="text-xs text-red-500/70 hover:text-red-400 transition-colors cursor-pointer disabled:opacity-50"
    >
      {pending ? 'Blocking…' : 'Block'}
    </button>
  )
}
