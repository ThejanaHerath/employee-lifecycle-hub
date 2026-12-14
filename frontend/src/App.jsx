import { useEffect, useState } from 'react'
import Employees from './Employees.jsx'
import ITConsole from './ITConsole.jsx'
import LoginScreen from './LoginScreen.jsx'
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
import { Avatar, SpaLink, navigate, normalizePath, useLocationState } from './ui.jsx'

const initialRecoveryProof =
  normalizePath(window.location.pathname) === '/reset-password' ? readRecoveryLink() : null

const DEMO_MODE_STORAGE_KEY = 'elh-qa-demo-mode'

const roleLabels = {
  HR: 'HR Officer',
  IT_ADMIN: 'IT Administration',
  AUDITOR: 'Security Audit',
  MANAGER: 'Department Management',
  EMPLOYEE: 'Employee',
  PAYROLL_ADMIN: 'Payroll Administration',
}

const roleHomePaths = {
  HR: '/employees',
  IT_ADMIN: '/it/deliveries',
  AUDITOR: '/workspace',
  MANAGER: '/workspace',
  EMPLOYEE: '/workspace',
  PAYROLL_ADMIN: '/workspace',
}

const sprint2RoleBriefs = {
  AUDITOR: {
    badge: 'Read-Only Compliance Silo',
    headline: 'Immutable Security & Access Audit Workspace',
    summary:
      'Your session is authenticated with strict server-side AUDITOR privileges. Cross-role HR mutations and IT connector controls are blocked under OWASP RBAC.',
    highlights: [
      ['Chronological Access History (US-38)', 'Cross-platform lookup across Real GitHub, Real Jira Cloud, Mock Workspace, and Mock Payroll.'],
      ['Append-Only Audit Trail (US-39)', 'Database trigger prevents UPDATE or DELETE mutations on public.audit_logs.'],
      ['Session & Credential Security (US-02, US-05)', 'Active JWT session verified against public.user_profiles.role.'],
    ],
  },
  PAYROLL_ADMIN: {
    badge: 'Isolated Payroll Sync Silo',
    headline: 'Mock Payroll Profile Synchronization Workspace',
    summary:
      'Your session is isolated to PAYROLL_ADMIN eligibility records. Per Scenario 04 scope governance, this hub synchronizes employment profile states only—zero salary, tax, or payslip calculations.',
    highlights: [
      ['Hire & Exit Eligibility Sync (US-30, US-31)', 'Consumes atomic employee.hired (ACTIVE) and employee.exited (EXITED) outbox events.'],
      ['Synthetic Profile Inspection (US-32, US-33)', 'Displays synthetic payroll references, effective dates, and latest sync outcomes.'],
      ['Strict RBAC Isolation', 'Protected against HR, IT Admin, Manager, and Employee cross-role access with HTTP 403.'],
    ],
  },
  MANAGER: {
    badge: 'Reporting-Line Scoped Silo',
    headline: 'Department Manager Team Readiness Workspace',
    summary:
      'Your session is authenticated as a Department Manager. Reporting-line ownership checks restrict visibility strictly to your active direct reports.',
    highlights: [
      ['Dynamic Direct Reports Roster (US-43)', 'Automatically reflects HR reporting-line assignments and manager transfers (US-19).'],
      ['Day-1 Tool Access Verification (US-44)', 'Inspects confirmed GitHub, Jira Cloud, and Workspace grants for each direct report.'],
      ['Cross-Team Boundary Guard', 'Requests for employees outside your reporting line are rejected server-side with HTTP 403.'],
    ],
  },
  EMPLOYEE: {
    badge: 'Self-Service Record Silo',
    headline: 'Employee Self-Service & Connected Tools Portal',
    summary:
      'Your session is authenticated with record-ownership protection. You can manage your hub credentials now; self-service profile and connected tool cards activate in Sprint 2.',
    highlights: [
      ['Authoritative Work Profile (US-40)', 'Read-only view of your HR-verified employment record (cross-employee IDs return HTTP 403).'],
      ['Assigned Platform Grants (US-41)', 'Displays active memberships across GitHub Organization, Jira Cloud, and Workspace.'],
      ['External Provider Password Links (US-42)', 'Surfaces trusted HTTPS password links only on eligible sign-in providers (omitted on Mock Payroll).'],
    ],
  },
}

