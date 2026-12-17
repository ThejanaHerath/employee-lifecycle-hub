import { useEffect, useRef } from 'react'
import { AlertCircle, Moon, Search, Sun, X } from 'lucide-react'
import { STATUS_LABELS } from './ui.jsx'

export function ThemeToggle({ theme, onToggleTheme }) {
  const dark = theme === 'dark'
  return (
    <button type="button" onClick={onToggleTheme} aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`}
      className="crystal-btn-secondary inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-xs font-bold">
      {dark ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} />}
      {dark ? 'Light' : 'Dark'}
    </button>
  )
}

// Native dialogs keep focus inside the active layer and return it to the opener.
export function Dialog({ label, onClose, busy, className, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} className={className} aria-label={label}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
      onClick={(event) => {
        if (!busy && event.target === event.currentTarget) onClose()
      }}>
      {children}
    </dialog>
  )
}

export function CrystalModal({ title, subtitle, busy, onClose, children }) {
  return (
    <Dialog label={title} onClose={onClose} busy={busy}
      className="crystal-wizard !m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg rounded-3xl">
      <div className="panel space-y-5">
        <div className="flex items-start justify-between gap-4 border-b pb-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight">{title}</h2>
            {subtitle && <p className="hint mt-1">{subtitle}</p>}
          </div>
          <button type="button" className="crystal-btn-secondary grid size-9 shrink-0 place-items-center rounded-full"
            disabled={busy} onClick={onClose} aria-label="Close modal"><X size={16} /></button>
        </div>
        {children}
      </div>
    </Dialog>
  )
}

export function StatusBadge({ value, label }) {
  let tone = 'neutral'
  if (['ACTIVE', 'COMPLETE', 'SUCCEEDED', 'ENABLED'].includes(value)) tone = 'green'
  if (['FAILED', 'EXITED', 'REVOKED', 'DEACTIVATED'].includes(value)) tone = 'red'
  if (['PENDING', 'PENDING_INVITE', 'ON_LEAVE', 'PAUSED', 'PROCESSING', 'RETRY_SCHEDULED'].includes(value)) tone = 'amber'

  return (
    <span className={`status-pill tone-${tone}`} data-state={value} data-status={value}>
      <span className="status-dot" aria-hidden="true" />
      {label || STATUS_LABELS[value] || value}
    </span>
  )
}

export function ErrorMessage({ message }) {
  if (!message) return null
  return (
    <p role="alert" className="error flex items-start gap-2">
      <AlertCircle className="mt-0.5" size={16} />{message}
    </p>
  )
}

export function SearchField({ placeholder, value, onChange }) {
  return (
    <div className="relative min-w-0 flex-1">
      <Search className="text-sub pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" size={16} />
      <input type="search" aria-label={placeholder} placeholder={placeholder} maxLength={200}
        value={value} onChange={(event) => onChange(event.target.value)} className="crystal-input field !pl-10" />
    </div>
  )
}

export function PageHeading({ eyebrow, title, subtitle, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="eyebrow accent">{eyebrow}</p>
        <h1 className="page-title mt-1">{title}</h1>
        {subtitle && <p className="hint mt-1">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

export function Details({ fields }) {
  return (
    <dl className="grid gap-4 text-sm sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
      {fields.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sub text-xs font-medium">{label}</dt>
          <dd className="mt-1 font-semibold">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}
