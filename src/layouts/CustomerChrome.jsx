import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { cx } from '../components/ui.jsx'
import { useStore } from '../state/StoreContext.jsx'
import { BOTTOM_NAV, CUSTOMER_MORE, CUSTOMER_SECTIONS, T } from '../data/customerNav.js'

export function Avatar({ me, size = 'h-9 w-9' }) {
  return me?.avatar ? <img src={me.avatar} alt="" className={cx(size, 'rounded-full object-cover')} /> : <span className={cx(size, 'grid place-items-center rounded-full bg-ink-900 text-sm font-bold text-white')} aria-hidden>{(me?.name || 'C')[0]}</span>
}

/* Mobile top bar: exactly logo/name, cart and profile. */
export function CustomerMobileBar({ onProfile }) {
  const { settings, cart, currentCustomer: me } = useStore()
  const count = cart.reduce((s, l) => s + l.qty, 0)
  return (
    <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-ink-100 bg-white/95 px-3 py-2 backdrop-blur lg:hidden">
      <Link to="/" className="flex min-w-0 items-center gap-2" aria-label={`${settings.name} home`}>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-600 font-bold text-white">{settings.name[0]}</span>
        <span className="truncate font-display text-base font-bold">{settings.name}</span>
      </Link>
      <div className="flex items-center gap-1">
        <Link to="/site/cart" className="btn-ghost relative min-h-[44px] min-w-[44px] justify-center" aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}>🛒
          {count > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-[20px] place-items-center rounded-full bg-brand-600 px-1 text-[11px] font-bold text-white">{count}</span>}</Link>
        <button className="min-h-[44px] min-w-[44px] rounded-full p-1" onClick={onProfile} aria-label="Open profile menu" aria-haspopup="dialog"><Avatar me={me} /></button>
      </div>
    </header>
  )
}

/* Mobile bottom navigation: exactly five items. */
export function CustomerBottomNav() {
  const { lang } = useStore()
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-ink-100 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Customer quick navigation">
      <ul className="grid grid-cols-5">{BOTTOM_NAV.map((n) => (
        <li key={n.to}><NavLink to={n.to} end={n.end} className={({ isActive }) => cx('flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold', isActive && n.to !== '/' ? 'text-brand-700' : 'text-ink-500')}>
          {({ isActive }) => <><span className={cx('text-xl leading-none', isActive && n.to !== '/' && 'scale-110')} aria-hidden>{n.icon}</span><span>{T(lang, n)}</span>{isActive && n.to !== '/' && <span className="sr-only"> (current page)</span>}</>}</NavLink></li>))}</ul>
    </nav>
  )
}

