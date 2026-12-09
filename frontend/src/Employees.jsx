import { useEffect, useRef, useState } from 'react'
import { employeeRequest } from './auth.js'
import { usePolling } from './usePolling.js'
import './employees.css'

const directoryPath = '/employees'
const hirePath = '/employees/new'
const statusLabels = { ACTIVE: 'Active', ON_LEAVE: 'On leave', EXITED: 'Exited' }
const detailPath = (id) => `${directoryPath}/${id}`

function listPath(query, after) {
  const search = new URLSearchParams()
  if (query) search.set('q', query)
  if (after) search.set('after', after)
  return `?${search}`
}

function Status({ value }) {
  return <span className="employment-status" data-status={value}>{statusLabels[value]}</span>
}

function EmployeeDirectory() {
  const [draft, setDraft] = useState('')
  const [search, setSearch] = useState({ query: '', cursors: [null] })
  const [page, setPage] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setPage(null)
    setError('')
    employeeRequest(listPath(search.query, search.cursors.at(-1)), { signal: controller.signal })
      .then((result) => { if (!controller.signal.aborted) setPage(result) })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.message)
      })
    return () => controller.abort()
  }, [search])

  return (
    <>
      <a href="/workspace">Back to workspace</a>
      <div className="hr-heading">
        <h1>Employee directory</h1>
        <a className="hr-action primary-action" href={hirePath}>Register new hire</a>
      </div>
      <form className="directory-search" onSubmit={(event) => {
        event.preventDefault()
        setSearch({ query: draft.trim(), cursors: [null] })
      }}>
        <label className="form-field">
          Search by name or work email
          <input type="search" maxLength={200} value={draft} onChange={(event) => setDraft(event.target.value)} />
        </label>
        <button className="secondary-action" type="submit">Search</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {!error && !page && <p className="description" role="status">Loading employees…</p>}
      {page?.items.length === 0 && <p className="description" role="status">No employee records found.</p>}
      {page?.items.length > 0 && (
        <div className="directory-table">
          <table aria-label="Employee directory">
            <thead>
              <tr><th scope="col">Employee</th><th scope="col">Work email</th><th scope="col">Role and department</th><th scope="col">Status</th></tr>
            </thead>
            <tbody>
              {page.items.map((employee) => (
                <tr key={employee.id}>
                  <td><a href={detailPath(employee.id)}>{employee.full_name}</a><small>{employee.employee_code}</small></td>
                  <td>{employee.work_email}</td>
                  <td>{employee.job_role}<small>{employee.department_team}</small></td>
                  <td><Status value={employee.employment_status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {page && (search.cursors.length > 1 || page.next_cursor) && (
        <nav className="hr-controls" aria-label="Employee directory pages">
          <button type="button" className="secondary-action" disabled={search.cursors.length < 2}
            onClick={() => setSearch({ ...search, cursors: search.cursors.slice(0, -1) })}>Previous page</button>
          <button type="button" className="secondary-action" disabled={!page.next_cursor}
            onClick={() => setSearch({ ...search, cursors: [...search.cursors, page.next_cursor] })}>Next page</button>
        </nav>
      )}
    </>
  )
}

function HireField({ label, name, ...options }) {
  return <label className="form-field">{label}<input name={name} {...options} /></label>
}

function ManagerPicker() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      employeeRequest(listPath(query.trim()), { signal: controller.signal })
        .then(({ items }) => {
          if (controller.signal.aborted) return
          setResults(items)
          setError('')
        })
        .catch(() => {
          if (!controller.signal.aborted) setError('Manager search is unavailable. Try again.')
        })
    }, 250)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [query])

  const options = selected && !results.some(({ id }) => id === selected.id)
    ? [selected, ...results] : results
  return (
    <fieldset className="manager-fields">
      <legend>Manager (optional)</legend>
      <label className="form-field">
        Find by name or work email
        <input type="search" maxLength={200} value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <label className="form-field">
        Select a manager
        <select name="manager_id" value={selected?.id || ''}
          onChange={(event) => setSelected(options.find(({ id }) => id === event.target.value) || null)}>
          <option value="">No manager</option>
          {options.map(({ id, full_name, employee_code }) => <option value={id} key={id}>{full_name} ({employee_code})</option>)}
        </select>
      </label>
      {error && <p className="error" role="alert">{error}</p>}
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
      window.location.replace(detailPath(employee.id))
    } catch (failure) {
      setError(failure.message)
      setPending(false)
    }
  }

  return (
    <>
      <a href={directoryPath}>Back to employee directory</a>
      <h1 className="hr-heading">Register new hire</h1>
      <form className="account-card hire-form" onSubmit={submit}>
        <div className="hire-fields">
          <HireField label="Employee code" name="employee_code" placeholder="EMP-1001" maxLength={40} required />
          <HireField label="Full name" name="full_name" autoComplete="name" maxLength={160} required />
          <HireField label="Work email" name="work_email" type="email" maxLength={254} required />
          <HireField label="GitHub username (optional)" name="github_username" maxLength={39} pattern="[A-Za-z0-9]+(?:\x2d[A-Za-z0-9]+)*" />
          <HireField label="Job role" name="job_role" maxLength={160} required />
          <HireField label="Department or team" name="department_team" maxLength={160} required />
          <HireField label="Start date" name="start_date" type="date" required />
        </div>
        <ManagerPicker />
        {error && <p className="error" role="alert">{error}</p>}
        <div className="hr-controls">
          <a href={directoryPath}>Cancel</a>
          <button type="submit" className="hr-action primary-action" disabled={pending}>{pending ? 'Registering…' : 'Register hire'}</button>
        </div>
      </form>
    </>
  )
}

