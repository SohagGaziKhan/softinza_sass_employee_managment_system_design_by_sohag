import { lazy, Suspense, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom'
import { Badge, Card, Empty, Tabs, TextField, SelectField, TextAreaField, money, cx, useToast } from '../../components/ui.jsx'
import ProductModal, { CustomizeForm } from '../../components/ProductModal.jsx'
import { ModeToggle, ThemeSelect } from '../../components/ThemeSwitcher.jsx'
import { useStore } from '../../state/StoreContext.jsx'
import { useForm } from '../../components/useForm.js'
import { required, phone as phoneRule, minLen } from '../../lib/validate.js'
import { today } from '../../lib/util.js'

const Hero3D = lazy(() => import('../../components/Hero3D.jsx'))

/* ---------------- shell ---------------- */
export function SiteLayout() {
  const { cart, currentCustomer, logout, settings } = useStore()
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  const links = [['/site', 'Home', true], ['/site/menu', 'Menu'], ['/site/offers', 'Offers'], ...(settings.website.showBranches ? [['/site/branches', 'Branches']] : []), ...(settings.website.showGallery ? [['/site/gallery', 'Gallery']] : []), ['/site/booking', 'Booking'], ['/site/about', 'About'], ['/site/contact', 'Contact']]
  return (
    <div className="min-h-screen bg-orange-50/40">
      <header className="sticky top-0 z-30 border-b border-ink-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:px-4">
          <Link to="/site" className="truncate font-display text-lg font-bold text-brand-800 sm:text-xl">{settings.name}</Link>
          <nav className="hidden gap-5 lg:flex" aria-label="Main">{links.map(([to, l, end]) => <NavLink key={to} to={to} end={end} className={({ isActive }) => cx('text-sm font-semibold', isActive ? 'text-brand-600' : 'text-ink-700 hover:text-brand-600')}>{l}</NavLink>)}</nav>
          <div className="flex items-center gap-2">
            <ThemeSelect className="hidden md:block" /><ModeToggle />
            <Link to="/site/cart" className="btn-primary" aria-label={`Cart, ${cart.length} items`}>🛒 {cart.length}</Link>
            {currentCustomer
              ? <><Link to="/customer" className="btn-ghost hidden sm:inline-flex">My account</Link><button className="btn-ghost hidden sm:inline-flex" onClick={() => { logout(); nav('/site') }}>Log out</button></>
              : <><Link to="/login" className="btn-ghost hidden sm:inline-flex">Log in</Link><Link to="/register" className="btn-ghost hidden sm:inline-flex">Register</Link></>}
            <button className="btn-ghost lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>☰</button>
          </div>
        </div>
        {open && (
          <nav className="border-t border-ink-100 bg-white px-4 py-2 lg:hidden" aria-label="Mobile">
            {links.map(([to, l]) => <Link key={to} to={to} onClick={() => setOpen(false)} className="flex min-h-[44px] items-center text-sm font-semibold">{l}</Link>)}
            {currentCustomer
              ? <><Link to="/customer" onClick={() => setOpen(false)} className="flex min-h-[44px] items-center text-sm font-semibold">My account</Link><button className="flex min-h-[44px] items-center text-sm font-semibold" onClick={() => { logout(); setOpen(false); nav('/site') }}>Log out</button></>
              : <><Link to="/login" onClick={() => setOpen(false)} className="flex min-h-[44px] items-center text-sm font-semibold">Log in</Link><Link to="/register" onClick={() => setOpen(false)} className="flex min-h-[44px] items-center text-sm font-semibold">Register</Link></>}
            <div className="py-2"><ThemeSelect /></div>
          </nav>)}
      </header>
      <Outlet />
      <footer className="mt-16 bg-ink-900 px-4 py-10 text-sm text-ink-300">
        <div className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div><p className="font-display text-lg text-white">{settings.name}</p><p>{settings.tagline}</p></div>
          <div><p className="font-semibold text-white">Visit</p><p>{settings.address}</p><p>{settings.hours.open} – {settings.hours.close}</p></div>
          <div><p className="font-semibold text-white">Contact</p><p>{settings.phone}</p><p>{settings.email}</p></div>
          <div><p className="font-semibold text-white">Info</p><ul className="space-y-1"><li><Link to="/site/faq" className="hover:text-white">FAQ</Link></li><li><Link to="/site/privacy" className="hover:text-white">Privacy Policy</Link></li><li><Link to="/site/terms" className="hover:text-white">Terms & Conditions</Link></li><li><Link to="/site/track" className="hover:text-white">Track order</Link></li></ul></div>
        </div>
      </footer>
    </div>
  )
}

/* ---------------- products ---------------- */
export function ProductGrid({ filter = () => true, compact = false, sort = 'default' }) {
  const { products } = useStore()
  const [pick, setPick] = useState(null)
  const list = products.filter(filter).sort(typeof sort === 'function' ? sort : sort === 'low' ? (a, b) => a.price - b.price : sort === 'high' ? (a, b) => b.price - a.price : sort === 'name' ? (a, b) => a.name.localeCompare(b.name) : () => 0)
  if (list.length === 0) return <Empty text="No dishes match. Try clearing the search or filters." />
  return (
    <>
      <div className={cx('grid gap-4 sm:gap-5', compact ? 'grid-cols-1' : 'sm:grid-cols-2 lg:grid-cols-3')}>
        {list.map((p) => (
          <article key={p.id} className="group overflow-hidden rounded-xl2 bg-white shadow-soft">
            {compact ? <img src={p.img} alt={p.name} loading="lazy" className="h-44 w-full object-cover" /> : <Link to={`/site/product/${p.id}`} className="block overflow-hidden" aria-label={`View ${p.name}`}><img src={p.img} alt={p.name} loading="lazy" className="h-44 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-48" /></Link>}
            <div className="p-4">
              <div className="flex items-start justify-between gap-2">{compact ? <span className="font-bold">{p.name}</span> : <Link to={`/site/product/${p.id}`} className="font-bold hover:text-brand-700">{p.name}</Link>}<span className="font-bold text-brand-700">{money(p.price)}</span></div>
              <p className="mt-1 text-xs"><span aria-label={p.veg ? 'Vegetarian' : 'Non-vegetarian'}>{p.veg ? '🟢 Veg' : '🔴 Non-veg'}</span></p>
              <p className="mt-1 line-clamp-2 text-sm text-ink-500">{p.desc}</p>
              <button className="btn-primary mt-3 w-full" disabled={!p.available} onClick={() => setPick(p)}>{p.available ? 'Customize & add' : 'Unavailable'}</button>
            </div>
          </article>))}
      </div>
      <ProductModal product={pick} onClose={() => setPick(null)} />
    </>
  )
}

export function SiteHome() {
  const { settings } = useStore()
  return (
    <>
      <section className="relative isolate overflow-hidden">
        <Suspense fallback={<div className="absolute inset-0 -z-10 bg-ink-900" />}><Hero3D /></Suspense>
        <div className="mx-auto max-w-6xl px-4 py-20 sm:py-32">
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-brand-300">Welcome to {settings.name}</p>
          <h1 className="max-w-xl font-display text-4xl font-bold text-white sm:text-6xl">{settings.website.heroTitle}</h1>
          <p className="mt-4 max-w-md text-ink-300">{settings.hours.open} – {settings.hours.close} · {settings.address}</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link to="/site/menu" className="btn-primary px-6 py-3">Order now</Link><Link to="/site/booking" className="btn bg-white/15 px-6 py-3 text-white ring-1 ring-white/40 hover:bg-white/25">Book a table</Link></div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-14"><h2 className="mb-6 font-display text-3xl font-bold">Popular dishes</h2><ProductGrid filter={(p) => p.available && ['p1', 'p2', 'p4'].includes(p.id)} /></section>
      <CampaignStrip />
    </>
  )
}
function CampaignStrip() {
  const { campaigns } = useStore()
  const act = campaigns.filter((c) => c.status === 'Active')
  if (!act.length) return null
  return (
    <section className="mx-auto max-w-6xl px-4"><h2 className="mb-4 font-display text-2xl font-bold">Offers & campaigns</h2>
      <div className="grid gap-4 md:grid-cols-2">{act.map((c) => <Link key={c.id} to="/site/offers" className="card bg-gradient-to-br from-brand-50 to-white"><p className="text-3xl font-black text-brand-600">{c.discount}% OFF</p><p className="font-bold">{c.name}</p><p className="text-sm text-ink-500">Share on {c.platforms.join(' / ')}</p></Link>)}</div></section>
  )
}

export function SiteMenu() {
  const { categories } = useStore()
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('default')
  const [diet, setDiet] = useState('all')
  const dirty = q || sort !== 'default' || diet !== 'all' || cat !== 'All'
  return (
    <section className="mx-auto max-w-6xl px-3 py-10 sm:px-4"><h1 className="mb-6 font-display text-3xl font-bold">Menu</h1>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input className="input max-w-xs" type="search" aria-label="Search dishes" placeholder="Search dishes…" value={q} onChange={(e) => setQ(e.target.value)} />
        <SelectField className="w-44" aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} options={[{ value: 'default', label: 'Sort: Featured' }, { value: 'low', label: 'Price: low to high' }, { value: 'high', label: 'Price: high to low' }, { value: 'name', label: 'Name A–Z' }]} />
        <SelectField className="w-40" aria-label="Diet" value={diet} onChange={(e) => setDiet(e.target.value)} options={[{ value: 'all', label: 'All dishes' }, { value: 'veg', label: 'Vegetarian' }, { value: 'non', label: 'Non-veg' }]} />
        {dirty && <button className="btn-ghost btn-sm" onClick={() => { setQ(''); setSort('default'); setDiet('all'); setCat('All') }}>Clear</button>}
      </div>
      <Tabs tabs={['All', ...categories.map((c) => c.name)]} value={cat} onChange={setCat} />
      <ProductGrid sort={sort} filter={(p) => (cat === 'All' || p.category === cat) && (diet === 'all' || (diet === 'veg') === !!p.veg) && (!q || `${p.name} ${p.desc}`.toLowerCase().includes(q.toLowerCase()))} /></section>
  )
}

