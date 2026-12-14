import { useState } from 'react'
import { protectedRequest } from './auth.js'
import { usePolling } from './usePolling.js'
import {
  Avatar,
  CopyChip,
  LivePulse,
  SeqBadge,
  SpaLink,
  StatusBadge,
} from './ui.jsx'
import './it-console.css'

const tabs = [
  ['/it/deliveries', 'Delivery inspector'],
  ['/it/connectors', 'Configured connectors'],
  ['/it/mock-workspace', 'Mock Workspace Sandbox'],
]

const IN_FLIGHT_STATES = new Set(['PENDING', 'PROCESSING', 'RETRY_SCHEDULED', 'PAUSED'])

function LoadingResult({ data, error, empty }) {
  if (error) {
    return (
      <p className="error" role="alert">
        {error}
      </p>
    )
  }
  if (!data) {
    return (
      <div className="surface-card p-8 text-center">
        <p className="description" role="status">
          Loading…
        </p>
      </div>
    )
  }
  return empty ? (
    <div className="surface-card p-10 text-center">
      <p className="text-sm font-medium text-slate-600">{empty}</p>
    </div>
  ) : null
}

function ConnectorKindPill({ kind }) {
  const isReal = String(kind || '').toUpperCase().includes('REAL')
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
        isReal
          ? 'border-[#b8dfd2] bg-[#e7f5f0] text-[#095e53]'
          : 'border-slate-200 bg-slate-100 text-slate-600'
      }`}
    >
      {isReal ? 'Real Cloud API' : 'Sandbox Mock'}
    </span>
  )
}

function ConnectorRibbon({ connectors }) {
  if (!connectors?.length) return null
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Connector health summary">
      {connectors.map((c) => (
        <div key={c.id} className="surface-card px-4 py-3 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-900 truncate">{c.display_name}</div>
            <div className="mt-1 flex items-center gap-1.5 flex-wrap">
              <code className="font-mono text-[11px] text-slate-500">{c.id}</code>
              <ConnectorKindPill kind={c.connector_kind} />
            </div>
          </div>
          <StatusBadge value={c.status} />
        </div>
      ))}
    </div>
  )
}

function Connectors({ connectorsData, connectorsError }) {
  return (
    <div className="space-y-4">
      <LoadingResult data={connectorsData} error={connectorsError} />
      {connectorsData?.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {connectorsData.map((connector) => (
            <section key={connector.id} className="surface-card p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-slate-900">{connector.display_name}</h2>
                    <ConnectorKindPill kind={connector.connector_kind} />
                  </div>
                  <p className="font-mono text-xs text-slate-500">
                    Connector ID: {connector.id} · {connector.connector_kind}
                  </p>
                </div>
                <StatusBadge value={connector.status} />
              </div>

              <div className="border-t border-[#e5eeeb] pt-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Subscribed lifecycle events
                </h3>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {connector.subscribed_events.map((event) => (
                    <li
                      key={event}
                      className="rounded-lg border border-[#d3e2dc] bg-[#f6faf8] px-2.5 py-1 font-mono text-xs font-medium text-slate-800"
                    >
                      {event}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

function WorkspaceSandbox() {
  const { data, error } = usePolling('/api/connectors/mock-workspace/accounts')
  const [filterText, setFilterText] = useState('')

  const accounts = data || []
  const activeCount = accounts.filter((a) => a.account_status === 'ACTIVE').length
  const deactivatedCount = accounts.length - activeCount

  const visible = filterText.trim()
    ? accounts.filter((a) => {
        const needle = filterText.trim().toLowerCase()
        return (
          a.full_name?.toLowerCase().includes(needle) ||
          a.work_email?.toLowerCase().includes(needle) ||
          a.employee_code?.toLowerCase().includes(needle)
        )
      })
    : accounts

  return (
    <div className="space-y-4">
      <LoadingResult
        data={data}
        error={error}
        empty={data?.length === 0 ? 'No mock workspace accounts provisioned yet.' : ''}
      />

      {accounts.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 surface-card p-4">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div>
                <span className="text-slate-500">Total Sandbox Accounts:</span>{' '}
                <strong className="text-slate-900">{accounts.length}</strong>
              </div>
              <div>
                <span className="text-slate-500">Active:</span>{' '}
                <strong className="text-[#065f46]">{activeCount}</strong>
              </div>
              <div>
                <span className="text-slate-500">Deactivated / Revoked:</span>{' '}
                <strong className="text-slate-700">{deactivatedCount}</strong>
              </div>
            </div>
            <input
              type="search"
              placeholder="Filter sandbox accounts…"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              className="rounded-xl border border-[#c3d5cf] bg-[#fcfefd] px-3 py-1.5 text-xs w-full sm:w-64"
            />
          </div>

          <div className="it-table-wrap">
            <table className="it-table !text-sm" aria-label="Mock Workspace accounts">
              <thead>
                <tr>
                  <th scope="col">Account</th>
                  <th scope="col">Account status</th>
                  <th scope="col">Managed grants</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((account) => (
                  <tr key={account.employee_id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar name={account.full_name} size="sm" />
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-slate-900">{account.full_name}</span>
                            {account.employee_code && (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                                {account.employee_code}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">{account.work_email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <StatusBadge value={account.account_status} />
                    </td>
                    <td>
                      <ul className="flex flex-wrap gap-1.5">
                        {account.grants.map((grant) => (
                          <li
                            key={grant.grant_name}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce7e3] bg-[#f8fbfa] px-2.5 py-1"
                          >
                            <code className="font-mono text-xs text-slate-800">{grant.grant_name}</code>
                            <StatusBadge value={grant.grant_status} />
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

function DeliveryInspectorPane({ delivery, onSimulateDuplicate, dupState }) {
  const [jsonCopied, setJsonCopied] = useState(false)

  if (!delivery) {
    return (
      <aside className="surface-card p-6 text-center text-sm text-slate-500">
        Select a connector delivery row from the table to inspect its dispatch outcome, observed platform grants, sanitized diagnostics, and <code className="font-mono">v1.0</code> JSON envelope.
      </aside>
    )
  }

  const timestamp = delivery.completed_at || delivery.last_attempted_at || delivery.created_at
  const payload = delivery.event?.payload || {}
  const formattedJson = JSON.stringify(delivery.event, null, 2)
  const isDupPending = dupState.pendingEventId === delivery.event_id
  const feedback = dupState.feedbackByEvent[delivery.event_id]

  async function copyJson() {
    try {
      await navigator.clipboard.writeText(formattedJson)
      setJsonCopied(true)
      window.setTimeout(() => setJsonCopied(false), 1400)
    } catch {
      // Ignore clipboard restrictions
    }
  }

  return (
    <aside
      className="surface-card p-5 space-y-4 xl:sticky xl:top-20"
      aria-label="Selected delivery inspector"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#e4eeea] pb-3.5">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-sm font-semibold text-slate-900">
              {delivery.event.event_type}
            </span>
            <SeqBadge version={delivery.event.sequence_version} prefix="Seq #" />
          </div>
          <div className="text-xs text-slate-600 font-medium">
            {delivery.connector_name} ·{' '}
            <code className="font-mono text-slate-700">{delivery.operation_action}</code>
          </div>
          {(payload.employee_code || payload.work_email) && (
            <div className="text-xs text-slate-500">
              Target: <strong className="text-slate-700">{payload.employee_code || 'Employee'}</strong>
              {payload.work_email ? ` (${payload.work_email})` : ''}
              {payload.github_username ? ` · @${payload.github_username}` : ''}
            </div>
          )}
        </div>
        <StatusBadge value={delivery.delivery_status} />
      </div>

      {/* Side-by-Side Dispatch vs Observed Comparison (US-16 Core Proof) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl border border-[#dce7e3] bg-[#f8fbfa] p-3 space-y-1.5">
          <div className="font-semibold uppercase tracking-wider text-[11px] text-slate-500">
            1. Request Dispatch
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge value={delivery.delivery_status} />
            {delivery.http_status && (
              <span className="rounded bg-white border border-slate-200 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                HTTP {delivery.http_status}
              </span>
            )}
          </div>
          <div className="text-slate-500">
            Attempts: <strong className="text-slate-800">{delivery.attempt_count}</strong> ·{' '}
            <time dateTime={timestamp}>{new Date(timestamp).toLocaleTimeString()}</time>
          </div>
        </div>

        <div className="rounded-xl border border-[#dce7e3] bg-[#f8fbfa] p-3 space-y-1.5">
          <div className="font-semibold uppercase tracking-wider text-[11px] text-slate-500">
            2. Observed Platform Access
          </div>
          {delivery.observed_access.length === 0 ? (
            <div className="text-slate-500 italic py-0.5">No grant observed</div>
          ) : (
            <ul className="space-y-1">
              {delivery.observed_access.map((grant) => (
                <li key={grant.grant_name} className="flex flex-wrap items-center gap-1.5">
                  <code className="font-mono text-xs text-slate-800">{grant.grant_name}</code>
                  <StatusBadge value={grant.observed_state || grant.grant_status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Sanitized Failure Reason (OWASP Safe Log Hygiene) */}
      {delivery.sanitized_error && (
        <div className="error !my-0" role="alert">
          <div className="text-xs font-semibold uppercase tracking-wide mb-0.5">
            Sanitized Connector Diagnostic
          </div>
          <div className="text-xs">{delivery.sanitized_error}</div>
        </div>
      )}

      {/* Correlation & Idempotency Identifiers */}
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-[#dce7e3] bg-white p-3 text-xs">
        <div>
          <dt className="text-slate-500">Event ID (UUID)</dt>
          <dd className="mt-1">
            <CopyChip value={delivery.event_id} />
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Employee ID</dt>
          <dd className="mt-1">
            <CopyChip value={delivery.event.employee_id} />
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-slate-500">Idempotency Key (Schema v{delivery.event.schema_version})</dt>
          <dd className="mt-0.5 font-mono text-[11px] text-slate-700 break-all">
            {delivery.event.idempotency_key}
          </dd>
        </div>
      </dl>

      {/* US-15 Duplicate Suppression Verification Action */}
      <div className="rounded-xl border border-[#d2e4dd] bg-[#f3faf7] p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-slate-900">
              Idempotency Verification (US-15)
            </div>
            <div className="text-[11px] text-slate-600">
              Re-inserts this event routing snapshot to prove duplicate suppression.
            </div>
          </div>
          <button
            type="button"
            className="secondary-action !px-3 !py-1.5 !text-xs"
            onClick={() => onSimulateDuplicate(delivery.event_id)}
            disabled={isDupPending}
          >
            {isDupPending ? 'Simulating…' : 'Simulate duplicate delivery'}
          </button>
        </div>
        {feedback && (
          <p
            role={feedback.error ? 'alert' : 'status'}
            className={`${feedback.error ? 'error' : 'notice'} !my-0 !text-xs`}
          >
            {feedback.message}
          </p>
        )}
      </div>

      {/* Event v1.0 JSON Envelope */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700">
            Event JSON envelope (<code className="font-mono">v{delivery.event.schema_version}</code>)
          </span>
          <button
            type="button"
            onClick={copyJson}
            className="text-xs font-semibold text-[#095e53] hover:underline cursor-pointer"
          >
            {jsonCopied ? 'Copied JSON' : 'Copy JSON'}
          </button>
        </div>
        <pre className="json-envelope">{formattedJson}</pre>
      </div>
    </aside>
  )
}

function DeliveryInspector({ demoMode, onToggleDemoMode }) {
  const [cursors, setCursors] = useState([null])
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [connectorFilter, setConnectorFilter] = useState('ALL')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [dupState, setDupState] = useState({ pendingEventId: null, feedbackByEvent: {} })

  const before = cursors.at(-1)
  const { data, error } = usePolling(
    before ? `/api/deliveries?before=${encodeURIComponent(before)}` : '/api/deliveries'
  )

  async function demonstrateDuplicate(eventId) {
    setDupState((prev) => ({ ...prev, pendingEventId: eventId }))
    try {
      const result = await protectedRequest(`/api/events/${eventId}/simulate-duplicate`, {
        method: 'POST',
      })
      const message = result.duplicates_ignored
        ? `Duplicate ignored for ${result.duplicates_ignored} connector deliveries (DUPLICATE_IGNORED).`
        : 'This event has no queued deliveries.'
      setDupState((prev) => ({
        pendingEventId: null,
        feedbackByEvent: {
          ...prev.feedbackByEvent,
          [eventId]: { message, error: false },
        },
      }))
    } catch (failure) {
      setDupState((prev) => ({
        pendingEventId: null,
        feedbackByEvent: {
          ...prev.feedbackByEvent,
          [eventId]: { message: failure.message, error: true },
        },
      }))
    }
  }

  const allItems = data?.items || []
  const failedCount = allItems.filter((d) => d.delivery_status === 'FAILED').length
  const inFlightCount = allItems.filter((d) => IN_FLIGHT_STATES.has(d.delivery_status)).length
  const succeededCount = allItems.filter((d) => d.delivery_status === 'SUCCEEDED').length
  const supersededCount = allItems.filter((d) => d.delivery_status === 'SUPERSEDED').length

  const connectorOptions = Array.from(
    new Map(allItems.map((d) => [d.connector_id, d.connector_name])).entries()
  )

  const filteredItems = allItems.filter((d) => {
    if (statusFilter === 'IN_FLIGHT' && !IN_FLIGHT_STATES.has(d.delivery_status)) return false
    if (
      statusFilter !== 'ALL' &&
      statusFilter !== 'IN_FLIGHT' &&
      d.delivery_status !== statusFilter
    ) {
      return false
    }
    if (connectorFilter !== 'ALL' && d.connector_id !== connectorFilter) return false
    if (query.trim()) {
      const needle = query.trim().toLowerCase()
      const p = d.event?.payload || {}
      const haystack = [
        d.event_id,
        d.event?.event_type,
        d.connector_name,
        d.operation_action,
        p.employee_code,
        p.work_email,
        p.github_username,
        p.full_name,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(needle)) return false
    }
    return true
  })

  const selectedDelivery =
    filteredItems.find((item) => item.id === selectedId) || filteredItems[0] || null

  return (
    <div className="space-y-4">
      <LoadingResult
        data={data}
        error={error}
        empty={data?.items.length === 0 ? 'No connector deliveries recorded yet.' : ''}
      />

      {allItems.length > 0 && (
        <>
          {/* Filter & Triage Bar */}
          <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter deliveries by dispatch status">
              {[
                ['ALL', `All (${allItems.length})`],
                ['FAILED', `Failed (${failedCount})`],
                ['IN_FLIGHT', `In flight (${inFlightCount})`],
                ['SUCCEEDED', `Succeeded (${succeededCount})`],
                ...(supersededCount > 0 ? [['SUPERSEDED', `Superseded (${supersededCount})`]] : []),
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

            <div className="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial justify-end">
              <select
                aria-label="Filter by connector"
                value={connectorFilter}
                onChange={(e) => setConnectorFilter(e.target.value)}
                className="rounded-xl border border-[#c3d5cf] bg-[#fcfefd] px-3 py-1.5 text-xs font-medium"
              >
                <option value="ALL">All connectors</option>
                {connectorOptions.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>

              <input
                type="search"
                placeholder="Filter event, email, code, UUID…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="rounded-xl border border-[#c3d5cf] bg-[#fcfefd] px-3 py-1.5 text-xs w-full sm:w-56"
              />
            </div>
          </div>

          {demoMode && (
            <div className="rounded-xl border border-[#ebd094] bg-[#fff9eb] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#7c530d]">
              <span>
                <strong>QA / Examiner Demo Mode is ON:</strong> Row-level{' '}
                <code className="font-mono">US-15</code> duplicate delivery triggers are exposed directly in the table below.
              </span>
              {onToggleDemoMode && (
                <button
                  type="button"
                  onClick={() => onToggleDemoMode(false)}
                  className="font-semibold underline cursor-pointer"
                >
                  Hide row triggers
                </button>
              )}
            </div>
          )}

          {/* Two-Column Truth Table + Docked Right Split Inspector */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-7 space-y-3">
              {filteredItems.length === 0 ? (
                <div className="surface-card p-8 text-center space-y-2">
                  <p className="text-sm font-medium text-slate-700">
                    No deliveries match the active filter criteria.
                  </p>
                  <button
                    type="button"
                    className="secondary-action !text-xs"
                    onClick={() => {
                      setStatusFilter('ALL')
                      setConnectorFilter('ALL')
                      setQuery('')
                    }}
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <div className="it-table-wrap">
                  <table className="it-table" aria-label="Connector deliveries">
                    <thead>
                      <tr>
                        <th scope="col">Event &amp; target</th>
                        <th scope="col">Destination</th>
                        <th scope="col">Request dispatch</th>
                        <th scope="col">Observed platform access</th>
                        {demoMode && <th scope="col">QA proof (US-15)</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredItems.map((delivery) => {
                        const isSelected = selectedDelivery?.id === delivery.id
                        const p = delivery.event?.payload || {}
                        const isSimulating = dupState.pendingEventId === delivery.event_id
                        const rowFeedback = dupState.feedbackByEvent[delivery.event_id]

                        return (
                          <tr
                            key={delivery.id}
                            className="it-row"
                            data-selected={isSelected}
                            onClick={() => setSelectedId(delivery.id)}
                          >
                            <td>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono font-semibold text-slate-900">
                                  {delivery.event.event_type}
                                </span>
                                <SeqBadge version={delivery.event.sequence_version} prefix="Seq #" />
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                                {p.employee_code && (
                                  <span className="font-semibold text-slate-700">{p.employee_code}</span>
                                )}
                                {p.work_email && <span className="truncate max-w-[10rem]">{p.work_email}</span>}
                              </div>
                              <div className="mt-1">
                                <CopyChip value={delivery.event_id} />
                              </div>
                            </td>

                            <td>
                              <div className="font-semibold text-slate-900">{delivery.connector_name}</div>
                              <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                                {delivery.operation_action}
                              </div>
                            </td>

                            <td className="whitespace-nowrap">
                              <StatusBadge value={delivery.delivery_status} />
                              <div className="mt-1 font-mono text-[11px] text-slate-500">
                                {delivery.http_status ? `HTTP ${delivery.http_status} · ` : ''}
                                Attempts {delivery.attempt_count}
                              </div>
                              {delivery.sanitized_error && (
                                <div className="mt-1 text-[11px] font-medium text-[#991b1b] max-w-[11rem] truncate">
                                  {delivery.sanitized_error}
                                </div>
                              )}
                            </td>

                            <td>
                              {delivery.observed_access.length === 0 ? (
                                <span className="text-[11px] italic text-slate-400">
                                  No grant observed
                                </span>
                              ) : (
                                <ul className="space-y-1">
                                  {delivery.observed_access.map((grant) => (
                                    <li
                                      key={grant.grant_name}
                                      className="flex flex-wrap items-center gap-1"
                                    >
                                      <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-800">
                                        {grant.grant_name}
                                      </code>
                                      <StatusBadge value={grant.observed_state || grant.grant_status} />
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </td>

                            {demoMode && (
                              <td onClick={(e) => e.stopPropagation()}>
                                <button
                                  type="button"
                                  className="secondary-action !px-2.5 !py-1 !text-[11px]"
                                  disabled={isSimulating}
                                  onClick={() => {
                                    setSelectedId(delivery.id)
                                    demonstrateDuplicate(delivery.event_id)
                                  }}
                                >
                                  {isSimulating ? 'Simulating…' : 'Simulate duplicate'}
                                </button>
                                {rowFeedback && (
                                  <div
                                    className={`mt-1 text-[11px] font-medium ${
                                      rowFeedback.error ? 'text-[#991b1b]' : 'text-[#065f46]'
                                    }`}
                                  >
                                    {rowFeedback.error ? 'Failed' : 'Ignored ✓'}
                                  </div>
                                )}
                              </td>
                            )}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {(cursors.length > 1 || data.next_cursor) && (
                <nav
                  className="flex items-center justify-between rounded-xl border border-[#dce7e3] bg-white px-4 py-2.5"
                  aria-label="Delivery pages"
                >
                  <span className="text-xs text-slate-500">Batch {cursors.length}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="secondary-action !px-3 !py-1.5 !text-xs"
                      disabled={cursors.length < 2}
                      onClick={() => setCursors(cursors.slice(0, -1))}
                    >
                      Newer
                    </button>
                    <button
                      type="button"
                      className="secondary-action !px-3 !py-1.5 !text-xs"
                      disabled={!data.next_cursor}
                      onClick={() => setCursors([...cursors, data.next_cursor])}
                    >
                      Older
                    </button>
                  </div>
                </nav>
              )}
            </div>

            <div className="xl:col-span-5">
              <DeliveryInspectorPane
                delivery={selectedDelivery}
                onSimulateDuplicate={demonstrateDuplicate}
                dupState={dupState}
              />
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default function ITConsole({ path, demoMode = false, onToggleDemoMode }) {
  const { data: connectorsData, error: connectorsError } = usePolling('/api/connectors')
  const normalized = path === '/it' ? '/it/connectors' : path
  const tabIndex = tabs.findIndex(([url]) => url === normalized)
  const selected = tabIndex < 0 ? 0 : tabIndex
  const activeTitle = tabs[selected][1]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#095e53]">
            IT Platform Operations · Outbox &amp; Connectors
          </div>
          <h1 className="mt-0.5">{activeTitle}</h1>
          <p className="description">
            Monitor connector health, compare outbound request dispatch against observed external grants, and verify idempotent execution.
          </p>
        </div>
        <LivePulse />
      </div>

      <ConnectorRibbon connectors={connectorsData} />

      <nav className="it-subtabs" aria-label="IT console">
        {tabs.map(([url, label], index) => (
          <SpaLink
            key={url}
            href={url}
            className="it-subtab"
            aria-current={index === selected ? 'page' : undefined}
          >
            {label}
          </SpaLink>
        ))}
      </nav>

      {selected === 0 && (
        <DeliveryInspector demoMode={demoMode} onToggleDemoMode={onToggleDemoMode} />
      )}
      {selected === 1 && (
        <Connectors connectorsData={connectorsData} connectorsError={connectorsError} />
      )}
      {selected === 2 && <WorkspaceSandbox />}
    </div>
  )
}
