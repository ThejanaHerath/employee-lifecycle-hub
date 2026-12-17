import { useState } from 'react'
import { Cable, ChevronDown, CopyCheck, Workflow } from 'lucide-react'
import { protectedRequest } from './auth.js'
import { Avatar, CopyChip, SeqBadge, SpaLink } from './ui.jsx'
import { Details, ErrorMessage, PageHeading, SearchField, StatusBadge } from './CrystalUI.jsx'
import { usePolling } from './usePolling.js'

const IN_FLIGHT = new Set(['PENDING', 'PROCESSING', 'RETRY_SCHEDULED', 'PAUSED'])
const DEMO_KEY = 'elh-qa-demo-mode'

function Connectors() {
  const { data, error } = usePolling('/api/connectors')
  return (
    <>
      <PageHeading eyebrow="IT Platform Admin" title="Configured connectors"
        subtitle="Check each destination and the events it receives." />
      {error ? <ErrorMessage message={error} /> : !data ? <p role="status">Loading connectors…</p>
        : !data.length ? <p className="hint">No connectors configured.</p> : (
          <div className="grid gap-5 lg:grid-cols-2">
            {data.map((connector) => (
              <section key={connector.id} className="crystal-card panel space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="avatar grid size-10 shrink-0 place-items-center rounded-xl"><Cable size={20} /></div>
                    <div className="min-w-0">
                      <h2 className="panel-title">{connector.display_name}</h2>
                      <p className="text-sub text-xs">{connector.connector_kind} · <code>{connector.id}</code></p>
                    </div>
                  </div>
                  <StatusBadge value={connector.status} />
                </div>
                <div className="space-y-2 border-t pt-4">
                  <h3 className="eyebrow text-sub">Subscribed events</h3>
                  <div className="flex flex-wrap gap-2">
                    {connector.subscribed_events.length ? connector.subscribed_events.map((type) => (
                      <code className="seq-pill" key={type}>{type}</code>
                    )) : <p className="hint">No event subscriptions</p>}
                  </div>
                </div>
              </section>
            ))}
          </div>
        )}
    </>
  )
}

function AccessGrants({ grants }) {
  if (!grants.length) return <p className="hint">No grant observed</p>
  return (
    <ul className="space-y-2">
      {grants.map((grant) => (
        <li className="flex flex-wrap items-center gap-2" key={grant.grant_name}>
          <code className="text-xs">{grant.grant_name}</code>
          <StatusBadge value={grant.observed_state || grant.grant_status} />
        </li>
      ))}
    </ul>
  )
}

