import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { changePassword, forgotPassword, readRecoveryLink, resetPassword } from './auth.js'
import { SpaLink } from './ui.jsx'
import { ErrorMessage } from './CrystalUI.jsx'
import { SurgeBrand } from './SurgeBrand.jsx'

const signInError = 'We couldn’t sign you in. Check your email and password and try again.'

function Field({ name, label, help, ...props }) {
  const [visible, setVisible] = useState(false)
  const email = name === 'email'
  const Icon = email ? Mail : Lock
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={name} className="eyebrow text-sub">{label}</label>
        {help && <SpaLink className="accent text-xs font-semibold hover:underline" href="/forgot-password">Forgot password?</SpaLink>}
      </div>
      <div className="relative">
        <Icon size={16} className="text-sub pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input className="crystal-input w-full rounded-xl py-3 pl-10 pr-12 text-base sm:text-sm"
          name={name} id={name} type={email ? 'email' : visible ? 'text' : 'password'} required {...props} />
        {!email && (
          <button type="button" onClick={() => setVisible(!visible)}
            aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            className="text-sub absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-xl">
            {visible ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        )}
      </div>
    </div>
  )
}

function AuthForm({ path, homePath, authenticate, passwordUpdated, onPasswordChanged, recoveryProof }) {
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const submitting = useRef(false)
  const forgot = path === '/forgot-password'
  const reset = path === '/reset-password'
  const change = path === '/change-password'
  const login = !forgot && !reset && !(change && homePath)
  const invalidLink = reset && !recoveryProof
  let title = 'Sign in'
  let description = 'Use your work account to access the hub.'
  let submitLabel = title
  if (forgot) {
    title = message ? 'Check your email' : 'Forgot password?'
    description = message || 'Enter your work email to request a single-use recovery link.'
    submitLabel = 'Send reset link'
  } else if (change && login) {
    description = 'Sign in to verify your identity before changing your password.'
    submitLabel = 'Sign in and continue'
  } else if (!login) {
    title = reset ? 'Reset password' : 'Change password'
    description = invalidLink ? 'Open a valid reset link in the browser where you requested it.'
      : reset ? 'Choose a new password for your account.' : 'Enter your current password to confirm the change.'
    submitLabel = reset ? 'Save new password' : title
  }

  async function submit(event) {
    event.preventDefault()
    if (submitting.current) return
    const data = new FormData(event.currentTarget)
    submitting.current = true
    setPending(true)
    setError('')
    try {
      if (login) {
        await authenticate(data.get('email').trim(), data.get('password'))
      } else if (forgot) {
        const response = await forgotPassword(data.get('email').trim())
        setMessage(response.message)
      } else {
        const password = data.get('newPassword')
        if (password !== data.get('confirmation')) throw new Error('The passwords do not match.')
        if (new TextEncoder().encode(password).length > 72) throw new Error('Use at most 72 UTF-8 bytes.')
        if (reset) await resetPassword(recoveryProof, password)
        else await changePassword(data.get('currentPassword'), password)
        onPasswordChanged()
      }
    } catch (failure) {
      setError(login && !(failure.status >= 500) ? signInError : failure.message)
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  return (
    <>
      <div>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
        <p className="hint mt-1" role={message ? 'status' : undefined}>{description}</p>
      </div>
      {login && passwordUpdated && <p className="notice" role="status">Password updated. Sign in with your new password.</p>}
      <ErrorMessage message={error} />
      {!invalidLink && !message && (
        <form onSubmit={submit} className="space-y-5">
          {(login || forgot) && <Field name="email" label="Work email" autoComplete="username" maxLength={254} placeholder="you@company.com" />}
          {login && <Field name="password" label="Password" autoComplete="current-password" help />}
          {!login && !forgot && (
            <>
              {change && <Field name="currentPassword" label="Current password" autoComplete="current-password" />}
              <div>
                <Field name="newPassword" label="New password" autoComplete="new-password" minLength={12} maxLength={72}
                  aria-describedby="password-requirements" />
                <p className="text-sub mt-2 text-xs" id="password-requirements">Use at least 12 characters and at most 72 UTF-8 bytes.</p>
              </div>
              <Field name="confirmation" label="Confirm new password" autoComplete="new-password" minLength={12} maxLength={72} />
            </>
          )}
          <button type="submit" className="surge-cta action min-h-12 w-full" disabled={pending}>
            {pending ? (login ? 'Signing in…' : 'Please wait…') : submitLabel}
            {!pending && <ArrowRight size={17} />}
          </button>
        </form>
      )}
      <nav aria-label="Password help" className="text-sub flex flex-wrap justify-center gap-3 border-t pt-4 text-sm font-semibold">
        {login && !change ? (
          <SpaLink className="underline underline-offset-4" href="/change-password">Change password</SpaLink>
        ) : change && homePath ? (
          <SpaLink href={homePath}>Back to workspace</SpaLink>
        ) : (
          <>
            {reset && <SpaLink className="accent" href="/forgot-password">Request a new link</SpaLink>}
            <SpaLink className="inline-flex items-center gap-1.5 hover:underline" href="/login"><ArrowLeft size={15} /> Back to sign in</SpaLink>
          </>
        )}
      </nav>
    </>
  )
}

export function AuthPortal({ theme, toggle, checking, sessionError, onClearSession, ...form }) {
  const [recovery, setRecovery] = useState({ proof: null, revision: 0 })
  useLayoutEffect(() => {
    if (form.path !== '/reset-password') return
    // A second email link can change just the fragment of the open recovery page.
    function consumeLink() {
      if (!window.location.hash && !window.location.search) return
      const proof = readRecoveryLink()
      setRecovery((current) => ({ proof, revision: current.revision + 1 }))
    }
    consumeLink()
    window.addEventListener('hashchange', consumeLink)
    return () => window.removeEventListener('hashchange', consumeLink)
  }, [form.path])

  return (
    <div className="app-canvas relative isolate flex min-h-dvh flex-col justify-between">
      {theme === 'dark' && <div className="auth-backdrop absolute inset-0 -z-10" />}
      <header className="flex h-[72px] items-center justify-between px-6 sm:px-8">
        <SurgeBrand forceLightText={theme === 'dark'} hideSubtitleOnMobile />
        {toggle}
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-7 px-5 py-6 sm:px-6 md:flex-row md:py-10 lg:gap-12">
        <div className="w-full max-w-[440px] space-y-3 md:max-w-lg md:space-y-4">
          <span className="avatar inline-flex rounded-full border border-[#E52437]/30 px-3 py-1 text-xs font-bold">
            HR &amp; IT Operations Portal
          </span>
          <h1 className="text-3xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl lg:text-[58px]">
            Employee <br className="hidden md:block" />Lifecycle Hub
          </h1>
          <p className="text-sub max-w-md text-sm leading-relaxed sm:text-lg">
            Manage employee records and track access to GitHub and Workspace as people join and leave.
          </p>
        </div>
        <section className="crystal-wizard w-full max-w-[440px] space-y-5 rounded-3xl p-6 sm:p-8 md:shrink-0 md:basis-[47%]">
          {checking ? <h2 className="panel-title">Checking your session…</h2> : sessionError ? (
            <>
              <h2 className="panel-title">Session unavailable</h2>
              <ErrorMessage message={sessionError} />
              <div className="flex flex-wrap gap-3">
                <button type="button" className="action surge-cta" onClick={() => window.location.reload()}>Try again</button>
                <button type="button" className="action crystal-btn-secondary" onClick={onClearSession}>Back to sign in</button>
              </div>
            </>
          ) : <AuthForm key={recovery.revision} recoveryProof={recovery.proof} {...form} />}
        </section>
      </main>
      <footer className="text-sub mx-auto w-full max-w-6xl px-6 py-5 text-xs">Surge Global · Employee Lifecycle Hub</footer>
    </div>
  )
}
