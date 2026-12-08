import { useState } from 'react'
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom'
import { cx } from '../components/ui.jsx'
import { ModeToggle, ThemeSelect } from '../components/ThemeSwitcher.jsx'
import { useStore } from '../state/StoreContext.jsx'
import { CustomerBottomNav, CustomerMobileBar, CustomerProfileDrawer } from './CustomerChrome.jsx'

// nav: [{to, label, icon, end?, hidden?}]   audience: notification audience key (owner|waiter|chef|customer:<id>)
export default function DashboardLayout({ roleLabel, user, nav, dark = false, audience, onLogout, customerShell = false }) {
  const [open, setOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [bell, setBell] = useState(false)
  const { notifications, markRead, markAllRead } = useStore()
  const navigate = useNavigate()
  const mine = notifications.filter((n) => n.audience === audience).slice(0, 12)
  const unread = notifications.filter((n) => n.audience === audience && !n.read).length
  const items = nav.filter((n) => !n.hidden)

  const side = (
    <nav className="flex h-full flex-col gap-1 overflow-y-auto p-3" aria-label={`${roleLabel} navigation`}>
      <Link to="/" className="mb-4 flex items-center gap-2 px-3 py-2 text-lg font-extrabold">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white">T</span> TableOS
      </Link>
      {items.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)}
          className={({ isActive }) => cx('flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium',
            isActive ? 'bg-brand-600 text-white' : dark ? 'text-ink-300 hover:bg-ink-800' : 'text-ink-700 hover:bg-ink-100')}>
          <span aria-hidden>{n.icon}</span>{n.label}
        </NavLink>
      ))}
    </nav>
  )

  return (
    <div className="min-h-screen lg:flex">
      <aside className={cx('no-print hidden w-64 shrink-0 lg:block', dark ? 'bg-ink-900 text-white' : 'bg-white shadow-soft')}>
        <div className="sticky top-0 h-screen">{side}</div>
      </aside>

      {open && (
        <div className="no-print fixed inset-0 z-40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-ink-900/50" />
          <aside className={cx('absolute left-0 top-0 h-full w-72 max-w-[85vw]', dark ? 'bg-ink-900 text-white' : 'bg-white')} onClick={(e) => e.stopPropagation()}>{side}</aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        {customerShell && <CustomerMobileBar onProfile={() => setProfileOpen(true)} />}
        <header className={cx('no-print sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-ink-100 bg-white/90 px-3 py-3 backdrop-blur sm:px-4', customerShell && 'hidden lg:flex')}>
          <div className="flex items-center gap-2 sm:gap-3">
            <button className="btn-ghost lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">☰</button>
            <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">{roleLabel}</span>
          </div>
          <div className="relative flex items-center gap-2 sm:gap-3">
            <ThemeSelect className="hidden sm:block" />
            <ModeToggle />
            <button className="btn-ghost relative" onClick={() => setBell(!bell)} aria-label={`Notifications (${unread} unread)`} aria-expanded={bell}>🔔
              {unread > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-[16px] place-items-center rounded-full bg-red-600 px-1 text-[10px] text-white">{unread}</span>}
            </button>
            {bell && (
              <div className="absolute right-0 top-12 z-40 w-[min(20rem,calc(100vw-1.5rem))] rounded-xl bg-white p-3 text-sm shadow-soft ring-1 ring-ink-100">
                <div className="mb-2 flex items-center justify-between"><b>Notifications</b><button className="text-xs text-brand-700 hover:underline" onClick={() => markAllRead(audience)}>Mark all read</button></div>
                {mine.length === 0 && <p className="py-3 text-ink-500">You are all caught up.</p>}
                {mine.map((n) => <button key={n.id} onClick={() => markRead(n.id)} className={cx('block w-full border-b border-ink-100 py-2 text-left last:border-0', !n.read && 'font-semibold')}>{!n.read && <span className="mr-1 text-brand-600">●</span>}{n.text}</button>)}
                <Link to={audience.startsWith('customer') ? '/customer/notifications' : `/${audience}/notifications`} onClick={() => setBell(false)} className="mt-2 block text-center text-xs font-semibold text-brand-700 hover:underline">View all notifications</Link>
              </div>
            )}
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold leading-tight">{user}</p>
              {onLogout
                ? <button className="text-xs text-ink-500 hover:underline" onClick={() => { onLogout(); navigate('/') }}>Log out</button>
                : <Link to="/" className="text-xs text-ink-500 hover:underline">Switch role</Link>}
            </div>
            <div className="grid h-9 w-9 place-items-center rounded-full bg-ink-900 text-sm font-bold text-white">{user[0]}</div>
          </div>
        </header>
        <main className={cx('p-3 sm:p-6', customerShell && 'pb-24 lg:pb-6')}><Outlet /></main>
      </div>
      {customerShell && <><CustomerBottomNav /><CustomerProfileDrawer open={profileOpen} onClose={() => setProfileOpen(false)} onLogout={onLogout} /></>}
    </div>
  )
}
