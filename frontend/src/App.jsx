import { useEffect, useState } from 'react'
import Employees from './Employees.jsx'
import ITConsole from './ITConsole.jsx'
import {
  changePassword,
  clearBrowserSession,
  currentProfile,
  forgotPassword,
  readRecoveryLink,
  resetPassword,
  signIn,
  signOut,
} from './auth.js'

const path = window.location.pathname.replace(/\/$/, '') || '/login'
const employeeRoute = path === '/employees' || path.startsWith('/employees/')
const itRoute = path === '/it' || path.startsWith('/it/')
const recoveryProof = path === '/reset-password' ? readRecoveryLink() : null
const roleLabels = {
  HR: 'HR',
  IT_ADMIN: 'IT Administration',
  AUDITOR: 'Security Audit',
  MANAGER: 'Department Management',
  EMPLOYEE: 'Employee',
  PAYROLL_ADMIN: 'Payroll Administration',
}

function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark" aria-hidden="true">
        <span></span><span></span><span></span>
      </div>
      <span>Employee Lifecycle Hub</span>
    </div>
  )
}

function AuthCard({ title, description, children }) {
  return (
    <div className="min-h-dvh">
      <header className="site-header"><Brand /></header>
      <main className="auth-layout">
        <section className="auth-card" aria-labelledby="page-title">
          <h1 id="page-title">{title}</h1>
          {description && <p className="description">{description}</p>}
          {children}
        </section>
      </main>
    </div>
  )
}

function Field({ label, name, type = 'text', ...props }) {
  return (
    <div className="form-field">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} required {...props} />
    </div>
  )
}

