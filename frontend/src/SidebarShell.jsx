import { useEffect, useRef, useState } from 'react'
import { ChevronUp, KeyRound, LogOut, Menu, X } from 'lucide-react'
import { Avatar, SpaLink } from './ui.jsx'
import { Dialog } from './CrystalUI.jsx'
import { SurgeBrand } from './SurgeBrand.jsx'

function ProfileMenu({ profile, roleLabel, onSignOut, pending, closeSidebar }) {
  const [open, setOpen] = useState(false)
  const container = useRef(null)
  const button = useRef(null)

  useEffect(() => {
    if (!open) return
    function dismiss(event) {
      if (!container.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open])

  function close() {
    setOpen(false)
    closeSidebar()
  }

  return (
    <div ref={container} className="relative border-t p-3.5" onKeyDown={(event) => {
      if (open && event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        button.current.focus()
      }
    }}>
      <button type="button" ref={button} aria-expanded={open} onClick={() => setOpen(!open)} disabled={pending}
        className="crystal-subtle crystal-row-hover flex w-full items-center gap-3 rounded-2xl p-2.5 text-left">
        <span className="grid size-10 shrink-0 place-items-center rounded-full border border-white/25 bg-gradient-to-br from-[#FF3B4E] to-[#B91C2C] text-white shadow-lg">
          <Avatar name={profile.full_name} profile />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold">{pending ? 'Signing out…' : profile.full_name}</span>
          <span className="text-sub block truncate text-xs font-medium">{roleLabel}</span>
        </span>
        <ChevronUp size={16} className={open ? 'rotate-180' : ''} />
      </button>
      {open && (
        <div className="crystal-wizard absolute bottom-full left-3 right-3 rounded-2xl p-2 text-sm font-semibold">
          <p className="text-sub border-b px-3 py-2 text-xs">{profile.email}</p>
          <SpaLink href="/change-password" onClick={close} className="crystal-row-hover flex items-center gap-2.5 rounded-xl px-3 py-3">
            <KeyRound size={16} /> Change password
          </SpaLink>
          <button type="button" onClick={() => { close(); onSignOut() }}
            className="accent crystal-row-hover flex w-full items-center gap-2.5 rounded-xl px-3 py-3">
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  )
}

export function SidebarShell({ items, active, toggle, children, ...account }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const closeSidebar = () => setMobileOpen(false)
  const current = items.find(([href]) => href === active)
  useEffect(closeSidebar, [active])

  function sidebar(mobile) {
    return (
      <div className="flex h-full flex-col justify-between overflow-y-auto">
        <div>
          <div className="flex h-[72px] items-center justify-between gap-2 border-b px-5">
            <SpaLink href={items[0][0]} onClick={closeSidebar}><SurgeBrand stacked /></SpaLink>
            {mobile && (
              <button type="button" onClick={closeSidebar} aria-label="Close sidebar"
                className="crystal-btn-secondary grid size-9 shrink-0 place-items-center rounded-xl"><X size={16} /></button>
            )}
          </div>
          <nav aria-label="Workspace sections" className="space-y-1.5 p-3.5">
            {items.map(([href, label, Icon]) => (
              <SpaLink key={href} href={href} aria-current={active === href ? 'page' : undefined} onClick={closeSidebar}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition ${active === href ? 'surge-cta' : 'text-sub crystal-row-hover'}`}>
                <Icon size={17} />{label}
              </SpaLink>
            ))}
          </nav>
        </div>
        <ProfileMenu {...account} closeSidebar={closeSidebar} />
      </div>
    )
  }

  return (
    <div className="app-canvas flex min-h-dvh">
      <aside className="crystal-sidebar sticky top-0 z-30 hidden h-dvh w-[268px] shrink-0 md:block lg:w-[276px]">
        {sidebar(false)}
      </aside>
      {mobileOpen && (
        <Dialog label="Workspace navigation" onClose={closeSidebar}
          className="crystal-wizard m-0 h-dvh max-h-none w-[292px] max-w-[88vw]">
          {sidebar(true)}
        </Dialog>
      )}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between gap-3 border-b bg-[var(--bg-sidebar)] px-4 backdrop-blur-2xl sm:px-8">
          <div className="flex items-center gap-3 md:hidden">
            <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open navigation menu"
              className="crystal-btn-secondary grid size-10 place-items-center rounded-xl"><Menu size={20} /></button>
            <SurgeBrand hideSubtitleOnMobile />
          </div>
          <p className="hidden text-lg font-bold tracking-tight md:block">{current?.[1] || 'Workspace'}</p>
          {toggle}
        </header>
        <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
