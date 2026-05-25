'use client'

import { useTransition } from 'react'
import { unblockUser } from './actions'

export function UnblockButton({ friendshipId }: { friendshipId: string }) {
  const [pending, startTransition] = useTransition()

  function handleClick() {
    if (!confirm("Unblock this person? They'll be able to send you friend requests again.")) return
    startTransition(async () => { await unblockUser(friendshipId) })
  }

  return (
    <button
      onClick={handleClick}
      disabled={pending}
      className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
    >
      {pending ? 'Unblocking…' : 'Unblock'}
    </button>
  )
}
