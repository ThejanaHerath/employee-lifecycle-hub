import { useEffect, useState } from 'react'
import { Activity, ArrowLeft, ChevronRight, UserPlus } from 'lucide-react'
import { employeeRequest } from './auth.js'
import { Avatar, CopyChip, SeqBadge, SpaLink, STATUS_LABELS } from './ui.jsx'
import { CrystalModal, Details, ErrorMessage, PageHeading, SearchField, StatusBadge } from './CrystalUI.jsx'
import { WorkforceDonut } from './WorkforceDonut.jsx'
import { HireWizard } from './HireWizard.jsx'
import { usePolling } from './usePolling.js'
import { useDirectory } from './useDirectory.js'

function EmployeeName({ employee }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar name={employee.full_name} />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="wrap-anywhere font-bold">{employee.full_name}</span>
          {employee.is_manager && <span className="status-pill tone-green">Manager</span>}
        </div>
        <p className="text-sub mt-0.5 text-xs">{employee.employee_code} · {employee.work_email}</p>
      </div>
    </div>
  )
}

const PAGE_SIZE = 12

function DirectoryRow({ employee, focused, expanded, toggle }) {
  return (
    <div className="py-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SpaLink href={`/employees/${employee.id}`}
          className="crystal-row-hover grid min-w-0 flex-[1_1_30rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl py-3 text-sm sm:px-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_8rem_1rem] lg:gap-4">
          <EmployeeName employee={employee} />
          <div className="col-start-1 min-w-0 lg:col-auto">
            <p className="font-medium">{employee.job_role}</p>
            <p className="text-sub mt-0.5 text-xs">{employee.department_team}</p>
          </div>
          <div><StatusBadge value={employee.employment_status} /></div>
          <ChevronRight size={17} className="text-sub col-start-2 row-start-1 justify-self-end lg:col-auto lg:row-auto" />
        </SpaLink>
        {focused && (
          <button type="button" className="crystal-btn-secondary inline-flex w-36 items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold"
            aria-expanded={expanded} aria-label={`Setup progress for ${employee.full_name}`} onClick={toggle}>
            <Activity size={15} />{expanded ? 'Hide progress' : 'View progress'}
          </button>
        )}
      </div>
      {focused && expanded && <SetupProgress employeeId={employee.id} compact />}
    </div>
  )
}

