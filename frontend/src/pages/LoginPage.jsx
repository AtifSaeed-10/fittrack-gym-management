import { useState } from 'react'
import { ArrowRight, Dumbbell, ShieldCheck, UsersRound } from 'lucide-react'

export default function LoginPage({ onLogin, onRegister }) {
  const [mode, setMode] = useState('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const isRegistering = mode === 'register'

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      if (isRegistering) {
        await onRegister({ full_name: fullName, email, password })
      } else {
        await onLogin(email, password)
      }
    } catch (requestError) {
      setError(requestError.message || 'Unable to continue.')
    } finally {
      setSubmitting(false)
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode)
    setError('')
  }

  return (
    <main className="min-h-screen bg-white lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden min-h-screen overflow-hidden bg-navy-900 p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="absolute -right-36 -top-32 size-[32rem] rounded-full border border-white/10" />
        <div className="absolute -right-16 -top-12 size-[24rem] rounded-full border border-white/10" />
        <div className="absolute -bottom-48 -left-28 size-[28rem] rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-emerald-500 text-white">
            <Dumbbell className="size-5" />
          </span>
          <span className="text-xl font-bold tracking-tight">FitTrack</span>
        </div>
        <div className="relative max-w-xl">
          <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-emerald-300">
            Your gym, in sync
          </p>
          <h1 className="text-4xl font-semibold leading-tight xl:text-5xl">
            Make every visit count.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-slate-300">
            Explore trainers and membership options, or manage your gym operations from one place.
          </p>
          <div className="mt-9 flex flex-wrap gap-3 text-sm text-slate-200">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2">
              <UsersRound className="size-4 text-emerald-300" /> Member access
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2">
              <ShieldCheck className="size-4 text-emerald-300" /> Admin workspace
            </span>
          </div>
        </div>
        <p className="relative text-xs text-slate-400">FitTrack Gym Management</p>
      </section>

      <section className="grid min-h-screen place-items-center bg-surface px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid size-11 place-items-center rounded-xl bg-emerald-700 text-white">
              <Dumbbell className="size-5" />
            </span>
            <span className="text-xl font-bold tracking-tight">FitTrack</span>
          </div>
          <div className="rounded-2xl border border-line bg-white p-7 shadow-card sm:p-9">
            <p className="text-sm font-semibold text-emerald-700">
              {isRegistering ? 'GET STARTED' : 'WELCOME BACK'}
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight">
              {isRegistering ? 'Create your member account' : 'Sign in to FitTrack'}
            </h2>
            <p className="mt-2 text-sm leading-6 text-navy-500">
              {isRegistering
                ? 'Join your gym and explore available membership options.'
                : 'Use your member, trainer, or administrator account to continue.'}
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              {isRegistering && (
                <label className="grid gap-1.5 text-sm font-medium">
                  Full name
                  <input
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={100}
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    className="h-11 rounded-lg border border-line px-3 font-normal"
                  />
                </label>
              )}
              <label className="grid gap-1.5 text-sm font-medium">
                Email
                <input
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="h-11 rounded-lg border border-line px-3 font-normal"
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                Password
                <input
                  type="password"
                  autoComplete={isRegistering ? 'new-password' : 'current-password'}
                  required
                  minLength={isRegistering ? 8 : undefined}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-11 rounded-lg border border-line px-3 font-normal"
                />
                {isRegistering && (
                  <span className="text-xs font-normal text-navy-500">Use at least 8 characters.</span>
                )}
              </label>

              {error && (
                <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {submitting
                  ? 'Please wait…'
                  : isRegistering
                    ? 'Create account'
                    : 'Sign in'}
                {!submitting && <ArrowRight className="size-4" />}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-navy-500">
              {isRegistering ? 'Already have an account?' : 'New to FitTrack?'}{' '}
              <button
                type="button"
                onClick={() => changeMode(isRegistering ? 'login' : 'register')}
                className="font-semibold text-emerald-700 hover:text-emerald-800"
              >
                {isRegistering ? 'Sign in' : 'Create a member account'}
              </button>
            </p>
          </div>
          <p className="mt-5 text-center text-xs text-navy-400">
            New registrations are member accounts. Admin access is managed by your gym.
          </p>
        </div>
      </section>
    </main>
  )
}