function WorkspaceAccounts() {
  const { data, error } = usePolling('/api/connectors/mock-workspace/accounts')
  const [filter, setFilter] = useState('')
  const active = data?.filter((account) => account.account_status === 'ACTIVE').length
  const visible = data?.filter((account) =>
    [account.employee_code, account.full_name, account.work_email, ...account.grants.map((grant) => grant.grant_name)]
      .join(' ').toLowerCase().includes(filter.trim().toLowerCase())
  )
  return (
    <>
      <PageHeading eyebrow="IT Platform Admin" title="Mock Workspace"
        subtitle="Check provisioned accounts and grants revoked on exit." />
      <section className="crystal-card panel space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="panel-title">Workspace accounts</h2>
          {data && (
            <div className="flex flex-wrap gap-2">
              <StatusBadge value="ACTIVE" label={`${active} active`} />
              <StatusBadge value="DEACTIVATED" label={`${data.length - active} deactivated`} />
            </div>
          )}
        </div>
        <SearchField placeholder="Search accounts or grants" value={filter} onChange={setFilter} />
        {error ? <ErrorMessage message={error} /> : !visible ? <p role="status">Loading accounts…</p>
          : !visible.length ? <p className="hint">No accounts found.</p> : (
            <div className="rows">
              {visible.map((account) => (
                <div key={account.employee_id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-4 xl:grid-cols-[auto_minmax(0,1fr)_10rem_minmax(0,1fr)]">
                  <div className="row-span-2"><Avatar name={account.full_name} /></div>
                  <p className="text-sm font-bold">{account.full_name}</p>
                  <div className="xl:row-span-2"><StatusBadge value={account.account_status} /></div>
                  <p className="text-sub col-span-2 col-start-2 row-start-2 text-xs xl:col-span-1 xl:col-start-2">
                    {account.employee_code} · {account.work_email}
                  </p>
                  <div className="col-span-3 mt-2 xl:col-span-1 xl:row-span-2 xl:mt-0"><AccessGrants grants={account.grants} /></div>
                </div>
              ))}
            </div>
          )}
      </section>
    </>
  )
}

function DeliveryPanel({ delivery, demoMode, simulate, pending, feedback }) {
  const { event, event_id, sanitized_error } = delivery
  const timestamp = delivery.completed_at || delivery.last_attempted_at || delivery.created_at
  const json = JSON.stringify(event, null, 2)
  return (
    <div className="space-y-4 border-t p-4">
      <div className="grid gap-3 lg:grid-cols-2">
        <section className="crystal-subtle space-y-2 rounded-xl p-4">
          <h3 className="eyebrow text-sub">Request Dispatch</h3>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge value={delivery.delivery_status} />
            {delivery.http_status && <code className="seq-pill">HTTP {delivery.http_status}</code>}
          </div>
          <p className="text-sub text-xs">
            {delivery.attempt_count} {delivery.attempt_count === 1 ? 'attempt' : 'attempts'} · <time dateTime={timestamp}>{new Date(timestamp).toLocaleString()}</time>
          </p>
        </section>
        <section className="crystal-subtle space-y-2 rounded-xl p-4">
          <h3 className="eyebrow text-sub">Observed Platform Access</h3>
          <AccessGrants grants={delivery.observed_access} />
        </section>
      </div>
      {sanitized_error && <ErrorMessage message={sanitized_error} />}
      <Details fields={[
        ['Event ID', <CopyChip value={event_id} />],
        ['Employee ID', <CopyChip value={event.employee_id} />],
        ['Work email', event.payload.work_email],
        ['GitHub username', event.payload.github_username],
      ]} />
      <p className="text-sub text-xs">Idempotency key <code className="text-main ml-1">{event.idempotency_key}</code></p>
      <details className="crystal-subtle rounded-xl p-3">
        <summary className="cursor-pointer text-sm font-semibold">Event JSON · v{event.schema_version}</summary>
        <div className="mt-3 text-right"><CopyChip value={json} label="Copy JSON" /></div>
        <pre className="font-mono-code wrap-anywhere mt-2 whitespace-pre-wrap text-xs leading-relaxed">{json}</pre>
      </details>
      {demoMode && (
        <div className="space-y-3 border-t pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="hint">Test duplicate suppression for this event across its connectors.</p>
            <button type="button" className="action crystal-btn-secondary" onClick={() => simulate(event_id)} disabled={!!pending}>
              <CopyCheck size={16} />{pending === event_id ? 'Simulating…' : 'Simulate duplicate delivery'}
            </button>
          </div>
          {feedback?.eventId === event_id && (feedback.error ? <ErrorMessage message={feedback.error} />
            : <p className="notice" role="status">{feedback.message}</p>)}
        </div>
      )}
    </div>
  )
}

function DeliverySummary({ delivery, open, onClick }) {
  const { event, observed_access } = delivery
  return (
    <button className="crystal-row-hover flex w-full items-center justify-between gap-3 rounded-2xl p-4 text-left"
      type="button" aria-expanded={open} onClick={onClick}>
      <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3">
        <span className="min-w-0 space-y-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="wrap-anywhere text-sm font-bold">{event.payload.employee_code || event.payload.work_email}</span>
            <code className="text-xs">{event.event_type}</code>
            <SeqBadge version={event.sequence_version} />
          </span>
          <span className="text-sub wrap-anywhere block text-xs">{delivery.connector_name} · {delivery.operation_action} · {new Date(event.occurred_at).toLocaleString()}</span>
        </span>
        <span className="flex flex-wrap items-center gap-2">
          <StatusBadge value={delivery.delivery_status} />
          {!open && observed_access.map((grant) => (
            <StatusBadge key={grant.grant_name} value={grant.observed_state || grant.grant_status} />
          ))}
        </span>
      </span>
      <ChevronDown size={18} className={open ? 'rotate-180' : ''} />
    </button>
  )
}

function DeliveryInspector({ profile }) {
  const [cursors, setCursors] = useState([null])
  const [status, setStatus] = useState('ALL')
  const [connector, setConnector] = useState('ALL')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [demoMode, setDemoMode] = useState(() => sessionStorage.getItem(DEMO_KEY) === 'true')
  const [pending, setPending] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const before = cursors.at(-1)
  const { data, error } = usePolling(before ? `/api/deliveries?before=${encodeURIComponent(before)}` : '/api/deliveries')
  const connectors = usePolling('/api/connectors')

  async function simulate(eventId) {
    if (!demoMode || pending) return
    setPending(eventId)
    setFeedback(null)
    try {
      const result = await protectedRequest(`/api/events/${eventId}/simulate-duplicate`, { method: 'POST' })
      const message = result.duplicates_ignored
        ? `DUPLICATE_IGNORED · ${result.duplicates_ignored} duplicate deliveries suppressed.`
        : 'This event has no queued deliveries.'
      setFeedback({ eventId, message })
    } catch (failure) {
      setFeedback({ eventId, error: failure.message })
    } finally {
      setPending(null)
    }
  }

  const rows = data?.items || []
  const connectorOptions = new Map(rows.map((row) => [row.connector_id, row.connector_name]))
  for (const item of connectors.data || []) connectorOptions.set(item.id, item.display_name)
  const filtered = rows.filter((row) => {
    if (status === 'IN_FLIGHT' && !IN_FLIGHT.has(row.delivery_status)) return false
    if (status !== 'ALL' && status !== 'IN_FLIGHT' && status !== row.delivery_status) return false
    if (connector !== 'ALL' && connector !== row.connector_id) return false
    const { employee_code, work_email, github_username } = row.event.payload
    return [row.event_id, row.event.event_type, row.connector_name, row.operation_action, employee_code, work_email, github_username]
      .join(' ').toLowerCase().includes(query.trim().toLowerCase())
  })
  const expanded = filtered.find((row) => row.id === selected) || filtered[0]
  const metrics = [
    ['Outbox deliveries', rows.length, 'ALL'],
    ['Succeeded', rows.filter((row) => row.delivery_status === 'SUCCEEDED').length, 'SUCCEEDED'],
    ['In flight', rows.filter((row) => IN_FLIGHT.has(row.delivery_status)).length, 'IN_FLIGHT'],
    ['Failed', rows.filter((row) => row.delivery_status === 'FAILED').length, 'FAILED'],
  ]

  return (
    <>
      <PageHeading eyebrow="IT Platform Admin" title={`Welcome back, ${profile.full_name}`}
        subtitle="Delivery totals for this page · Updates every 3 seconds">
        {connectors.data && (
          <SpaLink href="/it/connectors" className="action crystal-btn-secondary">
            <Workflow size={17} />{connectors.data.filter((item) => item.status === 'ENABLED').length}/{connectors.data.length} connectors enabled
          </SpaLink>
        )}
      </PageHeading>
      <ErrorMessage message={connectors.error} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {metrics.map(([label, count, filter]) => (
          <button key={filter} type="button" aria-pressed={status === filter} onClick={() => setStatus(filter)}
            className={`crystal-card crystal-row-hover rounded-2xl p-4 text-left sm:p-5 ${status === filter ? '!border-[var(--border-hero)]' : ''}`}>
            <span className="eyebrow text-sub">{label}</span>
            <span className={`mt-1 block text-3xl font-extrabold tabular-nums ${filter === 'FAILED' && count ? 'accent' : ''}`}>{data ? count : '—'}</span>
          </button>
        ))}
      </div>
      <section className="crystal-card panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="panel-title">Delivery Inspector</h2>
            <p className="text-sub mt-1 text-xs">Compare request dispatch with current platform access.</p>
          </div>
          <label className="crystal-subtle flex cursor-pointer items-center gap-2 rounded-full px-3 py-2 text-xs font-bold">
            <input type="checkbox" checked={demoMode} onChange={(event) => {
              setDemoMode(event.target.checked)
              sessionStorage.setItem(DEMO_KEY, String(event.target.checked))
            }} />QA / Demo Mode
          </label>
        </div>
        <div className="flex flex-col gap-2 xl:flex-row">
          <SearchField value={query} onChange={setQuery} placeholder="Search by event, code or email" />
          <select className="crystal-input field xl:!w-44" aria-label="Dispatch status" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="ALL">All statuses</option>
            <option value="IN_FLIGHT">In flight</option>
            <option value="SUCCEEDED">Succeeded</option>
            <option value="FAILED">Failed</option>
            <option value="SUPERSEDED">Superseded</option>
          </select>
          <select className="crystal-input field xl:!w-56" aria-label="Connector" value={connector} onChange={(event) => setConnector(event.target.value)}>
            <option value="ALL">All connectors</option>
            {Array.from(connectorOptions, ([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </div>
        {error ? <ErrorMessage message={error} /> : !data ? <p role="status">Loading deliveries…</p>
          : !filtered.length ? <p className="hint">No matching deliveries on this page.</p>
          : filtered.map((row) => {
            const open = selected !== false && expanded.id === row.id
            return (
              <article key={row.id} className="crystal-subtle rounded-2xl">
                <DeliverySummary delivery={row} open={open} onClick={() => setSelected(open ? false : row.id)} />
                {open && <DeliveryPanel delivery={row} demoMode={demoMode} simulate={simulate} pending={pending} feedback={feedback} />}
              </article>
            )
          })}
        {(before || data?.next_cursor) && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
            <button type="button" className="action crystal-btn-secondary" disabled={!before}
              onClick={() => { setCursors(cursors.slice(0, -1)); setSelected(null); window.scrollTo(0, 0) }}>Newer</button>
            <span className="text-sub text-xs">Page {cursors.length}</span>
            <button type="button" className="action crystal-btn-secondary" disabled={!data?.next_cursor}
              onClick={() => { setCursors([...cursors, data.next_cursor]); setSelected(null); window.scrollTo(0, 0) }}>Older</button>
          </div>
        )}
      </section>
    </>
  )
}

export default function ItWorkspace({ path, profile }) {
  if (path === '/it/connectors') return <Connectors />
  if (path === '/it/mock-workspace') return <WorkspaceAccounts />
  if (path === '/it/deliveries') return <DeliveryInspector profile={profile} />
  return <SpaLink href="/it/deliveries" className="action crystal-btn-secondary">Back to Delivery Inspector</SpaLink>
}