export function ProductDetailPage() {
  const { id } = useParams()
  const { products, addToCart } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const p = products.find((x) => x.id === id)
  const related = p ? products.filter((x) => x.id !== p.id && x.available).sort((a, b) => (b.category === p.category) - (a.category === p.category)).slice(0, 4) : []
  if (!p) return <section className="mx-auto max-w-3xl px-4 py-16"><Empty text="This dish is no longer on the menu." action="Back to menu" onAction={() => nav('/site/menu')} /></section>
  return (
    <section className="mx-auto max-w-5xl px-3 py-8 sm:px-4">
      <Link to="/site/menu" className="mb-4 inline-block text-sm font-semibold text-brand-700 hover:underline">← Back to menu</Link>
      <div className="grid gap-6 md:grid-cols-2">
        <img src={p.img} alt={p.name} className="h-64 w-full rounded-xl2 object-cover shadow-soft sm:h-96" />
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2"><Badge tone="brand">{p.category}</Badge><Badge tone={p.available ? 'green' : 'red'}>{p.available ? 'Available' : 'Unavailable'}</Badge><Badge tone={p.veg ? 'green' : 'red'}>{p.veg ? '🟢 Vegetarian' : '🔴 Non-veg'}</Badge></div>
          <h1 className="font-display text-3xl font-bold">{p.name}</h1><p className="mt-1 text-2xl font-bold text-brand-700">{money(p.price)}</p><p className="mb-5 mt-3 text-ink-700">{p.desc}</p>
          {p.available ? <Card><CustomizeForm product={p} cta="Add to cart" onAdd={(l) => { addToCart(l); toast.success(`${p.name} added to cart`) }} /></Card> : <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">Sorry, this dish is not available right now.</p>}
          <Link to="/site/cart" className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline">Go to cart →</Link>
        </div>
      </div>
      {related.length > 0 && <div className="mt-10"><h2 className="mb-3 font-display text-xl font-bold">You may also like</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{related.map((r) => (
          <Link key={r.id} to={`/site/product/${r.id}`} className="card block overflow-hidden p-0 hover:shadow-md"><img src={r.img} alt={r.name} loading="lazy" className="h-28 w-full object-cover" /><div className="p-3"><p className="truncate text-sm font-semibold">{r.name}</p><p className="text-sm font-bold text-brand-700">{money(r.price)}</p></div></Link>))}</div></div>}
    </section>
  )
}

/* ---------------- cart / checkout / tracking ---------------- */
export function SiteCart() {
  const { cart, cartTotals, removeFromCart, setQty, updateCartLine, settings, coupon, applyCoupon, removeCoupon } = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const [code, setCode] = useState('')
  return (
    <section className="mx-auto max-w-3xl px-3 py-10 sm:px-4"><h1 className="mb-6 font-display text-3xl font-bold">Your cart</h1>
      {cart.length === 0 ? <Empty text="Your cart is empty." action="Browse menu" onAction={() => navigate('/site/menu')} /> : (
        <Card>
          <ul className="divide-y divide-ink-100">{cart.map((l) => (
            <li key={l.key} className="grid grid-cols-[3.5rem_1fr_auto] items-start gap-3 py-3">
              <img src={l.img} alt="" className="h-14 w-14 rounded-lg object-cover" />
              <div className="min-w-0 text-sm"><p className="font-bold">{l.name}</p>{l.opts.length > 0 && <p className="text-xs text-ink-500">{l.opts.join(', ')}</p>}
                <input className="input mt-1 py-1 text-xs" aria-label={`Instructions for ${l.name}`} placeholder="Special instructions" value={l.note || ''} onChange={(e) => updateCartLine(l.key, { note: e.target.value })} />
                <button className="mt-1 text-xs text-red-600" onClick={() => removeFromCart(l.key)}>Remove</button></div>
              <div className="text-right"><p className="font-semibold">{money(l.unit * l.qty)}</p><div className="mt-1 flex items-center justify-end gap-1"><button className="btn-ghost btn-sm" aria-label={`Decrease ${l.name}`} onClick={() => setQty(l.key, l.qty - 1)}>−</button><span className="w-5 text-center">{l.qty}</span><button className="btn-ghost btn-sm" aria-label={`Increase ${l.name}`} onClick={() => setQty(l.key, l.qty + 1)}>+</button></div></div>
            </li>))}</ul>
          <div className="mt-4 border-t border-ink-100 pt-3">
            {coupon ? <p className="flex items-center justify-between rounded-lg bg-green-50 p-3 text-sm text-green-800"><span>Coupon <b>{coupon.code}</b> applied — {coupon.pct}% off</span><button className="font-semibold underline" onClick={() => { removeCoupon(); toast.info('Coupon removed') }}>Remove</button></p>
              : <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const r = applyCoupon(code); r.ok ? (toast.success(`${r.pct}% discount applied`), setCode('')) : toast.error(r.error) }}>
                <input className="input" aria-label="Coupon code" placeholder="Coupon code (e.g. SHARE15)" value={code} onChange={(e) => setCode(e.target.value)} /><button className="btn-ghost">Apply</button></form>}</div>
          <dl className="mt-4 space-y-1 border-t border-ink-100 pt-3 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(cartTotals.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Discount</dt><dd>−{money(cartTotals.discount)}</dd></div>
            <div className="flex justify-between"><dt>Tax ({settings.taxRate}%)</dt><dd>{money(cartTotals.tax)}</dd></div>
            <div className="flex justify-between"><dt>Service charge ({settings.serviceRate}%)</dt><dd>{money(cartTotals.service)}</dd></div>
            <div className="flex justify-between text-lg font-bold"><dt>Total</dt><dd>{money(cartTotals.total)}</dd></div></dl>
          <Link to="/site/checkout" className="btn-primary mt-4 w-full py-3">Checkout</Link>
        </Card>)}
    </section>
  )
}