/* Profile drawer: profile links, all 11 sections with their submenus, home, language, theme, logout. */
export function CustomerProfileDrawer({ open, onClose, onLogout }) {
  const { currentCustomer: me, lang, setLang, mode, setMode } = useStore()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const [openKey, setOpenKey] = useState('')
  useEffect(() => { if (open) { const s = CUSTOMER_SECTIONS.find((x) => x.tabs && (pathname === x.to || pathname.startsWith(x.to + '/'))); setOpenKey(s?.key || '') } }, [open, pathname])
  useEffect(() => { if (!open) return; const h = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', h); return () => removeEventListener('keydown', h) }, [open, onClose])
  const go = (to) => { onClose(); navigate(to) }
  const active = (to, end) => (end ? pathname === to : pathname === to || pathname.startsWith(to + '/'))
  const curTab = new URLSearchParams(search).get('tab')
  return (
    <div className={cx('no-print fixed inset-0 z-50 lg:hidden', open ? '' : 'pointer-events-none')} aria-hidden={!open}>
      <div className={cx('absolute inset-0 bg-ink-900/50 transition-opacity duration-200', open ? 'opacity-100' : 'opacity-0')} onClick={onClose} />
      <aside role="dialog" aria-modal="true" aria-label="Profile menu" className={cx('absolute right-0 top-0 flex h-full w-[86vw] max-w-sm flex-col bg-white shadow-soft transition-transform duration-200', open ? 'translate-x-0' : 'translate-x-full')}>
        <div className="flex items-center gap-3 border-b border-ink-100 p-4">
          <Avatar me={me} size="h-12 w-12" /><div className="min-w-0 flex-1"><p className="truncate font-bold">{me?.name}</p><p className="truncate text-xs text-ink-500">{me?.email}</p></div>
          <button className="btn-ghost min-h-[44px] min-w-[44px] justify-center" onClick={onClose} aria-label="Close menu">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <p className="px-2 pb-1 text-xs font-bold uppercase tracking-wide text-ink-500">Profile</p>
          {[['/customer/profile', '👤', 'My Profile'], ['/customer/profile', '✏️', 'Edit Profile'], ['/customer/profile', '🪪', 'Personal Information']].map(([to, ic, l], i) => (
            <button key={i} className="flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium hover:bg-ink-100" onClick={() => go(to)}><span aria-hidden>{ic}</span>{l}</button>))}
          <p className="px-2 pb-1 pt-4 text-xs font-bold uppercase tracking-wide text-ink-500">Dashboard</p>
          {CUSTOMER_SECTIONS.map((s) => {
            const isActive = active(s.to, s.end)
            const expandable = s.tabs && s.key !== 'cart'
            return (
              <div key={s.key}>
                <div className={cx('flex items-center rounded-lg', isActive && 'bg-brand-50')}>
                  <button className={cx('flex min-h-[44px] flex-1 items-center gap-3 px-3 text-left text-sm font-semibold', isActive && 'text-brand-700')} aria-current={isActive ? 'page' : undefined} onClick={() => go(s.to)}><span aria-hidden>{s.icon}</span>{T(lang, s)}</button>
                  {expandable && <button className="min-h-[44px] min-w-[44px] text-ink-500" aria-expanded={openKey === s.key} aria-label={`${s.label} submenu`} onClick={() => setOpenKey(openKey === s.key ? '' : s.key)}>{openKey === s.key ? '▾' : '▸'}</button>}
                </div>
                {expandable && openKey === s.key && <ul className="mb-1 ml-9 border-l border-ink-100 pl-2">
                  {s.tabs.map(([t, l]) => <li key={t}><button className={cx('min-h-[40px] w-full px-2 text-left text-sm', isActive && (curTab || s.tabs[0][0]) === t ? 'font-bold text-brand-700' : 'text-ink-700')} onClick={() => go(`${s.to}?tab=${t}`)}>{l}</button></li>)}
                  {(s.extra || []).map(([to, l]) => <li key={to}><button className="min-h-[40px] w-full px-2 text-left text-sm text-ink-700" onClick={() => go(to)}>{l}</button></li>)}</ul>}
              </div>)
          })}
          <p className="px-2 pb-1 pt-4 text-xs font-bold uppercase tracking-wide text-ink-500">More</p>
          {CUSTOMER_MORE.map((n) => <button key={n.to} className={cx('flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium', active(n.to) ? 'bg-brand-50 text-brand-700' : 'hover:bg-ink-100')} onClick={() => go(n.to)}><span aria-hidden>{n.icon}</span>{T(lang, n)}</button>)}
          <button className="flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium hover:bg-ink-100" onClick={() => go('/')}><span aria-hidden>🏡</span>Home — restaurant website</button>
          <p className="px-2 pb-1 pt-4 text-xs font-bold uppercase tracking-wide text-ink-500">Preferences</p>
          <div className="space-y-3 px-2">
            <label className="block text-sm font-medium">Language
              <select className="input mt-1" value={lang} onChange={(e) => setLang(e.target.value)}><option value="en">English</option><option value="bn">বাংলা (menu labels only)</option></select></label>
            <div role="group" aria-label="Theme mode" className="grid grid-cols-2 gap-2">
              <button className={cx('btn-ghost min-h-[44px] justify-center', mode === 'light' && 'ring-2 ring-brand-500')} aria-pressed={mode === 'light'} onClick={() => setMode('light')}>☀️ Light</button>
              <button className={cx('btn-ghost min-h-[44px] justify-center', mode === 'dark' && 'ring-2 ring-brand-500')} aria-pressed={mode === 'dark'} onClick={() => setMode('dark')}>🌙 Dark</button></div>
          </div>
        </div>
        <div className="border-t border-ink-100 p-3"><button className="btn-danger min-h-[44px] w-full justify-center" onClick={() => { onClose(); onLogout(); navigate('/') }}>Log out</button></div>
      </aside>
    </div>
  )
}
