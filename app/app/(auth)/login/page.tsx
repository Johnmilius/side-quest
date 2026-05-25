import { login } from '@/app/actions'

type SearchParams = Promise<{ error?: string; message?: string }>

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const { error, message } = await searchParams

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-amber-400 tracking-widest uppercase">
            Side Quest
          </h1>
          <p className="text-zinc-500 mt-2 text-sm">Return, adventurer.</p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6">
          <form action={login} className="flex flex-col gap-4">
            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-1.5">
                Email
              </label>
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-zinc-100 text-sm focus:outline-none focus:border-amber-500 transition-colors placeholder:text-zinc-600"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-1.5">
                Password
              </label>
              <input
                type="password"
                name="password"
                required
                autoComplete="current-password"
                className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-zinc-100 text-sm focus:outline-none focus:border-amber-500 transition-colors placeholder:text-zinc-600"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p className="text-red-400 text-xs text-center bg-red-950/30 border border-red-900/40 rounded px-3 py-2">
                {error}
              </p>
            )}
            {message && (
              <p className="text-amber-400 text-xs text-center bg-amber-950/30 border border-amber-900/40 rounded px-3 py-2">
                {message}
              </p>
            )}

            <button
              type="submit"
              className="w-full bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold rounded px-4 py-2 text-sm transition-colors mt-2 cursor-pointer"
            >
              Enter the Realm
            </button>
          </form>
        </div>

        <p className="text-center text-zinc-500 text-sm mt-4">
          New here?{' '}
          <a href="/signup" className="text-amber-400 hover:text-amber-300 transition-colors">
            Begin your journey
          </a>
        </p>
      </div>
    </div>
  )
}