export function SiteCheckout() {
  const { cart, cartTotals, placeOrder, clearCart, currentCustomer: me, settings } = useStore()
  const nav = useNavigate()
  const [mode, setMode] = useState('pickup')
  const first = settings.payMode === 'first' || cart.some((l) => false)
  const methods = Object.entries(settings.payMethods).filter(([m, on]) => on && (!first || m !== 'cash')).map(([m]) => m)
  const f = useForm({ name: me?.name || '', phone: me && me.phone !== '—' ? me.phone : '', address: me?.addresses?.[0] || '', method: methods[0] || 'cash' },
    { name: [(v) => required(v, 'Name')], phone: [phoneRule], address: [(v, all) => (mode === 'delivery' ? minLen(v, 8, 'Delivery address') : '')] })
  const [placed, setPlaced] = useState('')
  const submit = (e) => {
    e.preventDefault()
    if (!f.check() || !cart.length) return
    const id = placeOrder({ source: `web-${mode}`, guestName: f.values.name, collect: first ? f.values.method : undefined, items: cart.map((l) => ({ productId: l.productId, name: l.name, qty: l.qty, unit: l.unit, cost: l.cost, opts: l.opts, note: l.note })), discount: cartTotals.discount })
    clearCart(); setPlaced(id)
  }
  if (placed) return (
    <section className="mx-auto max-w-lg px-4 py-16 text-center"><div className="card"><p className="text-5xl" aria-hidden>✅</p><h1 className="mt-3 font-display text-2xl font-bold">Order placed</h1><p className="text-ink-500">Your order number is <b>{placed}</b>. The restaurant will confirm it shortly.</p><button className="btn-primary mt-5" onClick={() => nav('/site/track')}>Track order</button></div></section>)
  return (
    <section className="mx-auto max-w-2xl px-3 py-10 sm:px-4"><h1 className="mb-6 font-display text-3xl font-bold">Checkout</h1>
      {cart.length === 0 ? <Empty text="Your cart is empty." /> : (
        <form onSubmit={submit} className="card space-y-4" noValidate>
          <div className="flex gap-2" role="radiogroup" aria-label="Order type">{['pickup', 'delivery'].map((m) => <button type="button" role="radio" aria-checked={mode === m} key={m} onClick={() => setMode(m)} className={cx('min-h-[44px] flex-1 rounded-lg py-2 text-sm font-semibold capitalize', mode === m ? 'bg-brand-600 text-white' : 'ring-1 ring-ink-300')}>{m}</button>)}</div>
          <TextField label="Full name" value={f.values.name} onChange={f.set('name')} error={f.errors.name} />
          <TextField label="Phone" value={f.values.phone} onChange={f.set('phone')} error={f.errors.phone} />
          {mode === 'delivery' && <TextAreaField label="Delivery address" value={f.values.address} onChange={f.set('address')} error={f.errors.address} />}
          <SelectField label="Payment method" value={f.values.method} onChange={f.set('method')} options={methods.map((m) => ({ value: m, label: m === 'cash' ? `Cash on ${mode}` : m === 'bkash' ? 'bKash' : 'Card' }))} hint={first ? 'Pay First: payment is taken now by card or bKash.' : undefined} />
          <div className="flex justify-between border-t border-ink-100 pt-3 text-lg font-bold"><span>Total</span><span>{money(cartTotals.total)}</span></div>
          <button className="btn-primary w-full py-3">{first ? `Pay ${money(cartTotals.total)} & place order` : 'Place order'}</button>
        </form>)}
    </section>
  )
}

