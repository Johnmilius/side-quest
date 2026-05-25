import { createClient } from '@/lib/supabase/server'
import { updateProfile } from '@/app/profile/actions'
import Link from 'next/link'

type SearchParams = Promise<{ error?: string }>

export default async function EditProfilePage({ searchParams }: { searchParams: SearchParams }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles')
    .select('username')
    .eq('id', user!.id)
    .single()

  const { error } = await searchParams

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-amber-400 tracking-widest uppercase">Side Quest</h1>
        <Link href="/profile" className="text-sm text-zinc-400 hover:text-zinc-200 transition-colors">
          Cancel
        </Link>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-12">
        <h2 className="text-lg font-semibold mb-6">Edit Profile</h2>

        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6">
          <form action={updateProfile} className="flex flex-col gap-5">

            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-1.5">
                Username
              </label>
              <input
                type="text"
                name="username"
                required
                defaultValue={profile?.username ?? ''}
                minLength={3}
                maxLength={20}
                pattern="[a-zA-Z0-9_]+"
                autoComplete="off"
                className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-zinc-100 text-sm focus:outline-none focus:border-amber-500 transition-colors placeholder:text-zinc-600"
              />
              <p className="text-xs text-zinc-600 mt-1">3–20 characters, letters, numbers, underscores only</p>
            </div>

            {error && (
              <p className="text-red-400 text-xs bg-red-950/30 border border-red-900/40 rounded px-3 py-2">
                {error}
              </p>
            )}

            <div className="flex gap-3 pt-1">
              <button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold rounded px-5 py-2 text-sm transition-colors cursor-pointer"
              >
                Save Changes
              </button>
              <Link
                href="/profile"
                className="text-sm text-zinc-400 hover:text-zinc-200 transition-colors px-4 py-2"
              >
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}