function Directory({ employees, focused }) {
  const [draft, setDraft] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('ALL')
  const [page, setPage] = useState(0)
  const [preview, setPreview] = useState(null)
  const search = useDirectory(query ? `?q=${encodeURIComponent(query)}` : null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(draft.trim())
      setPage(0)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [draft])

  const matches = query ? search.items : employees
  const filtered = matches?.filter((employee) => status === 'ALL' || employee.employment_status === status)
  const start = page * PAGE_SIZE
  return (
    <section className="crystal-card panel space-y-5" aria-label="Employee directory">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="panel-title">Employee directory</h2>
          <p className="text-sub mt-1 text-xs">Open a record to check platform access and setup progress.</p>
        </div>
        {!focused && <SpaLink href="/employees?view=directory" className="crystal-btn-secondary action">Lifecycle Activity <ChevronRight size={15} /></SpaLink>}
      </div>
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <SearchField value={draft} onChange={setDraft} placeholder="Search by name or work email" />
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'ACTIVE', 'ON_LEAVE', 'EXITED'].map((filter) => (
            <button key={filter} type="button" aria-pressed={status === filter}
              onClick={() => { setStatus(filter); setPage(0) }}
              className={`rounded-full px-3 py-2 text-xs font-bold ${status === filter ? 'surge-cta' : 'crystal-btn-secondary'}`}>
              {STATUS_LABELS[filter] || 'All'}
            </button>
          ))}
        </div>
      </div>
      {search.error ? <ErrorMessage message={search.error} /> : !filtered ? (
        <p role="status" className="hint">Searching…</p>
      ) : !filtered.length ? (
        <p role="status" className="hint">No employees found.</p>
      ) : (
        <>
          <div className="rows">
            <div className="eyebrow text-sub hidden items-center gap-2 pb-3 lg:flex">
              <div className="grid flex-1 grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_8rem_1rem] gap-4 px-3">
                <span>Employee</span><span>Role &amp; team</span><span>Status</span>
              </div>
              {focused && <span className="w-36 text-center">Setup</span>}
            </div>
            {filtered.slice(start, start + PAGE_SIZE).map((employee) => (
              <DirectoryRow key={employee.id} employee={employee} focused={focused} expanded={preview === employee.id}
                toggle={() => setPreview(preview === employee.id ? null : employee.id)} />
            ))}
          </div>
          {filtered.length > PAGE_SIZE && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-sm">
              <button type="button" disabled={!page} className="crystal-btn-secondary action" onClick={() => setPage(page - 1)}>Previous</button>
              <span>{start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} of {filtered.length}</span>
              <button type="button" disabled={start + PAGE_SIZE >= filtered.length} className="crystal-btn-secondary action" onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </section>
  )
}

function Overview({ profile, directory }) {
  const { items, error } = useDirectory('')
  return (
    <>
      <PageHeading eyebrow="HR Officer" title={directory ? 'Lifecycle Activity' : `Welcome back, ${profile.full_name}`}
        subtitle={directory ? 'Find an employee and review their current lifecycle status.' : 'Review headcount and manage employee onboarding and exits.'}>
        <SpaLink href="/employees/new" className="surge-cta action"><UserPlus size={17} />Register new hire</SpaLink>
      </PageHeading>
      {error ? <ErrorMessage message={error} /> : !items ? <p role="status" className="hint">Loading employees…</p> : (
        <>
          {!directory && <WorkforceDonut employees={items} />}
          <Directory employees={items} focused={directory} />
        </>
      )}
    </>
  )
}

function SetupProgress({ employeeId, compact = false }) {
  const { data, error } = usePolling(`/api/employees/${employeeId}/setup-progress`)
  const platforms = data?.platforms || []
  const complete = platforms.filter((platform) => platform.status === 'COMPLETE').length
  const exiting = data?.phase === 'OFFBOARDING'
  return (
    <section className={compact ? 'crystal-subtle my-3 space-y-3 rounded-2xl p-4' : 'crystal-card panel space-y-4'}>
      <h2 className="panel-title">{!data ? 'Setup progress' : exiting ? 'Offboarding progress' : 'Onboarding progress'}</h2>
      {error ? <ErrorMessage message={error} /> : !data ? <p className="hint">Checking access…</p> : !platforms.length ? (
        <p className="hint">No platform deliveries for this transition.</p>
      ) : (
        <>
          <div className="space-y-2">
            <p className="text-sub text-xs">{complete} of {platforms.length} complete · Updates every 3 seconds</p>
            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--border-subtle)]">
              <div className="h-full rounded-full bg-[var(--status-green-dot)] transition-all" style={{ width: `${100 * complete / platforms.length}%` }} />
            </div>
          </div>
          {platforms.map((platform) => (
            <div key={platform.connector_id} className="crystal-subtle space-y-2 rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold">{platform.connector_name}</h3>
                <StatusBadge value={platform.status} />
              </div>
              <p className="text-sub text-xs leading-relaxed">
                {platform.status === 'FAILED' ? 'Contact IT with the employee code for help.'
                  : platform.status === 'COMPLETE' ? (exiting ? 'Managed access revoked.' : 'Access confirmed.')
                  : exiting ? 'Waiting for revocation.'
                  : platform.connector_id === 'github_org' ? 'Waiting for an invitation or membership confirmation.'
                  : 'Waiting for account setup.'}
              </p>
            </div>
          ))}
        </>
      )}
    </section>
  )
}

