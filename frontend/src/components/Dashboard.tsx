import { LogOut, ShieldCheck, UserCheck, Workflow } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export function Dashboard() {
  const { user, signOut } = useAuth()

  const fullName =
    (user?.user_metadata?.full_name as string | undefined) || 'Workspace User'
  const organization =
    (user?.user_metadata?.organization as string | undefined) ||
    'Default Workspace'

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-white">RippleGuard</h1>
              <p className="text-xs text-slate-400">{organization}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-medium text-slate-200">{fullName}</p>
              <p className="text-xs text-slate-400">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10 space-y-6">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            <UserCheck className="h-3.5 w-3.5" />
            <span>Authenticated via Supabase</span>
          </div>
          <h2 className="mt-4 text-2xl font-semibold text-white">
            Welcome, {fullName}
          </h2>
          <p className="mt-2 text-sm text-slate-400 max-w-2xl">
            Your Supabase session is active. From here you can connect the
            BlastRadius simulation core, explore downstream dependency paths, and
            review change-impact reports.
          </p>

          <dl className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-800 pt-6 text-xs">
            <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-4">
              <dt className="text-slate-400">User ID</dt>
              <dd className="mt-1 font-mono text-slate-200 truncate">
                {user?.id}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-4">
              <dt className="text-slate-400">Email</dt>
              <dd className="mt-1 text-slate-200 truncate">{user?.email}</dd>
            </div>
            <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-4">
              <dt className="text-slate-400">Workspace</dt>
              <dd className="mt-1 text-slate-200 truncate">{organization}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
            <Workflow className="h-4 w-4 text-emerald-400" />
            <span>RippleGuard Pipeline</span>
          </div>
          <p className="mt-2 font-mono text-xs text-slate-400">
            Discover → Normalize → Graph → Simulate → Propagate → Assess → Prevent → Learn
          </p>
        </section>
      </main>
    </div>
  )
}