const STEPS = ['Received', 'Confirmed', 'Preparing', 'Ready', 'Delivered']
export const stepOf = (o) => (o.status === 'delivered' ? 4 : o.kitchen === 'ready' ? 3 : ['accepted', 'preparing'].includes(o.kitchen) ? 2 : o.status === 'verified' ? 1 : 0)
export function TrackOrders({ embedded = false }) {
  const { myOrders } = useStore()
  const list = myOrders.filter((o) => o.status !== 'cancelled').slice(0, 8)
  return (
    <div className={embedded ? '' : 'mx-auto max-w-3xl px-3 py-10 sm:px-4'}>
      {!embedded && <h1 className="mb-6 font-display text-3xl font-bold">Order tracking</h1>}
      {list.length === 0 ? <Empty text="No orders to track. Orders you place on this device appear here." /> : (
        <div className="space-y-4">{list.map((o) => (
          <Card key={o.id}><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><b>{o.id}</b><span className="ml-2 text-xs text-ink-500">{o.source.startsWith('web') ? o.source.replace('web-', '') : `Table ${o.table}`}</span></div><div className="flex gap-1"><Badge>{o.payment}</Badge>{o.payFirst && o.payment !== 'paid' && <Badge tone="amber">Payment required</Badge>}</div></div>
            <ol className="flex justify-between text-center text-[11px] sm:text-xs">{STEPS.map((l, i) => <li key={l} className="flex-1"><span className={cx('mx-auto mb-1 grid h-7 w-7 place-items-center rounded-full font-bold', i <= stepOf(o) ? 'bg-brand-600 text-white' : 'bg-ink-100 text-ink-500')}>{i + 1}</span>{l}</li>)}</ol></Card>))}</div>)}
    </div>
  )
}