function Brand({ href }) {
  const content = (
    <>
      <div className="brand-mark" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="leading-tight">
        <div className="text-sm sm:text-base font-semibold text-slate-900">Employee Lifecycle Hub</div>
        <div className="text-[11px] font-medium text-slate-500 hidden sm:block">Surge Global · Event-Driven Outbox</div>
      </div>
    </>
  )
  return href ? (
    <SpaLink href={href} className="brand">
      {content}
    </SpaLink>
  ) : (
    <div className="brand">{content}</div>
  )
}

function AuthCard({ title, eyebrow = 'Secure Hub Access', description, children }) {
  return (
    <div className="auth-shell">
      <header className="site-header">
        <div className="site-header-inner">
          <Brand />
          <span className="text-xs font-medium text-slate-500">OWASP Role-Scoped Authentication</span>
        </div>
      </header>
      <main className="auth-grid">
        <aside className="auth-showcase" aria-label="Platform architecture highlights">
          <div className="space-y-4">
            <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-[#b6f2d8] border border-white/15">
              Surge Global · Scenario 04
            </span>
            <h2 className="text-2xl font-semibold leading-snug text-white">
              One authoritative HR change. Zero permission drift across tools.
            </h2>
            <p className="text-sm leading-relaxed text-emerald-100/90">
              Every hire, lifecycle transition, and exit commits atomically to PostgreSQL alongside a versioned{' '}
              <code className="rounded bg-black/20 px-1.5 py-0.5 font-mono text-xs text-white">v1.0</code> outbox event.
            </p>
          </div>
          <div className="space-y-3 border-t border-white/15 pt-5 text-xs text-emerald-50/90">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 h-2 w-2 rounded-full bg-[#a5edce] shrink-0" />
              <span><strong>Hybrid Connectors:</strong> Live GitHub Organization &amp; Jira Cloud APIs paired with deterministic Mock Workspace &amp; Payroll sandboxes.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 h-2 w-2 rounded-full bg-[#a5edce] shrink-0" />
              <span><strong>Idempotent &amp; Ordered:</strong> Duplicate delivery suppression and sequence-version guards prevent stale access reactivation.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 h-2 w-2 rounded-full bg-[#a5edce] shrink-0" />
              <span><strong>6 Isolated Personas:</strong> Server-verified JWT roles across HR, IT Admin, Security Audit, Payroll, Managers, and Employees.</span>
            </div>
          </div>
        </aside>

        <div className="auth-card-wrap">
          <section className="auth-card" aria-labelledby="page-title">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#095e53] mb-1">{eyebrow}</div>
            <h1 id="page-title">{title}</h1>
            {description && <p className="description">{description}</p>}
            {children}
          </section>
        </div>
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

function Login({ forPasswordChange, requestedPath, search, onAuthenticated }) {
  const passwordUpdated = new URLSearchParams(search).has('password-updated')
  const isProtectedDeepLink =
    requestedPath === '/employees' ||
    requestedPath.startsWith('/employees/') ||
    requestedPath === '/it' ||
    requestedPath.startsWith('/it/')

  return (
    <LoginScreen
      key={forPasswordChange ? 'verify-identity' : 'sign-in'}
      forPasswordChange={forPasswordChange}
      passwordUpdated={passwordUpdated}
      authenticate={async (email, password) => {
        await signIn(email, password)
        const user = await currentProfile()
        if (!user) throw new Error('The signed-in session has no active profile.')
        const fallback = roleHomePaths[user.role] || '/workspace'
        const destination = forPasswordChange
          ? '/change-password'
          : isProtectedDeepLink
            ? requestedPath
            : fallback
        onAuthenticated(user, destination)
      }}
    />
  )
}

function ForgotPassword() {
  const [message, setMessage] = useState('')
  return (
    <AuthCard
      eyebrow="Account Recovery"
      title="Forgot password?"
      description="Enter the work email associated with your account to request a one-time recovery link."
    >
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
      <nav className="card-links" aria-label="Password help">
        <SpaLink href="/login">Back to sign in</SpaLink>
      </nav>
    </AuthCard>
  )
}

function NewPassword({ reset, onPasswordChanged, homePath = '/workspace' }) {
  const title = reset ? 'Reset password' : 'Change password'
  if (reset && !initialRecoveryProof) {
    return (
      <AuthCard
        eyebrow="One-Time Recovery"
        title={title}
        description="Open a valid reset link in the browser where you requested it."
      >
        <nav className="card-links" aria-label="Password help">
          <SpaLink href="/forgot-password">Request a new link</SpaLink>
        </nav>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      eyebrow={reset ? 'One-Time Recovery' : 'Credential Update'}
      title={title}
      description={
        reset
          ? 'Choose a strong new password to complete recovery and invalidate prior sessions.'
          : 'Verify your current password before saving a new hub password.'
      }
    >
      <ActionForm
        action={async (data) => {
          const password = data.get('newPassword')
          if (password !== data.get('confirmation')) throw new Error('The passwords do not match.')
          if (new TextEncoder().encode(password).length > 72) throw new Error('Use at most 72 UTF-8 bytes.')
          if (reset) await resetPassword(initialRecoveryProof, password)
          else await changePassword(data.get('currentPassword'), password)
          onPasswordChanged()
        }}
        submitLabel={reset ? 'Save new password' : 'Change password'}
      >
        {!reset && (
          <Field
            label="Current password"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
          />
        )}
        <div>
          <Field
            label="New password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={72}
            aria-describedby="password-requirements"
          />
          <p id="password-requirements" className="field-help">
            Use at least 12 characters (maximum 72 UTF-8 bytes).
          </p>
        </div>
        <Field
          label="Confirm new password"
          name="confirmation"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={72}
        />
      </ActionForm>
      <nav className="card-links" aria-label="Password help">
        {reset ? (
          <SpaLink href="/forgot-password">Request a new link</SpaLink>
        ) : (
          <SpaLink href={homePath}>Back to workspace</SpaLink>
        )}
      </nav>
    </AuthCard>
  )
}

function RoleOverviewWorkspace({ profile }) {
  const roleLabel = roleLabels[profile.role] || profile.role
  const brief = sprint2RoleBriefs[profile.role]

  return (
    <div className="space-y-6">
      <section className="surface-card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <span className="inline-flex items-center rounded-full border border-[#bedcd2] bg-[#e6f4ef] px-3 py-1 text-xs font-semibold text-[#095e53]">
              {brief?.badge || `${roleLabel} Workspace`}
            </span>
            <h1>{brief?.headline || `${roleLabel} workspace`}</h1>
            <p className="description">{brief?.summary}</p>
          </div>
          <SpaLink href="/change-password" className="secondary-action">
            Change password
          </SpaLink>
        </div>

        {brief?.highlights && (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            {brief.highlights.map(([heading, copy]) => (
              <div key={heading} className="rounded-xl border border-[#dce7e3] bg-[#f8fbfa] p-4">
                <h2 className="text-sm font-semibold text-slate-900">{heading}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{copy}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="account-card" aria-labelledby="account-title">
        <h2 id="account-title" className="text-base font-semibold text-slate-900">
          Verified session &amp; account profile
        </h2>
        <dl className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <dt className="text-xs font-medium text-slate-500">Full name</dt>
            <dd className="mt-1 font-semibold text-slate-900">{profile.full_name}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Work email</dt>
            <dd className="mt-1 font-medium text-slate-800 break-all">{profile.email}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Server-verified RBAC role</dt>
            <dd className="mt-1 font-semibold text-[#095e53]">{roleLabel}</dd>
          </div>
        </dl>
      </section>
    </div>
  )
}

function Workspace({ profile, path, onSignedOut }) {
  const roleLabel = roleLabels[profile.role] || profile.role
  const homePath = roleHomePaths[profile.role] || '/workspace'
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [demoMode, setDemoMode] = useState(() => sessionStorage.getItem(DEMO_MODE_STORAGE_KEY) === 'true')

  const isLobbyPath = path === '/' || path === '/login' || path === '/workspace'

  useEffect(() => {
    if (isLobbyPath && homePath !== '/workspace') {
      navigate(homePath, { replace: true })
    }
  }, [isLobbyPath, homePath])

  function toggleDemoMode(checked) {
    setDemoMode(checked)
    sessionStorage.setItem(DEMO_MODE_STORAGE_KEY, checked ? 'true' : 'false')
  }

  async function endSession() {
    setPending(true)
    setError('')
    try {
      await signOut()
      onSignedOut()
    } catch (failure) {
      setError(failure.message)
      setPending(false)
    }
  }

  const effectivePath = isLobbyPath && homePath !== '/workspace' ? homePath : path
  const employeeRoute = effectivePath === '/employees' || effectivePath.startsWith('/employees/')
  const itRoute = effectivePath === '/it' || effectivePath.startsWith('/it/')
  const accessDenied =
    (employeeRoute && profile.role !== 'HR') || (itRoute && profile.role !== 'IT_ADMIN')

  const navItems =
    profile.role === 'HR'
      ? [
          ['/employees', 'Employee directory', effectivePath === '/employees' || (effectivePath.startsWith('/employees/') && effectivePath !== '/employees/new')],
          ['/employees/new', '+ Register new hire', effectivePath === '/employees/new'],
        ]
      : profile.role === 'IT_ADMIN'
        ? [
            ['/it/deliveries', 'Delivery inspector', effectivePath === '/it/deliveries'],
            ['/it/connectors', 'Configured connectors', effectivePath === '/it' || effectivePath === '/it/connectors'],
            ['/it/mock-workspace', 'Mock Workspace Sandbox', effectivePath === '/it/mock-workspace'],
          ]
        : [['/workspace', 'Workspace overview', true]]

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="site-header">
        <div className="site-header-inner">
          <div className="flex items-center gap-4 lg:gap-6 min-w-0">
            <Brand href={homePath} />
            <nav className="shell-nav" aria-label="Primary workspace navigation">
              {navItems.map(([url, label, active]) => (
                <SpaLink
                  key={url}
                  href={url}
                  className="shell-nav-link"
                  aria-current={active ? 'page' : undefined}
                >
                  {label}
                </SpaLink>
              ))}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {profile.role === 'IT_ADMIN' && (
              <label
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer select-none transition-colors ${
                  demoMode
                    ? 'border-[#e8c374] bg-[#fff8e6] text-[#855a0e]'
                    : 'border-[#d3e1dc] bg-[#f8fbfa] text-slate-700 hover:bg-[#eef5f2]'
                }`}
                title="Reveal row-level US-15 duplicate delivery simulation buttons across the table"
              >
                <input
                  type="checkbox"
                  checked={demoMode}
                  onChange={(e) => toggleDemoMode(e.target.checked)}
                  className="accent-[#095e53] h-3.5 w-3.5"
                />
                <span>QA / Demo Mode</span>
              </label>
            )}

            <div className="hidden md:flex items-center gap-2.5 rounded-xl border border-[#dce7e3] bg-[#f8fbfa] px-3 py-1.5">
              <Avatar name={profile.full_name} size="sm" />
              <div className="leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-900">{profile.full_name}</span>
                  <span className="rounded-md bg-[#095e53] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                    {roleLabel}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <span className="truncate max-w-[11rem]">{profile.email}</span>
                  <span>·</span>
                  <SpaLink href="/change-password" className="text-[11px] font-semibold">
                    Change password
                  </SpaLink>
                </div>
              </div>
            </div>

            <SpaLink href="/change-password" className="secondary-action md:hidden !px-3 !py-1.5 !text-xs">
              Password
            </SpaLink>

            <button
              className="secondary-action !px-3.5 !py-1.5 !text-xs"
              type="button"
              onClick={endSession}
              disabled={pending}
            >
              {pending ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </div>
      </header>

      <main className="workspace flex-1 w-full">
        {error && (
          <p className="error mb-4" role="alert">
            {error}
          </p>
        )}

        {accessDenied && (
          <section className="surface-card max-w-xl mx-auto p-8 text-center space-y-3 my-8">
            <span className="inline-flex items-center rounded-full border border-[#fecaca] bg-[#fef2f2] px-3 py-1 text-xs font-semibold text-[#991b1b]">
              HTTP 403 · Role Isolation Guard
            </span>
            <h1>Access denied</h1>
            <p className="description">
              Your signed-in role (<strong>{roleLabel}</strong>) does not have authorization to view this workspace.
            </p>
            <div className="pt-2">
              <SpaLink href={homePath} className="primary-action">
                Return to {roleLabel} workspace
              </SpaLink>
            </div>
          </section>
        )}

        {!accessDenied && employeeRoute && profile.role === 'HR' && (
          <Employees path={effectivePath} />
        )}
        {!accessDenied && itRoute && profile.role === 'IT_ADMIN' && (
          <ITConsole path={effectivePath} demoMode={demoMode} onToggleDemoMode={toggleDemoMode} />
        )}
        {!accessDenied && !employeeRoute && !itRoute && (
          <RoleOverviewWorkspace profile={profile} />
        )}
      </main>
    </div>
  )
}

export default function App() {
  const { path, search } = useLocationState()
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const isRecovery = path === '/forgot-password' || path === '/reset-password'

  useEffect(() => {
    if (isRecovery) {
      setLoading(false)
      return
    }
    let mounted = true
    currentProfile()
      .then((user) => {
        if (mounted) setProfile(user)
      })
      .catch((failure) => {
        if (mounted) setError(failure.message)
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [isRecovery])

  if (path === '/forgot-password') return <ForgotPassword />
  if (path === '/reset-password') {
    return (
      <NewPassword
        reset
        onPasswordChanged={() => {
          setProfile(null)
          navigate('/login?password-updated', { replace: true })
        }}
      />
    )
  }

  if (loading) {
    return (
      <AuthCard
        eyebrow="Session Check"
        title="Checking your session…"
        description="Verifying your role-scoped access token with the hub."
      />
    )
  }

  if (error) {
    return (
      <AuthCard eyebrow="Connection Error" title="Session unavailable">
        <p role="alert" className="error">
          {error}
        </p>
        <nav className="card-links" aria-label="Session recovery">
          <button
            className="secondary-action"
            type="button"
            onClick={() => window.location.reload()}
          >
            Try again
          </button>
          <button
            className="secondary-action"
            type="button"
            onClick={() => {
              clearBrowserSession()
              setError('')
              setProfile(null)
              navigate('/login', { replace: true })
            }}
          >
            Back to sign in
          </button>
        </nav>
      </AuthCard>
    )
  }

  if (path === '/change-password') {
    return profile ? (
      <NewPassword
        homePath={roleHomePaths[profile.role] || '/workspace'}
        onPasswordChanged={() => {
          setProfile(null)
          navigate('/login?password-updated', { replace: true })
        }}
      />
    ) : (
      <Login
        forPasswordChange
        requestedPath={path}
        search={search}
        onAuthenticated={(user, destination) => {
          setProfile(user)
          navigate(destination, { replace: true })
        }}
      />
    )
  }

  return profile ? (
    <Workspace
      profile={profile}
      path={path}
      onSignedOut={() => {
        setProfile(null)
        navigate('/login', { replace: true })
      }}
    />
  ) : (
    <Login
      requestedPath={path}
      search={search}
      onAuthenticated={(user, destination) => {
        setProfile(user)
        navigate(destination, { replace: true })
      }}
    />
  )
}
