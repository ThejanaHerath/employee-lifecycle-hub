import { useEffect, useRef, useState } from 'react'
import { employeeRequest } from './auth.js'
import { usePolling } from './usePolling.js'
import {
  Avatar,
  CopyChip,
  LivePulse,
  SeqBadge,
  SpaLink,
  StatusBadge,
  navigate,
} from './ui.jsx'
import './employees.css'

const directoryPath = '/employees'
const hirePath = '/employees/new'
const detailPath = (id) => `${directoryPath}/${id}`

function listPath(query, after, { managersOnly = false } = {}) {
  const search = new URLSearchParams()
  if (query) search.set('q', query)
  if (after) search.set('after', after)
  if (managersOnly) search.set('managers_only', 'true')
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

function ManagerBadge() {
  return (
    <span className="inline-flex items-center rounded-full border border-[#095e53]/25 bg-[#e3f2ed] px-2 py-0.5 text-[11px] font-semibold text-[#095e53]">
      Manager
    </span>
  )
}

function platformHint(platform, phase) {
  const isOffboarding = phase === 'OFFBOARDING'
  if (platform.status === 'COMPLETE') {
    return isOffboarding
      ? 'Managed access revoked and verified.'
      : 'Day-one account and mapped access confirmed.'
  }
  if (platform.status === 'FAILED') {
    return 'Sync failed — refer employee code to IT Admin Delivery Inspector.'
  }
  if (platform.connector_id === 'github_org' && !isOffboarding) {
    return 'Invitation queued or awaiting GitHub organization acceptance.'
  }
  return isOffboarding
    ? 'Revocation queued in transactional outbox.'
    : 'Provisioning queued in transactional outbox.'
}

function SetupProgress({ employeeId, compact = false }) {
  const { data, error } = usePolling(`/api/employees/${employeeId}/setup-progress`)
  const platforms = data?.platforms || []
  const completedCount = platforms.filter((p) => p.status === 'COMPLETE').length
  const failedCount = platforms.filter((p) => p.status === 'FAILED').length
  const pct = platforms.length ? Math.round((completedCount / platforms.length) * 100) : 0
  const heading = data?.phase === 'OFFBOARDING' ? 'Offboarding progress' : 'Onboarding progress'

  return (
    <section
      className={compact ? 'space-y-3' : 'surface-card p-5 sm:p-6 space-y-4'}
      aria-labelledby={`setup-progress-${employeeId}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id={`setup-progress-${employeeId}`}
            className={compact ? 'text-xs font-semibold uppercase tracking-wider text-slate-500' : 'text-lg font-semibold text-slate-900'}
          >
            {heading}
          </h2>
          {!compact && (
            <p className="text-xs text-slate-500 mt-0.5">
              Role-safe platform status summary (US-17)
            </p>
          )}
        </div>
        <LivePulse label="Live · 3s" />
      </div>

      {error && (
        <p className="error" role="alert">
          Setup progress is unavailable.
        </p>
      )}
      {!data && !error && (
        <p className="description" role="status">
          Loading setup progress…
        </p>
      )}
      {data && platforms.length === 0 && (
        <p className="text-xs text-slate-500 rounded-xl border border-[#dce7e3] bg-[#f8fbfa] p-3">
          No connector deliveries queued for this lifecycle transition.
        </p>
      )}

      {platforms.length > 0 && (
        <>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-slate-600">
                {completedCount} of {platforms.length} platforms complete
              </span>
              <span className={failedCount > 0 ? 'text-[#991b1b] font-semibold' : 'text-[#095e53] font-semibold'}>
                {failedCount > 0 ? `${failedCount} needs attention` : `${pct}%`}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#e6efec]">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  failedCount > 0 ? 'bg-[#ef4444]' : 'bg-[#095e53]'
                }`}
                style={{ width: `${Math.max(pct, failedCount > 0 ? 100 : 8)}%` }}
              />
            </div>
          </div>

          <div className="space-y-2">
            {platforms.map((platform) => (
              <div
                key={platform.connector_id}
                className="flex items-start justify-between gap-3 rounded-xl border border-[#dce7e3] bg-[#f9fcfb] p-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900">{platform.connector_name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {platformHint(platform, data.phase)}
                  </div>
                </div>
                <StatusBadge value={platform.status} />
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

function ExitDialog({ employee, onClose, onExit }) {
  const dialog = useRef(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (dialog.current && !dialog.current.open) {
      dialog.current.showModal()
    }
  }, [])

  async function confirm(event) {
    event.preventDefault()
    setError('')
    setPending(true)
    const exitDate = new FormData(event.currentTarget).get('exit_date')
    try {
      const updated = await employeeRequest(`/${employee.id}/exit`, {
        method: 'POST',
        body: { exit_date: exitDate },
      })
      onExit(updated)
    } catch (failure) {
      setError(failure.message)
      setPending(false)
    }
  }

  return (
    <dialog
      ref={dialog}
      className="exit-dialog"
      aria-labelledby="exit-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!pending) onClose()
      }}
    >
      <form onSubmit={confirm} className="p-6 space-y-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center rounded-full border border-[#fecaca] bg-[#fef2f2] px-2.5 py-0.5 text-xs font-semibold text-[#991b1b]">
            Offboarding Transition · US-09
          </span>
          <h2 id="exit-title" className="text-xl font-semibold text-slate-900">
            Record employee exit
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            <strong>{employee.full_name}</strong> ({employee.employee_code}) will be marked as{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">EXITED</code>, incrementing{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">
              Seq v{employee.sequence_version} → v{employee.sequence_version + 1}
            </code>{' '}
            and atomically queuing access revocation across connected platforms.
          </p>
        </div>

        <label className="form-field">
          Effective exit date
          <input
            name="exit_date"
            type="date"
            min={employee.start_date}
            defaultValue={new Date().toISOString().slice(0, 10)}
            required
          />
        </label>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 border-t border-[#e5eeeb] pt-4">
          <button
            type="button"
            className="secondary-action"
            onClick={onClose}
            disabled={pending}
          >
            Cancel
          </button>
          <button type="submit" className="danger-action !bg-[#b91c1c] !text-white !border-[#b91c1c] hover:!bg-[#991b1b]" disabled={pending}>
            {pending ? 'Recording…' : 'Confirm exit'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

function DirectoryInspectorPane({ summaryItem, refreshKey, onEmployeeExited }) {
  const [detail, setDetail] = useState(null)
  const [error, setError] = useState('')
  const [exitOpen, setExitOpen] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!summaryItem?.id) return
    const controller = new AbortController()
    setDetail(null)
    setError('')
    setNotice('')
    employeeRequest(`/${encodeURIComponent(summaryItem.id)}`, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setDetail(result)
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.message)
      })
    return () => controller.abort()
  }, [summaryItem?.id, refreshKey])

  if (!summaryItem) {
    return (
      <aside className="surface-card p-6 text-center text-sm text-slate-500">
        Select an employee from the directory table to preview their authoritative record and live platform setup progress.
      </aside>
    )
  }

  const record = detail || summaryItem

  return (
    <aside className="surface-card p-5 space-y-4 lg:sticky lg:top-20" aria-label="Selected employee inspector">
      <div className="flex items-start justify-between gap-3 border-b border-[#e4eeea] pb-4">
        <div className="flex items-start gap-3 min-w-0">
          <Avatar name={record.full_name} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="text-base font-semibold text-slate-900 truncate">{record.full_name}</h2>
              {record.is_manager && <ManagerBadge />}
              <StatusBadge value={record.employment_status} />
              {detail && <SeqBadge version={detail.sequence_version} />}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-700">{record.employee_code}</span>
              <span>·</span>
              <CopyChip value={record.id} />
            </div>
          </div>
        </div>
      </div>

      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {/* Progressive Disclosure: Null Leave/Exit dates hidden while ACTIVE */}
      <dl className="grid grid-cols-2 gap-3 text-xs">
        <div>
          <dt className="text-slate-500">Work email</dt>
          <dd className="mt-0.5 font-medium text-slate-900 break-all">{record.work_email}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Job role</dt>
          <dd className="mt-0.5 font-medium text-slate-900">{record.job_role}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Department / team</dt>
          <dd className="mt-0.5 font-medium text-slate-900">{record.department_team}</dd>
        </div>
        <div>
          <dt className="text-slate-500">GitHub handle</dt>
          <dd className="mt-0.5 font-mono text-slate-800">
            {detail ? (detail.github_username ? `@${detail.github_username}` : 'Not linked') : '…'}
          </dd>
        </div>
        {detail && (
          <>
            <div>
              <dt className="text-slate-500">Manager</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {detail.manager_id ? (
                  <SpaLink href={detailPath(detail.manager_id)}>
                    {detail.manager_name || detail.manager_id}
                  </SpaLink>
                ) : (
                  'None assigned'
                )}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Start date</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{detail.start_date}</dd>
            </div>
            {detail.leave_start_date && (
              <div>
                <dt className="text-slate-500">Leave start date</dt>
                <dd className="mt-0.5 font-semibold text-[#92400e]">{detail.leave_start_date}</dd>
              </div>
            )}
            {detail.exit_date && (
              <div>
                <dt className="text-slate-500">Effective exit date</dt>
                <dd className="mt-0.5 font-semibold text-[#991b1b]">{detail.exit_date}</dd>
              </div>
            )}
          </>
        )}
      </dl>

      <div className="border-t border-[#e4eeea] pt-4">
        <SetupProgress key={`${record.id}-${detail?.sequence_version ?? 0}`} employeeId={record.id} compact />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e4eeea] pt-4">
        <SpaLink href={detailPath(record.id)} className="secondary-action !px-3 !py-2 !text-xs">
          Open full record →
        </SpaLink>
        {record.employment_status !== 'EXITED' && detail && (
          <button
            type="button"
            className="danger-action !px-3 !py-2 !text-xs"
            onClick={() => setExitOpen(true)}
          >
            Record exit
          </button>
        )}
      </div>

      {exitOpen && detail && (
        <ExitDialog
          employee={detail}
          onClose={() => setExitOpen(false)}
          onExit={(updated) => {
            setDetail(updated)
            setExitOpen(false)
            setNotice('Exit recorded and offboarding events queued.')
            onEmployeeExited(updated)
          }}
        />
      )}
    </aside>
  )
}

function EmployeeDirectory() {
  const [draft, setDraft] = useState('')
  const [search, setSearch] = useState({ query: '', cursors: [null] })
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [page, setPage] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [error, setError] = useState('')

  // Debounced live search when typing
  useEffect(() => {
    const trimmed = draft.trim()
    if (trimmed === search.query) return
    const timer = window.setTimeout(() => {
      setSearch({ query: trimmed, cursors: [null] })
    }, 260)
    return () => window.clearTimeout(timer)
  }, [draft, search.query])

  useEffect(() => {
    const controller = new AbortController()
    setError('')
    employeeRequest(listPath(search.query, search.cursors.at(-1)), { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) {
          setPage(result)
          if (result.items.length > 0 && !result.items.some((item) => item.id === selectedId)) {
            setSelectedId(result.items[0].id)
          }
        }
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.message)
      })
    return () => controller.abort()
  }, [search])

  const allItems = page?.items || []
  const activeCount = allItems.filter((e) => e.employment_status === 'ACTIVE').length
  const leaveCount = allItems.filter((e) => e.employment_status === 'ON_LEAVE').length
  const exitedCount = allItems.filter((e) => e.employment_status === 'EXITED').length

  const visibleItems =
    statusFilter === 'ALL'
      ? allItems
      : allItems.filter((e) => e.employment_status === statusFilter)

  const selectedSummary =
    visibleItems.find((item) => item.id === selectedId) || visibleItems[0] || null

  function handleExitedInInspector(updated) {
    setPage((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) =>
              item.id === updated.id
                ? { ...item, employment_status: updated.employment_status }
                : item
            ),
          }
        : prev
    )
    setRefreshKey((k) => k + 1)
  }

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#095e53]">
            HR System of Record · Single Source of Truth
          </div>
          <h1 className="mt-0.5">Employee directory</h1>
          <p className="description">
            Search authoritative employee records, register new hires, and monitor real-time platform provisioning.
          </p>
        </div>
        <SpaLink className="primary-action" href={hirePath}>
          + Register new hire
        </SpaLink>
      </div>

      {/* KPI Summary Strip */}
      {page && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            ['Directory View', allItems.length, 'Loaded records on page', 'text-slate-900'],
            ['Active Staff', activeCount, 'Provisioned & active', 'text-[#065f46]'],
            ['On Leave', leaveCount, 'Leave transitions', 'text-[#92400e]'],
            ['Exited Staff', exitedCount, 'Access revoked', 'text-slate-600'],
          ].map(([label, count, hint, tone]) => (
            <div key={label} className="surface-card px-4 py-3.5">
              <div className="text-xs font-medium text-slate-500">{label}</div>
              <div className={`mt-1 text-2xl font-semibold tabular-nums ${tone}`}>{count}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{hint}</div>
            </div>
          ))}
        </div>
      )}

      {/* Search & Status Filter Bar */}
      <div className="surface-card p-4 flex flex-wrap items-end justify-between gap-4">
        <form
          className="flex flex-wrap items-end gap-2.5 flex-1 min-w-[16rem]"
          onSubmit={(event) => {
            event.preventDefault()
            setSearch({ query: draft.trim(), cursors: [null] })
          }}
        >
          <label className="form-field flex-1 min-w-[14rem]">
            Search by name or work email
            <input
              type="search"
              placeholder="e.g. Amaya Bandara or @surge-demo.test"
              maxLength={200}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
          </label>
          <button className="secondary-action" type="submit">
            Search
          </button>
          {(draft || search.query) && (
            <button
              type="button"
              className="secondary-action !text-slate-500"
              onClick={() => {
                setDraft('')
                setSearch({ query: '', cursors: [null] })
              }}
            >
              Clear
            </button>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by employment status">
          {[
            ['ALL', `All (${allItems.length})`],
            ['ACTIVE', `Active (${activeCount})`],
            ['ON_LEAVE', `On leave (${leaveCount})`],
            ['EXITED', `Exited (${exitedCount})`],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className="filter-pill"
              aria-pressed={statusFilter === key}
              onClick={() => setStatusFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!error && !page && (
        <div className="surface-card p-8 text-center">
          <p className="description" role="status">
            Loading employees…
          </p>
        </div>
      )}
      {page && allItems.length === 0 && (
        <div className="surface-card p-10 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900" role="status">
            No employee records found.
          </p>
          <p className="text-sm text-slate-500">
            {search.query
              ? `No records matched "${search.query}". Try clearing your search filter.`
              : 'Register your first new hire to emit an atomic employee.hired outbox event.'}
          </p>
        </div>
      )}

      {page && allItems.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Directory Master Table */}
          <div className="lg:col-span-7 space-y-3">
            {visibleItems.length === 0 ? (
              <div className="surface-card p-8 text-center space-y-2">
                <p className="text-sm font-medium text-slate-700" role="status">
                  No records on this page match status filter &ldquo;{statusFilter.replace('_', ' ')}&rdquo;.
                </p>
                <button
                  type="button"
                  className="secondary-action !text-xs"
                  onClick={() => setStatusFilter('ALL')}
                >
                  Show all statuses
                </button>
              </div>
            ) : (
              <div className="hr-table-wrap">
                <table className="hr-table" aria-label="Employee directory">
                  <thead>
                    <tr>
                      <th scope="col">Employee</th>
                      <th scope="col">Role &amp; department</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleItems.map((employee) => {
                      const isSelected = selectedSummary?.id === employee.id
                      return (
                        <tr
                          key={employee.id}
                          className="hr-row"
                          data-selected={isSelected}
                          onClick={() => setSelectedId(employee.id)}
                        >
                          <td>
                            <div className="flex items-center gap-3">
                              <Avatar name={employee.full_name} size="sm" />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <SpaLink
                                    href={detailPath(employee.id)}
                                    className="font-semibold text-slate-900 hover:text-[#095e53]"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {employee.full_name}
                                  </SpaLink>
                                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                                    {employee.employee_code}
                                  </span>
                                  {employee.is_manager && <ManagerBadge />}
                                </div>
                                <div className="text-xs text-slate-500 truncate">
                                  {employee.work_email}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="font-medium text-slate-800">{employee.job_role}</div>
                            <div className="text-xs text-slate-500">{employee.department_team}</div>
                          </td>
                          <td>
                            <StatusBadge value={employee.employment_status} />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {(search.cursors.length > 1 || page.next_cursor) && (
              <nav
                className="flex items-center justify-between rounded-xl border border-[#dce7e3] bg-white px-4 py-2.5"
                aria-label="Employee directory pages"
              >
                <span className="text-xs text-slate-500">Page {search.cursors.length}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="secondary-action !px-3 !py-1.5 !text-xs"
                    disabled={search.cursors.length < 2}
                    onClick={() => setSearch({ ...search, cursors: search.cursors.slice(0, -1) })}
                  >
                    Previous page
                  </button>
                  <button
                    type="button"
                    className="secondary-action !px-3 !py-1.5 !text-xs"
                    disabled={!page.next_cursor}
                    onClick={() =>
                      setSearch({ ...search, cursors: [...search.cursors, page.next_cursor] })
                    }
                  >
                    Next page
                  </button>
                </div>
              </nav>
            )}
          </div>

          {/* Right: Docked Quick Inspector + Live Setup Progress */}
          <div className="lg:col-span-5">
            <DirectoryInspectorPane
              summaryItem={selectedSummary}
              refreshKey={refreshKey}
              onEmployeeExited={handleExitedInInspector}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function HireField({ label, name, hint, ...options }) {
  return (
    <label className="form-field">
      <span>{label}</span>
      <input name={name} {...options} />
      {hint && <span className="field-help">{hint}</span>}
    </label>
  )
}

const SEEDED_JOB_ROLES = [
  {
    value: 'Software Engineer',
    label: 'Software Engineer (GitHub: engineering · Workspace: #engineering)',
  },
  {
    value: 'QA Engineer',
    label: 'QA Engineer (GitHub: qa · Workspace: #qa)',
  },
  {
    value: 'Product Manager',
    label: 'Product Manager (GitHub: product · Workspace: #product)',
  },
]

const SEEDED_TEAMS = ['Engineering', 'QA', 'Product']

function HireSelect({ label, name, hint, placeholder, options, required }) {
  return (
    <label className="form-field">
      <span>{label}</span>
      <select name={name} defaultValue="" required={required}>
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((option) => {
          const value = typeof option === 'string' ? option : option.value
          const text = typeof option === 'string' ? option : option.label
          return (
            <option key={value} value={value}>
              {text}
            </option>
          )
        })}
      </select>
      {hint && <span className="field-help">{hint}</span>}
    </label>
  )
}

function ManagerPicker() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      employeeRequest(listPath(query.trim(), null, { managersOnly: true }), {
        signal: controller.signal,
      })
        .then(({ items }) => {
          if (controller.signal.aborted) return
          setResults(items.filter((item) => item.is_manager && item.employment_status !== 'EXITED'))
          setError('')
        })
        .catch(() => {
          if (!controller.signal.aborted) setError('Manager search is unavailable. Try again.')
        })
    }, 250)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  const options =
    selected && !results.some(({ id }) => id === selected.id) ? [selected, ...results] : results

  return (
    <fieldset className="rounded-xl border border-[#dce7e3] bg-[#f9fcfb] p-4 space-y-3">
      <legend className="px-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
        Reporting Line · Department Manager (optional)
      </legend>
      <div className="hire-grid">
        <label className="form-field">
          Filter department managers
          <input
            type="search"
            placeholder="Search managers by name or email…"
            maxLength={200}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label className="form-field">
          Select a manager
          <select
            name="manager_id"
            value={selected?.id || ''}
            onChange={(event) =>
              setSelected(options.find(({ id }) => id === event.target.value) || null)
            }
          >
            <option value="">No manager assigned</option>
            {options.map(({ id, full_name, department_team }) => (
              <option value={id} key={id}>
                {full_name} — {department_team}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  )
}

function RegisterHire() {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setPending(true)
    setError('')
    const keys = new FormData(event.currentTarget)
    const values = Object.fromEntries([...keys].map(([name, value]) => [name, value.trim()]))
    try {
      const employee = await employeeRequest('', {
        method: 'POST',
        body: {
          ...values,
          github_username: values.github_username || null,
          manager_id: values.manager_id || null,
        },
      })
      navigate(detailPath(employee.id), { replace: true })
    } catch (failure) {
      setError(failure.message)
      setPending(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <SpaLink href={directoryPath} className="text-xs font-semibold">
          ← Back to employee directory
        </SpaLink>
        <h1 className="mt-2">Register new hire</h1>
        <p className="description">
          Creates the authoritative employee record and publishes an atomic{' '}
          <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs">employee.hired</code>{' '}
          event (
          <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs">Seq v1</code>).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form className="surface-card p-6 sm:p-8 space-y-6 lg:col-span-8" onSubmit={submit}>
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900 border-b border-[#e5eeeb] pb-2">
              1. Core Identity &amp; Role Assignment
            </h2>
            <div className="hire-grid">
              <HireField
                label="Employee code"
                name="employee_code"
                placeholder="EMP-1001"
                maxLength={40}
                required
              />
              <HireField
                label="Full name"
                name="full_name"
                placeholder="Amaya Bandara"
                autoComplete="name"
                maxLength={160}
                required
              />
              <HireField
                label="Work email"
                name="work_email"
                type="email"
                placeholder="amaya@surge-demo.test"
                maxLength={254}
                required
              />
              <HireField
                label="Start date"
                name="start_date"
                type="date"
                defaultValue={new Date().toISOString().slice(0, 10)}
                required
              />
              <HireSelect
                label="Job role"
                name="job_role"
                placeholder="Select a mapped job role…"
                hint="Restricted to active Sprint 1 access-mapping rules so Day-1 provisioning succeeds."
                options={SEEDED_JOB_ROLES}
                required
              />
              <HireSelect
                label="Department or team"
                name="department_team"
                placeholder="Select a department or team…"
                options={SEEDED_TEAMS}
                required
              />
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900 border-b border-[#e5eeeb] pb-2">
              2. Connected Platform Identifiers &amp; Manager
            </h2>
            <HireField
              label="GitHub username (optional)"
              name="github_username"
              placeholder="e.g. octocat"
              hint="Used by the Real GitHub Organization connector (US-12) to dispatch mapped team invitations."
              maxLength={39}
              pattern="[A-Za-z0-9]+(?:\x2d[A-Za-z0-9]+)*"
            />
            <ManagerPicker />
          </div>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#e5eeeb] pt-4">
            <SpaLink href={directoryPath} className="secondary-action">
              Cancel
            </SpaLink>
            <button type="submit" className="primary-action" disabled={pending}>
              {pending ? 'Registering…' : 'Register hire'}
            </button>
          </div>
        </form>

        <aside className="surface-card p-5 space-y-4 lg:col-span-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#095e53]">
            Atomic Outbox Guarantee · US-06
          </div>
          <h2 className="text-base font-semibold text-slate-900">What happens when you submit</h2>
          <ol className="space-y-3 text-xs text-slate-600 leading-relaxed">
            <li className="flex gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e3f2ed] font-semibold text-[#095e53]">1</span>
              <span>Inserts one authoritative row in <code className="font-mono text-slate-800">public.employees</code> at <code className="font-mono text-slate-800">Seq v1</code>.</span>
            </li>
            <li className="flex gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e3f2ed] font-semibold text-[#095e53]">2</span>
              <span>Commits a <code className="font-mono text-slate-800">v1.0</code> <code className="font-mono text-slate-800">employee.hired</code> event and connector delivery rows in the <strong>same DB transaction</strong>.</span>
            </li>
            <li className="flex gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e3f2ed] font-semibold text-[#095e53]">3</span>
              <span>Background Outbox Worker provisions mapped <strong>Real GitHub Org</strong> teams and <strong>Mock Workspace</strong> grants idempotently.</span>
            </li>
          </ol>
        </aside>
      </div>
    </div>
  )
}

function EmployeeDetail({ id }) {
  const [employee, setEmployee] = useState(null)
  const [error, setError] = useState('')
  const [exitOpen, setExitOpen] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setEmployee(null)
    setError('')
    employeeRequest(`/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setEmployee(result)
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.message)
      })
    return () => controller.abort()
  }, [id])

  return (
    <div className="space-y-6">
      <div>
        <SpaLink href={directoryPath} className="text-xs font-semibold">
          ← Back to employee directory
        </SpaLink>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!error && !employee && (
        <div className="surface-card p-8 text-center">
          <p className="description" role="status">
            Loading employee record…
          </p>
        </div>
      )}

      {employee && (
        <>
          {/* Profile Hero Header */}
          <section className="surface-card p-6 flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4 min-w-0">
              <Avatar name={employee.full_name} size="lg" />
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1>{employee.full_name}</h1>
                  {employee.is_manager && <ManagerBadge />}
                  <StatusBadge value={employee.employment_status} />
                  <SeqBadge version={employee.sequence_version} />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span className="font-mono font-semibold text-slate-800">{employee.employee_code}</span>
                  <span>·</span>
                  <span>{employee.job_role}</span>
                  <span>·</span>
                  <span>{employee.department_team}</span>
                  <span>·</span>
                  <CopyChip value={employee.id} />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {employee.employment_status !== 'EXITED' ? (
                <button
                  type="button"
                  className="danger-action"
                  onClick={() => setExitOpen(true)}
                >
                  Record exit
                </button>
              ) : (
                <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
                  Offboarded · Duplicate exits blocked
                </span>
              )}
            </div>
          </section>

          {notice && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}

          {/* Balanced Two-Column Detail & Live Provisioning Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section
              className="surface-card p-6 space-y-6 lg:col-span-7"
              aria-labelledby="employment-details"
            >
              <div>
                <h2 id="employment-details" className="text-lg font-semibold text-slate-900">
                  Employment details
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Authoritative HR-owned fields &amp; platform correlation identifiers (US-08)
                </p>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
                <div>
                  <dt className="text-xs font-medium text-slate-500">Employee code</dt>
                  <dd className="mt-1 font-mono font-semibold text-slate-900">{employee.employee_code}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Employment status</dt>
                  <dd className="mt-1">
                    <StatusBadge value={employee.employment_status} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Work email</dt>
                  <dd className="mt-1 font-medium text-slate-900 break-all">{employee.work_email}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Job role</dt>
                  <dd className="mt-1 font-medium text-slate-900">{employee.job_role}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Department or team</dt>
                  <dd className="mt-1 font-medium text-slate-900">{employee.department_team}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Manager</dt>
                  <dd className="mt-1 font-medium text-slate-900">
                    {employee.manager_id ? (
                      <SpaLink href={detailPath(employee.manager_id)}>
                        {employee.manager_name || employee.manager_id}
                      </SpaLink>
                    ) : (
                      <span className="text-slate-400">None assigned</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Start date</dt>
                  <dd className="mt-1 font-medium text-slate-900">{employee.start_date}</dd>
                </div>
                {employee.leave_start_date && (
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Leave start date</dt>
                    <dd className="mt-1 font-semibold text-[#92400e]">{employee.leave_start_date}</dd>
                  </div>
                )}
                {employee.exit_date && (
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Exit date</dt>
                    <dd className="mt-1 font-semibold text-[#991b1b]">{employee.exit_date}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs font-medium text-slate-500">GitHub username</dt>
                  <dd className="mt-1 font-mono text-slate-900">
                    {employee.github_username ? `@${employee.github_username}` : <span className="text-slate-400">Not linked</span>}
                  </dd>
                </div>
                {employee.jira_account_id && (
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Jira account ID</dt>
                    <dd className="mt-1 font-mono text-slate-900 break-all">{employee.jira_account_id}</dd>
                  </div>
                )}
              </dl>

              <div className="rounded-xl border border-[#dce7e3] bg-[#f8fbfa] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="font-medium text-slate-500">Authoritative Employee ID (UUID)</div>
                  <div className="mt-1 font-mono text-slate-800 break-all">{employee.id}</div>
                </div>
                <div>
                  <div className="font-medium text-slate-500">Lifecycle Sequence Version</div>
                  <div className="mt-1 flex items-center gap-2">
                    <SeqBadge version={employee.sequence_version} />
                    <span className="text-slate-500">Monotonic outbox version</span>
                  </div>
                </div>
              </div>
            </section>

            <div className="lg:col-span-5">
              <SetupProgress key={employee.sequence_version} employeeId={employee.id} />
            </div>
          </div>

          {exitOpen && (
            <ExitDialog
              employee={employee}
              onClose={() => setExitOpen(false)}
              onExit={(updated) => {
                setEmployee(updated)
                setExitOpen(false)
                setNotice('Exit recorded. Access revocation deliveries have been queued.')
              }}
            />
          )}
        </>
      )}
    </div>
  )
}

export default function Employees({ path }) {
  if (path === directoryPath) return <EmployeeDirectory />
  if (path === hirePath) return <RegisterHire />
  const id = path.slice(directoryPath.length + 1)
  if (!/^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id)) {
    return (
      <section className="surface-card max-w-lg mx-auto p-8 text-center space-y-3 my-8">
        <h1>Employee record not found</h1>
        <p className="description">The requested employee identifier is invalid or does not exist.</p>
        <SpaLink href={directoryPath} className="primary-action">
          Back to employee directory
        </SpaLink>
      </section>
    )
  }
  return <EmployeeDetail id={id} />
}
