import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { Activity, Cable, LayoutDashboard, Monitor, UserPlus, Users } from 'lucide-react'
import { clearBrowserSession, currentProfile, signIn, signOut } from './auth.js'
import { navigate, SpaLink, useLocationState } from './ui.jsx'
import { Details, ErrorMessage, PageHeading, ThemeToggle } from './CrystalUI.jsx'
import { AuthPortal } from './AuthPortal.jsx'
import { SidebarShell } from './SidebarShell.jsx'

const HrWorkspace = lazy(() => import('./HrWorkspace.jsx'))
const ItWorkspace = lazy(() => import('./ItWorkspace.jsx'))

const roleLabels = {
  HR: 'HR Officer',
  IT_ADMIN: 'IT Platform Admin',
  AUDITOR: 'Security Auditor',
  MANAGER: 'Department Manager',
  EMPLOYEE: 'Employee',
  PAYROLL_ADMIN: 'Payroll Administrator',
}

const upcoming = {
  AUDITOR: 'Access history and audit records',
  MANAGER: 'Direct reports and team access',
  EMPLOYEE: 'Employment details and connected accounts',
  PAYROLL_ADMIN: 'Mock Payroll profiles and sync results',
}

const navigation = {
  HR: [
    ['/employees', 'Overview', LayoutDashboard],
    ['/employees/new', 'Register new hire', UserPlus],
    ['/employees?view=directory', 'Lifecycle Activity', Users],
  ],
  IT_ADMIN: [
    ['/it/deliveries', 'Delivery Inspector', Activity],
    ['/it/connectors', 'Connectors', Cable],
    ['/it/mock-workspace', 'Mock Workspace', Monitor],
  ],
}
const workspaceNav = [['/workspace', 'Overview', LayoutDashboard]]

function homeFor(role) {
  return navigation[role]?.[0][0] || '/workspace'
}

function RoleOverview({ profile }) {
  return (
    <div className="space-y-6">
      <PageHeading eyebrow={roleLabels[profile.role]} title={`Welcome back, ${profile.full_name}`} />
      <section className="crystal-card panel space-y-5">
        <h2 className="panel-title">Your account</h2>
        <Details fields={[['Work email', profile.email], ['Workspace', roleLabels[profile.role]]]} />
        <SpaLink href="/change-password" className="crystal-btn-secondary action">Change password</SpaLink>
      </section>
      <section className="crystal-subtle panel flex flex-wrap items-center gap-3">
        <span className="pill">Sprint 2</span>
        <h2 className="font-semibold">{upcoming[profile.role]}</h2>
      </section>
    </div>
  )
}

function Workspace({ profile, path, search, onSignedOut, toggle }) {
  const { role } = profile
  const home = homeFor(role)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const lobby = path === '/login' || path === '/workspace'
  const route = lobby ? home : path === '/it' ? '/it/connectors' : path
  const hr = route === '/employees' || route.startsWith('/employees/')
  const it = route.startsWith('/it/')
  const denied = (hr && role !== 'HR') || (it && role !== 'IT_ADMIN')
  const directory = route === '/employees' && new URLSearchParams(search).get('view') === 'directory'
  const active = directory || (hr && route !== '/employees/new' && route !== '/employees')
    ? '/employees?view=directory' : route

  useEffect(() => {
    if (lobby && path !== home) navigate(home, { replace: true })
  }, [lobby, path, home])

  async function endSession() {
    setPending(true)
    setError('')
    try {
      await signOut()
      sessionStorage.removeItem('elh-qa-demo-mode')
      onSignedOut()
    } catch (failure) {
      setError(failure.message)
      setPending(false)
    }
  }

  let content
  if (denied || (!hr && !it && route !== '/workspace')) {
    content = (
      <section className="crystal-card panel space-y-4">
        <h1 className="page-title">{denied ? 'Access denied' : 'Page not found'}</h1>
        {denied && <p className="hint">Your account does not have access to this workspace.</p>}
        <SpaLink href={home} className="action surge-cta">Back to workspace</SpaLink>
      </section>
    )
  } else if (hr) {
    content = <HrWorkspace path={route} directory={directory} profile={profile} />
  } else if (it) {
    content = <ItWorkspace path={route} profile={profile} />
  } else {
    content = <RoleOverview profile={profile} />
  }

  return (
    <SidebarShell profile={profile} roleLabel={roleLabels[role]} toggle={toggle}
      items={navigation[role] || workspaceNav} active={active} onSignOut={endSession} pending={pending}>
      <ErrorMessage message={error} />
      <Suspense fallback={<p role="status" className="hint">Loading workspace…</p>}>
        {content}
      </Suspense>
    </SidebarShell>
  )
}

export default function App() {
  const { path, search } = useLocationState()
  const [theme, setTheme] = useState(() => localStorage.getItem('surge-hub-theme') === 'light' ? 'light' : 'dark')
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const recovery = path === '/forgot-password' || path === '/reset-password'

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('surge-hub-theme', theme)
  }, [theme])
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [path, search])

  useEffect(() => {
    if (recovery) return
    let mounted = true
    currentProfile()
      .then((user) => { if (mounted) setProfile(user) })
      .catch((failure) => { if (mounted) setError(failure.message) })
      .finally(() => { if (mounted) setLoading(false) })
    return () => { mounted = false }
  }, [recovery])

  async function authenticate(email, password) {
    await signIn(email, password)
    const user = await currentProfile()
    if (!user) throw new Error('The signed-in session has no active profile.')
    setProfile(user)
    if (path === '/change-password' || /^\/(employees|it)(\/|$)/.test(path)) return
    navigate(homeFor(user.role), { replace: true })
  }

  function returnToLogin(updated = false) {
    setProfile(null)
    setError('')
    navigate(updated ? '/login?password-updated' : '/login', { replace: true })
  }

  const toggle = <ThemeToggle theme={theme} onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
  if (recovery || loading || error || !profile || path === '/change-password') {
    return (
      <AuthPortal key={`${path}-${Boolean(profile)}`} path={path} theme={theme} toggle={toggle}
        checking={!recovery && loading} sessionError={!recovery && error}
        homePath={profile && homeFor(profile.role)} authenticate={authenticate}
        passwordUpdated={new URLSearchParams(search).has('password-updated')}
        onPasswordChanged={() => returnToLogin(true)}
        onClearSession={() => { clearBrowserSession(); returnToLogin() }} />
    )
  }
  return <Workspace profile={profile} path={path} search={search} toggle={toggle} onSignedOut={returnToLogin} />
}