function ExitDialog({ employee, onClose, onExit, onConflict }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function confirm(event) {
    event.preventDefault()
    if (pending || employee.employment_status === 'EXITED') return
    setPending(true)
    setError('')
    try {
      const updated = await employeeRequest(`/${employee.id}/exit`, {
        method: 'POST',
        body: { exit_date: new FormData(event.currentTarget).get('exit_date') },
      })
      onExit(updated)
    } catch (failure) {
      if (failure.status === 409) return onConflict(failure.message)
      setError(failure.message)
      setPending(false)
    }
  }
  return (
    <CrystalModal title="Record employee exit" subtitle={`${employee.full_name} · ${employee.employee_code}`}
      onClose={onClose} busy={pending}>
      <form onSubmit={confirm} className="space-y-5">
        <p className="hint">This marks the employee as exited and queues access revocation for connected platforms.</p>
        <label className="field-label">
          <span>Effective exit date</span>
          <input name="exit_date" type="date" min={employee.start_date} required
            defaultValue={new Date().toLocaleDateString('sv-SE')} className="crystal-input field" />
        </label>
        <ErrorMessage message={error} />
        <div className="flex flex-wrap justify-end gap-3 border-t pt-4">
          <button type="button" className="action crystal-btn-secondary" onClick={onClose} disabled={pending}>Cancel</button>
          <button type="submit" className="action surge-cta" disabled={pending}>{pending ? 'Recording…' : 'Confirm exit'}</button>
        </div>
      </form>
    </CrystalModal>
  )
}

function EmployeeDetail({ id }) {
  const [employee, setEmployee] = useState(null)
  const [error, setError] = useState('')
  const [exitOpen, setExitOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [conflict, setConflict] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    employeeRequest(`/${id}`, { signal: controller.signal })
      .then((record) => { if (!controller.signal.aborted) setEmployee(record) })
      .catch((failure) => { if (!controller.signal.aborted) setError(failure.message) })
    return () => controller.abort()
  }, [id, conflict])

  if (error) return <ErrorMessage message={error} />
  if (!employee) return <p className="hint" role="status">Loading employee…</p>
  const exited = employee.employment_status === 'EXITED'
  return (
    <>
      <div className="crystal-hero panel flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 space-y-3">
          <h1 className="eyebrow accent">Employee record</h1>
          <EmployeeName employee={employee} />
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge value={employee.employment_status} />
            <SeqBadge version={employee.sequence_version} />
          </div>
        </div>
        <button type="button" className="crystal-btn-secondary action" disabled={exited} onClick={() => setExitOpen(true)}>
          {exited ? 'Exit recorded' : 'Record exit'}
        </button>
      </div>
      {notice && <p className="notice" role="status">{notice}</p>}
      <ErrorMessage message={conflict} />
      <div className="grid items-start gap-5 xl:grid-cols-[1.25fr_1fr]">
        <section className="crystal-card panel space-y-5">
          <h2 className="panel-title">Employment details</h2>
          <Details fields={[
            ['Employee ID', <CopyChip value={employee.id} />],
            ['Start date', employee.start_date],
            ['Job role', employee.job_role],
            ['Department / team', employee.department_team],
            ['Reporting manager', employee.manager_name || 'Unassigned'],
            ['Manager ID', employee.manager_id && <CopyChip value={employee.manager_id} />],
            ['GitHub username', employee.github_username],
            ['Jira account ID', employee.jira_account_id],
            ...(employee.leave_start_date ? [['Leave start date', employee.leave_start_date]] : []),
            ...(employee.exit_date ? [['Exit date', employee.exit_date]] : []),
          ]} />
        </section>
        <SetupProgress key={employee.sequence_version} employeeId={id} />
      </div>
      {exitOpen && (
        <ExitDialog employee={employee} onClose={() => setExitOpen(false)}
          onConflict={(message) => {
            // Another HR session recorded the exit. Reload its authoritative version.
            setExitOpen(false)
            setEmployee(null)
            setConflict(message)
          }}
          onExit={(updated) => {
            setEmployee(updated)
            setExitOpen(false)
            setNotice('Exit recorded. Access revocation has been queued.')
          }} />
      )}
    </>
  )
}

export default function HrWorkspace({ path, directory, profile }) {
  if (path === '/employees') return <Overview directory={directory} profile={profile} />
  const id = path.slice('/employees/'.length)
  return (
    <>
      <SpaLink href="/employees?view=directory" className="text-sub inline-flex items-center gap-2 text-sm font-semibold hover:underline">
        <ArrowLeft size={16} /> Back to employee directory
      </SpaLink>
      {path === '/employees/new' ? <HireWizard />
        : /^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id) ? <EmployeeDetail key={id} id={id} />
        : <ErrorMessage message="Employee record not found." />}
    </>
  )
}
