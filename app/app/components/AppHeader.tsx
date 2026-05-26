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