/* ---------------- content pages ---------------- */
const Page = ({ title, children }) => <section className="mx-auto max-w-3xl px-4 py-10"><h1 className="mb-4 font-display text-3xl font-bold">{title}</h1>{children}</section>

export function SiteOffers() {
  const { campaigns } = useStore()
  const nav = useNavigate()
  const act = campaigns.filter((c) => c.status === 'Active')
  return (
    <section className="mx-auto max-w-6xl px-4 py-10"><h1 className="mb-6 font-display text-3xl font-bold">Offers & campaigns</h1>
      {act.length === 0 ? <Empty text="No active campaigns right now. Check back soon!" /> : <div className="grid gap-4 md:grid-cols-2">{act.map((c) => (
        <Card key={c.id} className="bg-gradient-to-br from-brand-50 to-white"><p className="text-3xl font-black text-brand-600">{c.discount}% OFF</p><h2 className="font-bold">{c.name}</h2><p className="text-sm text-ink-500">Share on {c.platforms.join(' / ')} · until {c.end}</p><p className="mt-2 text-sm">{c.rules}</p>
          <button className="btn-primary mt-3" onClick={() => nav('/customer/campaigns')}>Participate</button></Card>))}</div>}
    </section>
  )
}
const GALLERY = ['photo-1517248135467-4c7edcad34c4', 'photo-1414235077428-338989a2e8c0', 'photo-1559339352-11d035aa65de', 'photo-1555396273-367ea4eb4db5', 'photo-1466978913421-dad2ebd01d17', 'photo-1552566626-52f8b828add9'].map((id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=70`)
export function SiteGallery() {
  const [open, setOpen] = useState('')
  return (
    <section className="mx-auto max-w-6xl px-3 py-10 sm:px-4"><h1 className="mb-6 font-display text-3xl font-bold">Gallery</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">{GALLERY.map((src, i) => <button key={src} onClick={() => setOpen(src)} className="overflow-hidden rounded-xl2 shadow-soft" aria-label={`Open photo ${i + 1}`}><img src={src} alt={`Restaurant photo ${i + 1}`} loading="lazy" className="aspect-square w-full object-cover transition hover:scale-105" /></button>)}</div>
      {open && <div className="fixed inset-0 z-50 grid place-items-center bg-ink-900/80 p-4" onClick={() => setOpen('')} role="dialog" aria-modal="true" aria-label="Photo"><img src={open} alt="Enlarged restaurant" className="max-h-[85vh] max-w-full rounded-xl" /><button className="absolute right-4 top-4 rounded-full bg-white px-3 py-2 font-bold" onClick={() => setOpen('')} aria-label="Close">✕</button></div>}
    </section>
  )
}
export function SiteBranches() {
  const { branches, tables } = useStore()
  return (
    <section className="mx-auto max-w-6xl px-4 py-10"><h1 className="mb-6 font-display text-3xl font-bold">Our branches</h1>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{branches.map((b) => (
        <Card key={b.id}><div className="flex items-start justify-between gap-2"><h2 className="font-bold">{b.name}</h2><Badge>{b.status}</Badge></div><p className="mt-2 text-sm">📍 {b.address}</p><p className="text-sm">📞 {b.phone}</p><p className="text-sm">🕒 {b.hours}</p><p className="mt-2 text-xs text-ink-500">{tables.filter((t) => t.branchId === b.id).length} tables</p></Card>))}</div></section>
  )
}
const FAQS = [['How do I order at the table?', 'Scan the QR code on your table, pick your dishes, customize them and submit. A waiter will confirm your order — no app or login needed.'],
  ['Can I order more than once during my visit?', 'Yes. Each order keeps its own number and stays linked to your table session.'], ['What is Pay First and Pay Later?', 'Depending on the restaurant or the dish, you either pay before the kitchen starts (Pay First) or after your meal (Pay Later).'],
  ['Can we split the bill?', 'Yes. Ask your waiter or use Billing & Payments to split a bill into several payments.'], ['How do campaign discounts work?', 'Post publicly on a supported platform, then submit the link and a screenshot in your account. Approved posts earn the campaign discount.'], ['How do I book a table?', 'Log in, open Booking and choose a date, time and number of guests. We will confirm your request.']]
export function SiteFaq() {
  return (<Page title="Frequently asked questions"><div className="space-y-2">{FAQS.map(([q, a]) => <details key={q} className="group rounded-xl bg-white p-4 shadow-soft"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2 text-sm text-ink-700">{a}</p></details>)}</div></Page>)
}
export function SitePrivacy() {
  const { settings } = useStore()
  return (<Page title="Privacy Policy"><div className="card space-y-3 text-sm text-ink-700"><p>{settings.name} collects only the information needed to take your orders, bookings and payments: your name, phone number, delivery address and order history.</p><p>Guest QR ordering does not require an account. If you register, your details are used to show your orders, bookings and campaign submissions.</p><p>We do not sell your personal data. Campaign submissions (links and screenshots) are used only to verify discounts.</p><p>Contact {settings.email} to ask about, correct or delete your data.</p><p className="text-xs text-ink-500">Demo text — replace with your legal policy.</p></div></Page>)
}
export function SiteTerms() {
  const { settings } = useStore()
  return (<Page title="Terms & Conditions"><div className="card space-y-3 text-sm text-ink-700"><p><b>Orders.</b> Table orders are confirmed by a waiter before they reach the kitchen. Website orders are confirmed by {settings.name}.</p><p><b>Payments.</b> Prices include the configured taxes and service charge shown at checkout. Pay First orders are prepared after payment.</p><p><b>Campaigns.</b> Posts must be public, unique and meet the campaign rules. Approval decisions are final.</p><p><b>Bookings.</b> A booking is confirmed only after we reply. Please cancel in advance if plans change.</p><p className="text-xs text-ink-500">Demo text — replace with your legal terms.</p></div></Page>)
}
export function SiteAbout() { const { settings } = useStore(); return <Page title="About us"><p className="text-ink-700">{settings.about}</p></Page> }
export function SiteContact() {
  const { settings } = useStore()
  const toast = useToast()
  const f = useForm({ name: '', email: '', message: '' }, { name: [(v) => required(v, 'Name')], email: [(v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Enter a valid email')], message: [(v) => minLen(v, 10, 'Message')] })
  return (
    <Page title="Contact"><div className="grid gap-4 md:grid-cols-2"><Card className="space-y-1 text-sm"><p>📍 {settings.address}</p><p>📞 {settings.phone}</p><p>✉️ {settings.email}</p><p>🕒 {settings.hours.open} – {settings.hours.close}</p></Card>
      <Card className="space-y-3"><TextField label="Name" value={f.values.name} onChange={f.set('name')} error={f.errors.name} /><TextField label="Email" type="email" value={f.values.email} onChange={f.set('email')} error={f.errors.email} /><TextAreaField label="Message" value={f.values.message} onChange={f.set('message')} error={f.errors.message} />
        <button className="btn-primary w-full" onClick={() => { if (!f.check()) return; f.reset(); toast.success('Message sent. We will reply soon.') }}>Send message</button></Card></div></Page>
  )
}

export function SiteBooking() {
  const { currentCustomer: me, requestBooking, tables } = useStore()
  const toast = useToast()
  const [sent, setSent] = useState('')
  const f = useForm({ date: '', time: '19:00', guests: 2, note: '' }, { date: [(v) => required(v, 'Date'), (v) => (v < today() ? 'Choose today or a future date' : '')], time: [(v) => required(v, 'Time')], guests: [(v) => (Number(v) >= 1 && Number(v) <= 12 ? '' : 'Guests must be between 1 and 12')] })
  if (!me) return <Page title="Book a table"><Card className="text-center"><p className="mb-4 text-ink-700">Please log in to request a table. Your bookings are then available in your account.</p><div className="flex justify-center gap-2"><Link to="/login?from=/site/booking" className="btn-primary">Log in</Link><Link to="/register" className="btn-ghost">Create account</Link></div></Card></Page>
  if (sent) return <Page title="Book a table"><Card className="text-center"><p className="text-4xl" aria-hidden>✅</p><p className="mt-2 font-semibold">Booking request {sent} submitted.</p><p className="text-sm text-ink-500">Track it in your account.</p><Link to="/customer/bookings" className="btn-primary mt-4">View my bookings</Link></Card></Page>
  return (
    <Page title="Book a table"><form className="card space-y-3" noValidate onSubmit={(e) => { e.preventDefault(); if (!f.check()) return; setSent(requestBooking({ customerId: me.id, customer: me.name, ...f.values })); toast.success('Booking request sent') }}>
      <TextField label="Date" type="date" min={today()} value={f.values.date} onChange={f.set('date')} error={f.errors.date} /><TextField label="Time" type="time" value={f.values.time} onChange={f.set('time')} error={f.errors.time} />
      <TextField label="Guests" type="number" min="1" max="12" value={f.values.guests} onChange={f.set('guests')} error={f.errors.guests} hint={`${tables.filter((t) => t.status === 'available').length} tables available right now`} />
      <TextAreaField label="Note (optional)" value={f.values.note} onChange={f.set('note')} /><button className="btn-primary w-full">Request booking</button></form></Page>
  )
}

/* ---------------- auth ---------------- */
function useRedirect() {
  const nav = useNavigate()
  return () => { const from = new URLSearchParams(window.location.search).get('from'); nav(from && from.startsWith('/') ? from : '/customer') }
}
export function LoginPage() {
  const { login } = useStore()
  const go = useRedirect()
  const f = useForm({ email: 'ayesha@example.com', password: 'demo123' }, { email: [(v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Enter a valid email')], password: [(v) => required(v, 'Password')] })
  const [err, setErr] = useState('')
  return (
    <section className="mx-auto max-w-md px-4 py-12"><form className="card space-y-3" noValidate onSubmit={(e) => { e.preventDefault(); if (!f.check()) return; const r = login(f.values.email, f.values.password); r.ok ? go() : setErr(r.error) }}>
      <h1 className="font-display text-2xl font-bold">Log in</h1>
      {err && <p className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700" role="alert">{err}</p>}
      <TextField label="Email" type="email" autoComplete="email" value={f.values.email} onChange={f.set('email')} error={f.errors.email} /><TextField label="Password" type="password" autoComplete="current-password" value={f.values.password} onChange={f.set('password')} error={f.errors.password} />
      <button className="btn-primary w-full py-3">Log in</button>
      <p className="text-center text-sm">New here? <Link to="/register" className="font-semibold text-brand-700 underline">Create an account</Link></p>
      <p className="rounded-lg bg-ink-100 p-3 text-xs text-ink-500">Demo account prefilled: ayesha@example.com / demo123</p></form></section>
  )
}
export function RegisterPage() {
  const { register } = useStore()
  const go = useRedirect()
  const f = useForm({ name: '', email: '', phone: '', password: '', confirm: '' }, { name: [(v) => required(v, 'Name')], email: [(v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Enter a valid email')], phone: [phoneRule], password: [(v) => minLen(v, 6, 'Password')], confirm: [(v, all) => (v === all.password ? '' : 'Passwords do not match')] })
  return (
    <section className="mx-auto max-w-md px-4 py-12"><form className="card space-y-3" noValidate onSubmit={(e) => { e.preventDefault(); if (!f.check()) return; const r = register({ ...f.values, ref: new URLSearchParams(window.location.search).get('ref') }); r.ok ? go() : f.setErrors({ email: r.error }) }}>
      <h1 className="font-display text-2xl font-bold">Create account</h1>
      <TextField label="Full name" value={f.values.name} onChange={f.set('name')} error={f.errors.name} /><TextField label="Email" type="email" value={f.values.email} onChange={f.set('email')} error={f.errors.email} /><TextField label="Phone" value={f.values.phone} onChange={f.set('phone')} error={f.errors.phone} />
      <TextField label="Password" type="password" autoComplete="new-password" value={f.values.password} onChange={f.set('password')} error={f.errors.password} /><TextField label="Confirm password" type="password" autoComplete="new-password" value={f.values.confirm} onChange={f.set('confirm')} error={f.errors.confirm} />
      <button className="btn-primary w-full py-3">Register</button><p className="text-center text-sm">Already registered? <Link to="/login" className="font-semibold text-brand-700 underline">Log in</Link></p></form></section>
  )
}
export { SelectField }
