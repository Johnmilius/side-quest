import { signup } from '@/app/actions'

type SearchParams = Promise<{ error?: string }>

export default async function SignupPage({ searchParams }: { searchParams: SearchParams }) {
  const { error } = await searchParams

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-amber-400 tracking-widest uppercase">
            Side Quest
          </h1>
          <p className="text-zinc-500 mt-2 text-sm">Your adventure begins here.</p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6">
          <form action={signup} className="flex flex-col gap-4">
            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-1.5">
                Username
              </label>
              <input
                type="text"
                name="username"
                required
                autoComplete="username"
                minLength={3}
                maxLength={20}
                pattern="[a-zA-Z0-9_]+"
                className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-zinc-100 text-sm focus:outline-none focus:border-amber-500 transition-colors placeholder:text-zinc-600"
                placeholder="your_username"
              />
              <p className="text-xs text-zinc-600 mt-1">3–20 characters, letters, numbers, underscores only</p>
            </div>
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
                autoComplete="new-password"
                minLength={6}
                className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-zinc-100 text-sm focus:outline-none focus:border-amber-500 transition-colors placeholder:text-zinc-600"
                placeholder="••••••••"
              />
              <p className="text-xs text-zinc-600 mt-1">Minimum 6 characters</p>
            </div>

            {error && (
              <p className="text-red-400 text-xs text-center bg-red-950/30 border border-red-900/40 rounded px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold rounded px-4 py-2 text-sm transition-colors mt-2 cursor-pointer"
            >
              Begin Your Journey
            </button>
          </form>
        </div>

        <p className="text-center text-zinc-500 text-sm mt-4">
          Already an adventurer?{' '}
          <a href="/login" className="text-amber-400 hover:text-amber-300 transition-colors">
            Sign in
          </a>
        </p>
      </div>
    </div>
  )
}