function ActionForm({ action, submitLabel, children, status }) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (pending) return
    setError('')
    setPending(true)
    try {
      await action(new FormData(event.currentTarget))
    } catch (failure) {
      setError(failure.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="auth-form">
      {children}
      {status && <p className="notice" role="status">{status}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary-action" disabled={pending} type="submit">
        {pending ? 'Please wait…' : submitLabel}
      </button>
    </form>
  )
}

function Login({ forPasswordChange }) {
  const passwordUpdated = new URLSearchParams(window.location.search).has('password-updated')
  return (
    <AuthCard
      title="Sign in"
      description={forPasswordChange
        ? 'Sign in to verify your identity before changing your password.'
        : 'Use your work email to access your workspace.'}
    >
      {passwordUpdated && <p className="notice" role="status">Password updated. Sign in with your new password.</p>}
      <ActionForm
        action={async (data) => {
          await signIn(data.get('email'), data.get('password'))
          const destination = employeeRoute || itRoute ? path : '/workspace'
          window.location.replace(forPasswordChange ? '/change-password' : destination)
        }}
        submitLabel={forPasswordChange ? 'Sign in and continue' : 'Sign in'}
      >
        <Field label="Work email" name="email" type="email" autoComplete="username" maxLength={254} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" />
      </ActionForm>
      <nav className="card-links" aria-label="Password help">
        <a href="/forgot-password">Forgot password?</a>
        {forPasswordChange ? <a href="/login">Back to sign in</a> : <a href="/change-password">Change password</a>}
      </nav>
    </AuthCard>
  )
}

function ForgotPassword() {
  const [message, setMessage] = useState('')
  return (
    <AuthCard title="Forgot password?" description="Enter the work email associated with your account.">
      <ActionForm
        action={async (data) => {
          setMessage('')
          const response = await forgotPassword(data.get('email'))
          setMessage(response.message)
        }}
        submitLabel="Send reset link"
        status={message}
      >
        <Field label="Work email" name="email" type="email" autoComplete="username" maxLength={254} />
      </ActionForm>
      <nav className="card-links" aria-label="Password help"><a href="/login">Back to sign in</a></nav>
    </AuthCard>
  )
}

function NewPassword({ reset }) {
  const title = reset ? 'Reset password' : 'Change password'
  if (reset && !recoveryProof) {
    return (
      <AuthCard title={title} description="Open a valid reset link in the browser where you requested it.">
        <nav className="card-links" aria-label="Password help"><a href="/forgot-password">Request a new link</a></nav>
      </AuthCard>
    )
  }
  return (
    <AuthCard title={title}>
      <ActionForm
        action={async (data) => {
          const password = data.get('newPassword')
          if (password !== data.get('confirmation')) throw new Error('The passwords do not match.')
          if (new TextEncoder().encode(password).length > 72) throw new Error('Use at most 72 UTF-8 bytes.')
          if (reset) await resetPassword(recoveryProof, password)
          else await changePassword(data.get('currentPassword'), password)
          window.location.replace('/login?password-updated')
        }}
        submitLabel={reset ? 'Save new password' : 'Change password'}
      >
        {!reset && <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" />}
        <div>
          <Field
            label="New password" name="newPassword" type="password" autoComplete="new-password"
            minLength={12} maxLength={72} aria-describedby="password-requirements"
          />
          <p id="password-requirements" className="field-help">Use at least 12 characters.</p>
        </div>
        <Field
          label="Confirm new password" name="confirmation" type="password"
          autoComplete="new-password" minLength={12} maxLength={72}
        />
      </ActionForm>
      <nav className="card-links" aria-label="Password help">
        {reset ? <a href="/forgot-password">Request a new link</a> : <a href="/workspace">Back to workspace</a>}
      </nav>
    </AuthCard>
  )
}

function Workspace({ profile }) {
  const role = roleLabels[profile.role]
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function endSession() {
    setPending(true)
    setError('')
    try {
      await signOut()
      window.location.replace('/login')
    } catch (failure) {
      setError(failure.message)
      setPending(false)
    }
  }

  return (
    <div className="min-h-dvh">
      <header className="site-header">
        <Brand />
        <button className="secondary-action" type="button" onClick={endSession} disabled={pending}>
          {pending ? 'Signing out…' : 'Sign out'}
        </button>
      </header>
      <main className="workspace">
        {error && <p className="error" role="alert">{error}</p>}
        {employeeRoute && profile.role === 'HR' && <Employees path={path} />}
        {itRoute && profile.role === 'IT_ADMIN' && <ITConsole path={path} />}
        {((employeeRoute && profile.role !== 'HR') || (itRoute && profile.role !== 'IT_ADMIN')) && (
          <>
            <h1>Access denied</h1>
            <p className="description">Your role does not have access to this page.</p>
            <a href="/workspace">Back to workspace</a>
          </>
        )}
        {!employeeRoute && !itRoute && (
          <>
            <h1>{role} workspace</h1>
            {profile.role === 'HR' && <a className="workspace-link primary-action" href="/employees">Employee directory</a>}
            {profile.role === 'IT_ADMIN' && <a className="workspace-link primary-action" href="/it/connectors">IT console</a>}
            <section className="account-card" aria-labelledby="account-title">
              <h2 id="account-title">Your account</h2>
              <dl>
                <div><dt>Name</dt><dd>{profile.full_name}</dd></div>
                <div><dt>Work email</dt><dd>{profile.email}</dd></div>
                <div><dt>Role</dt><dd>{role}</dd></div>
              </dl>
              <a href="/change-password">Change password</a>
            </section>
          </>
        )}
      </main>
    </div>
  )
}

export default function App() {
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const isRecovery = path === '/forgot-password' || path === '/reset-password'

  useEffect(() => {
    if (isRecovery) return
    let mounted = true
    currentProfile().then((user) => {
      if (mounted) setProfile(user)
    }).catch((failure) => {
      if (mounted) setError(failure.message)
    }).finally(() => {
      if (mounted) setLoading(false)
    })
    return () => { mounted = false }
  }, [isRecovery])

  if (path === '/forgot-password') return <ForgotPassword />
  if (path === '/reset-password') return <NewPassword reset />
  if (loading) return <AuthCard title="Checking your session…" />
  if (error) {
    return (
      <AuthCard title="Session unavailable">
        <p role="alert" className="error">{error}</p>
        <nav className="card-links" aria-label="Session recovery">
          <button className="secondary-action" type="button" onClick={() => window.location.reload()}>
            Try again
          </button>
          <button className="secondary-action" type="button" onClick={() => {
            clearBrowserSession()
            window.location.replace('/login')
          }}>Back to sign in</button>
        </nav>
      </AuthCard>
    )
  }
  if (path === '/change-password') return profile ? <NewPassword /> : <Login forPasswordChange />
  return profile ? <Workspace profile={profile} /> : <Login />
}
