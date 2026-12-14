import { useEffect, useState } from 'react'

export function normalizePath(pathname = window.location.pathname) {
  return pathname.replace(/\/$/, '') || '/login'
}

export function navigate(to, { replace = false } = {}) {
  const url = new URL(to, window.location.origin)
  const next = `${url.pathname}${url.search}${url.hash}`
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`
  if (next !== current) {
    if (replace) window.history.replaceState(null, '', next)
    else window.history.pushState(null, '', next)
  }
  window.dispatchEvent(new Event('elh:navigate'))
}

export function useLocationState() {
  const [loc, setLoc] = useState(() => ({
    path: normalizePath(window.location.pathname),
    search: window.location.search,
  }))

  useEffect(() => {
    function sync() {
      setLoc({
        path: normalizePath(window.location.pathname),
        search: window.location.search,
      })
    }
    window.addEventListener('popstate', sync)
    window.addEventListener('elh:navigate', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('elh:navigate', sync)
    }
  }, [])

  return loc
}

export function SpaLink({ href, replace = false, onClick, children, ...props }) {
  function handleClick(event) {
    if (onClick) onClick(event)
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey
    ) {
      return
    }
    if (href && href.startsWith('/')) {
      event.preventDefault()
      if (event.detail > 0) event.currentTarget.blur()
      navigate(href, { replace })
    }
  }

  return (
    <a href={href} onClick={handleClick} {...props}>
      {children}
    </a>
  )
}

const STATUS_LABELS = {
  ACTIVE: 'Active',
  ON_LEAVE: 'On leave',
  EXITED: 'Exited',
  DEACTIVATED: 'Deactivated',
  ENABLED: 'Enabled',
  DISABLED: 'Disabled',
  PAUSED: 'Paused',
  SUCCEEDED: 'Succeeded',
  COMPLETE: 'Complete',
  PENDING: 'Pending',
  PENDING_INVITE: 'Pending invite',
  PROCESSING: 'Processing',
  RETRY_SCHEDULED: 'Retry scheduled',
  FAILED: 'Failed',
  REVOKED: 'Revoked',
  SUPERSEDED: 'Superseded',
}

const STATUS_TONES = {
  ACTIVE: 'tone-success',
  COMPLETE: 'tone-success',
  SUCCEEDED: 'tone-success',
  ENABLED: 'tone-success',
  ON_LEAVE: 'tone-warning',
  PENDING: 'tone-warning',
  PENDING_INVITE: 'tone-warning',
  PROCESSING: 'tone-warning',
  RETRY_SCHEDULED: 'tone-warning',
  PAUSED: 'tone-warning',
  FAILED: 'tone-danger',
  SUPERSEDED: 'tone-indigo',
  EXITED: 'tone-neutral',
  DEACTIVATED: 'tone-neutral',
  REVOKED: 'tone-neutral',
  DISABLED: 'tone-neutral',
}

export function StatusBadge({ value, label, className = '' }) {
  const raw = String(value || 'UNKNOWN')
  const tone = STATUS_TONES[raw] || 'tone-neutral'
  const text = label || STATUS_LABELS[raw] || raw.replaceAll('_', ' ')
  return (
    <span
      className={`status-pill ${tone} ${className}`.trim()}
      data-state={raw}
      data-status={raw}
    >
      <span className="status-dot" aria-hidden="true" />
      {text}
    </span>
  )
}

export function SeqBadge({ version, prefix = 'Seq v', className = '' }) {
  if (version === undefined || version === null) return null
  return (
    <span
      className={`seq-pill ${className}`.trim()}
      title={`Authoritative lifecycle sequence_version: ${version}`}
    >
      {prefix}{version}
    </span>
  )
}

export function shortUuid(value) {
  const str = String(value || '')
  if (str.length <= 16) return str
  return `${str.slice(0, 8)}…${str.slice(-4)}`
}

export function CopyChip({ value, short = true, label, className = '' }) {
  const [copied, setCopied] = useState(false)
  if (!value) return <span className="text-slate-400">—</span>
  const str = String(value)
  const display = label || (short ? shortUuid(str) : str)

  async function copy(event) {
    event.stopPropagation()
    try {
      await navigator.clipboard.writeText(str)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1400)
    } catch {
      // Ignore clipboard failures in restricted webviews
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      title={`Copy ${str}`}
      className={`copy-chip ${className}`.trim()}
    >
      <span className="truncate">{display}</span>
      <span className="copy-chip-hint" aria-live="polite">
        {copied ? 'Copied' : '⧉'}
      </span>
    </button>
  )
}

export function Avatar({ name, size = 'md' }) {
  const initials = String(name || 'EL')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'EL'

  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 text-xs'
      : size === 'lg'
        ? 'h-12 w-12 text-base'
        : 'h-9 w-9 text-xs'

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-xl font-semibold select-none bg-[#e3f2ed] text-[#095e53] border border-[#bedcd2] ${sizeClass}`}
      aria-hidden="true"
    >
      {initials}
    </span>
  )
}

export function LivePulse({ label = 'Live outbox sync · 3s' }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#cce4dc] bg-[#f2faf7] px-2.5 py-1 text-xs font-medium text-[#095e53]">
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10b981] opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#095e53]" />
      </span>
      {label}
    </span>
  )
}