function ExitDialog({ employee, onClose, onExit }) {
  const dialog = useRef(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { dialog.current.showModal() }, [])

  async function confirm(event) {
    event.preventDefault()
    setError('')
    setPending(true)
    const exitDate = new FormData(event.currentTarget).get('exit_date')
    try {
      const updated = await employeeRequest(`/${employee.id}/exit`, {
        method: 'POST', body: { exit_date: exitDate },
      })
      onExit(updated)
    } catch (failure) {
      setError(failure.message)
      setPending(false)
    }
  }

  return (
    <dialog ref={dialog} className="exit-dialog" aria-labelledby="exit-title" onCancel={(event) => {
      event.preventDefault()
      if (!pending) onClose()
    }}>
      <form onSubmit={confirm}>
        <h2 id="exit-title">Record employee exit</h2>
        <p className="description">{employee.full_name} will be marked as exited and access revocation will be queued.</p>
        <HireField label="Effective exit date" name="exit_date" type="date" min={employee.start_date} required />
        {error && <p className="error" role="alert">{error}</p>}
        <div className="hr-controls">
          <button type="button" className="secondary-action" onClick={onClose} disabled={pending}>Cancel</button>
          <button type="submit" className="hr-action primary-action" disabled={pending}>{pending ? 'Recording…' : 'Confirm exit'}</button>
        </div>
      </form>
    </dialog>
  )
}

function SetupProgress({ employeeId }) {
  const { data, error } = usePolling(`/api/employees/${employeeId}/setup-progress`)
  return (
    <section className="account-card" aria-labelledby="setup-progress">
      <h2 id="setup-progress">{data?.phase === 'OFFBOARDING' ? 'Offboarding progress' : 'Onboarding progress'}</h2>
      {error && <p className="error" role="alert">Setup progress is unavailable.</p>}
      {!data && !error && <p className="description" role="status">Loading setup progress…</p>}
      {data?.platforms.length === 0 && <p className="description">No connector deliveries for this transition.</p>}
      {data?.platforms.length > 0 && (
        <dl>
          {data.platforms.map((platform) => (
            <div key={platform.connector_id}>
              <dt>{platform.connector_name}</dt>
              <dd><span className="state-label" data-state={platform.status}>{platform.status}</span></dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}

function EmployeeDetail({ id }) {
  const [employee, setEmployee] = useState(null)
  const [error, setError] = useState('')
  const [exitOpen, setExitOpen] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    employeeRequest(`/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then((result) => { if (!controller.signal.aborted) setEmployee(result) })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.message)
      })
    return () => controller.abort()
  }, [id])

  const fields = employee && [
    ['Employee code', employee.employee_code],
    ['Employee ID', employee.id],
    ['Employment status', <Status value={employee.employment_status} />],
    ['Work email', employee.work_email],
    ['Job role', employee.job_role],
    ['Department or team', employee.department_team],
    ['Manager', employee.manager_id && <a href={detailPath(employee.manager_id)}>{employee.manager_name || employee.manager_id}</a>],
    ['GitHub username', employee.github_username],
    ['Jira account ID', employee.jira_account_id],
    ['Start date', employee.start_date],
    ['Leave start date', employee.leave_start_date],
    ['Exit date', employee.exit_date],
    ['Sequence version', employee.sequence_version],
  ]

  return (
    <>
      <a href={directoryPath}>Back to employee directory</a>
      {error && <p className="error" role="alert">{error}</p>}
      {!error && !employee && <p className="description" role="status">Loading employee record…</p>}
      {employee && (
        <>
          <div className="hr-heading">
            <h1>{employee.full_name}</h1>
            {employee.employment_status !== 'EXITED' && <button type="button" className="secondary-action" onClick={() => setExitOpen(true)}>Record exit</button>}
          </div>
          {notice && <p className="notice" role="status">{notice}</p>}
          <section className="account-card" aria-labelledby="employment-details">
            <h2 id="employment-details">Employment details</h2>
            <dl>{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? '—'}</dd></div>)}</dl>
          </section>
          <SetupProgress key={employee.sequence_version} employeeId={employee.id} />
          {exitOpen && <ExitDialog employee={employee} onClose={() => setExitOpen(false)} onExit={(updated) => {
            setEmployee(updated)
            setExitOpen(false)
            setNotice('Exit recorded.')
          }} />}
        </>
      )}
    </>
  )
}

export default function Employees({ path }) {
  if (path === directoryPath) return <EmployeeDirectory />
  if (path === hirePath) return <RegisterHire />
  const id = path.slice(directoryPath.length + 1)
  if (!/^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id)) {
    return <><h1>Employee record not found</h1><a href={directoryPath}>Back to employee directory</a></>
  }
  return <EmployeeDetail id={id} />
}
