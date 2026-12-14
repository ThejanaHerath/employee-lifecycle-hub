import { useRef, useState } from 'react'
import { ArrowRight, CircleAlert, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import '@fontsource-variable/inter-tight'
import '@fontsource-variable/instrument-sans'
import { SpaLink } from './ui.jsx'
import './login.css'

const signInError = 'We couldn’t sign you in. Check your email and password and try again.'

export default function LoginScreen({ forPasswordChange, passwordUpdated, authenticate }) {
  const [showPassword, setShowPassword] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)

  async function submit(event) {
    event.preventDefault()
    if (submitting.current) return

    const credentials = new FormData(event.currentTarget)
    submitting.current = true
    setPending(true)
    setError('')
    try {
      await authenticate(credentials.get('email'), credentials.get('password'))
    } catch (failure) {
      setError(failure?.status >= 500 ? failure.message : signInError)
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  return (
    <div className="surge-login relative isolate min-h-dvh bg-[#131212] text-white">
      <div className="surge-login-backdrop pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true" />
      <header className="h-[72px]">
        <div className="mx-auto flex h-full max-w-[100rem] items-center gap-3 px-4 sm:gap-5 sm:px-6 lg:px-12">
          <img src={import.meta.env.BASE_URL + 'surge-wordmark.svg'} alt="Surge" width="94" height="29" className="w-20 shrink-0 brightness-0 invert sm:w-[94px]" />
          <span className="h-6 w-px shrink-0 bg-white/35" aria-hidden="true" />
          <span className="text-[15px] font-semibold leading-tight">Employee Lifecycle Hub</span>
        </div>
      </header>

      <main className="mx-auto grid max-w-[100rem] gap-9 px-4 pb-10 pt-6 sm:px-6 lg:min-h-[calc(100dvh-72px)] lg:grid-cols-[minmax(0,56.3fr)_minmax(0,43.7fr)] lg:items-center lg:gap-8 lg:px-12 lg:pb-12 lg:pt-8">
        <div className="relative mx-auto w-full max-w-[504px] lg:col-start-2 lg:row-start-1">
          <section className="surge-login-card rounded-2xl border border-white/30 p-6 sm:p-10" aria-labelledby="sign-in-title">
            <h1 id="sign-in-title" className="surge-login-heading text-[40px] font-bold leading-[1.2] tracking-[-0.03em] text-white">
              Sign in
            </h1>
            <p className="mt-1 leading-6 text-[#f1dfe2]">
              {forPasswordChange
                ? 'Sign in to verify your identity before changing your password.'
                : 'Use your work account to access the hub.'}
            </p>
            {passwordUpdated && (
              <p className="mt-5 rounded-lg border border-white/25 bg-white/10 px-3 py-3 text-sm leading-5" role="status">
                Password updated. Sign in with your new password.
              </p>
            )}
            {error && (
              <p className="mt-5 flex items-start gap-3 rounded-lg border border-[#aa515b] bg-[#781f2d]/50 px-3 py-3 text-sm leading-5 text-[#ffd1d6]" role="alert">
                <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </p>
            )}

            <form onSubmit={submit} className="mt-6 grid gap-5">
              <div className="grid gap-2">
                <label htmlFor="email" className="text-[15px] font-semibold leading-5">Work email</label>
                <div className="relative">
                  <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#e4cbd0]" aria-hidden="true" />
                  <input id="email" name="email" className="surge-login-input pr-3" type="email" autoComplete="username" maxLength={254} required />
                </div>
              </div>
              <div className="grid gap-2">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 leading-5">
                  <label htmlFor="password" className="text-[15px] font-semibold">Password</label>
                  <SpaLink href="/forgot-password" className="surge-login-link underline">Forgot password?</SpaLink>
                </div>
                <div className="relative">
                  <LockKeyhole size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#e4cbd0]" aria-hidden="true" />
                  <input
                    id="password"
                    name="password"
                    className="surge-login-input pr-12"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute right-0.5 top-0.5 grid size-11 place-items-center rounded-md text-[#e4cbd0] hover:text-white"
                  >
                    {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={pending}
                className="relative flex min-h-12 w-full items-center justify-center rounded-lg bg-[#D91B25] px-10 py-2 text-center font-bold text-white transition-colors hover:bg-[#bd1420] disabled:opacity-100"
              >
                {pending ? 'Signing in…' : forPasswordChange ? 'Sign in and continue' : 'Sign in'}
                {!pending && <ArrowRight size={18} className="absolute right-4" aria-hidden="true" />}
              </button>
            </form>
          </section>

          <nav aria-label="Password help" className="mt-3 text-center lg:absolute lg:inset-x-0 lg:top-full">
            <SpaLink href={forPasswordChange ? '/login' : '/change-password'} className="surge-login-link underline">
              {forPasswordChange ? 'Back to sign in' : 'Change password'}
            </SpaLink>
          </nav>
        </div>

        <aside className="mx-auto w-full max-w-[504px] lg:col-start-1 lg:row-start-1 lg:max-w-none xl:pl-12" aria-labelledby="login-introduction">
          <h2 id="login-introduction" className="surge-login-heading text-[clamp(2.25rem,5vw,4rem)] font-bold leading-none tracking-[-0.025em]">
            <span className="block">Employee</span>
            Lifecycle Hub
          </h2>
          <p className="mt-4 max-w-[29rem] text-lg leading-snug text-[#dedede] xl:text-xl">
            Manage employee records and automate platform access as people join, move, and leave.
          </p>
        </aside>
      </main>
    </div>
  )
}
