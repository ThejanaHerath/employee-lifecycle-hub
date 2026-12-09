import { useState } from 'react'
import { protectedRequest } from './auth.js'
import { usePolling } from './usePolling.js'
import './it-console.css'

const tabs = [
  ['/it/connectors', 'Configured connectors'],
  ['/it/deliveries', 'Delivery inspector'],
  ['/it/mock-workspace', 'Mock Workspace Sandbox'],
]

function StateLabel({ value }) {
  return <span className="state-label" data-state={value}>{value.replaceAll('_', ' ')}</span>
}

function LoadingResult({ data, error, empty }) {
  if (error) return <p className="error" role="alert">{error}</p>
  if (!data) return <p className="description" role="status">Loading…</p>
  return empty ? <p className="description">{empty}</p> : null
}

function Connectors() {
  const { data, error } = usePolling('/api/connectors')
  return (
    <>
      <LoadingResult data={data} error={error} />
      <div className="connector-grid">
        {data?.map((connector) => (
          <section key={connector.id} className="account-card">
            <h2>{connector.display_name}</h2>
            <p className="description">{connector.id} · {connector.connector_kind}</p>
            <p><StateLabel value={connector.status} /></p>
            <h3>Subscribed events</h3>
            <ul>{connector.subscribed_events.map((event) => <li key={event}><code>{event}</code></li>)}</ul>
          </section>
        ))}
      </div>
    </>
  )
}

function WorkspaceSandbox() {
  const { data, error } = usePolling('/api/connectors/mock-workspace/accounts')
  return (
    <>
      <LoadingResult data={data} error={error} empty={data?.length === 0 ? 'No mock workspace accounts yet.' : ''} />
      {data?.length > 0 && (
        <div className="directory-table">
          <table aria-label="Mock Workspace accounts">
            <thead><tr><th scope="col">Account</th><th scope="col">Account status</th><th scope="col">Managed grants</th></tr></thead>
            <tbody>{data.map((account) => (
              <tr key={account.employee_id}>
                <td>{account.full_name}<small>{account.work_email}</small></td>
                <td><StateLabel value={account.account_status} /></td>
                <td><ul className="observed-list">{account.grants.map((grant) => (
                  <li key={grant.grant_name}><code>{grant.grant_name}</code><StateLabel value={grant.grant_status} /></li>
                ))}</ul></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </>
  )
}

function DeliveryCard({ delivery }) {
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState(null)

  async function demonstrateDuplicate() {
    setPending(true)
    setFeedback(null)
    try {
      const result = await protectedRequest(`/api/events/${delivery.event_id}/simulate-duplicate`, { method: 'POST' })
      setFeedback({
        message: result.duplicates_ignored
          ? `Duplicate ignored for ${result.duplicates_ignored} connector deliveries.`
          : 'This event has no queued deliveries.',
      })
    } catch (error) {
      setFeedback({ message: error.message, error: true })
    } finally {
      setPending(false)
    }
  }

  const timestamp = delivery.completed_at || delivery.last_attempted_at || delivery.created_at
  return (
    <section className="account-card delivery-card">
      <div className="delivery-heading">
        <div><h2>{delivery.event.event_type}</h2><p className="description">{delivery.event_id}</p></div>
        <span>{delivery.connector_name} · {delivery.operation_action}</span>
      </div>
      <dl>
        <div>
          <dt>Request dispatch</dt>
          <dd><StateLabel value={delivery.delivery_status} /></dd>
          {delivery.http_status && <dd>HTTP {delivery.http_status}</dd>}
        </div>
        <div>
          <dt>Observed platform access</dt>
          <dd>{delivery.observed_access.length === 0 ? 'No grant observed' : (
            <ul className="observed-list">
              {delivery.observed_access.map((grant) => (
                <li key={grant.grant_name}><code>{grant.grant_name}</code>
                  <StateLabel value={grant.observed_state || grant.grant_status} />
                </li>
              ))}
            </ul>
          )}</dd>
        </div>
        <div><dt>Last activity</dt><dd><time dateTime={timestamp}>{new Date(timestamp).toLocaleString()}</time></dd>
          <dd>Attempts {delivery.attempt_count}</dd></div>
      </dl>
      {delivery.sanitized_error && <p className="error">{delivery.sanitized_error}</p>}
      <details><summary>Event JSON envelope</summary><pre>{JSON.stringify(delivery.event, null, 2)}</pre></details>
      <button type="button" className="secondary-action" onClick={demonstrateDuplicate} disabled={pending}>
        {pending ? 'Simulating…' : 'Simulate duplicate delivery'}
      </button>
      {feedback && <p role={feedback.error ? 'alert' : 'status'} className={feedback.error ? 'error' : 'notice'}>{feedback.message}</p>}
    </section>
  )
}

function DeliveryInspector() {
  const [cursors, setCursors] = useState([null])
  const before = cursors.at(-1)
  const { data, error } = usePolling(before ? `/api/deliveries?before=${encodeURIComponent(before)}` : '/api/deliveries')
  return (
    <>
      <LoadingResult data={data} error={error} empty={data?.items.length === 0 ? 'No connector deliveries yet.' : ''} />
      {data?.items.map((delivery) => <DeliveryCard key={delivery.id} delivery={delivery} />)}
      {data && (cursors.length > 1 || data.next_cursor) && (
        <nav className="hr-controls" aria-label="Delivery pages">
          <button className="secondary-action" disabled={cursors.length < 2} onClick={() => setCursors(cursors.slice(0, -1))}>Newer</button>
          <button className="secondary-action" disabled={!data.next_cursor} onClick={() => setCursors([...cursors, data.next_cursor])}>Older</button>
        </nav>
      )}
    </>
  )
}

export default function ITConsole({ path }) {
  const tab = tabs.findIndex(([url]) => url === path)
  const selected = tab < 0 ? 0 : tab
  const Screen = [Connectors, DeliveryInspector, WorkspaceSandbox][selected]
  return (
    <>
      <a href="/workspace">Back to workspace</a>
      <h1 className="hr-heading">{tabs[selected][1]}</h1>
      <nav className="it-tabs" aria-label="IT console">
        {tabs.map(([url, label], index) => (
          <a key={url} href={url} aria-current={index === selected ? 'page' : undefined}>{label}</a>
        ))}
      </nav>
      <Screen />
    </>
  )
}
