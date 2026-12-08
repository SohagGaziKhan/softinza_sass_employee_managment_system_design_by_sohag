import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Badge, Card, DataTable, DefList, Drawer, Empty, Modal, PageHeader, SelectField, Stat, TextAreaField, TextField, CheckField, Tabs, money, cx, useConfirm, useToast } from '../../components/ui.jsx'
import { NotificationsPage, Simple } from '../shared.jsx'
import { BillingPage } from '../staff.jsx'
import { ThemePicker } from '../../components/ThemeSwitcher.jsx'
import { useStore } from '../../state/StoreContext.jsx'
import { useForm } from '../../components/useForm.js'
import { useDemoLoad } from '../../components/hooks.js'
import { required, minLen, phone as phoneRule, email as emailRule, url as urlRule } from '../../lib/validate.js'
import { fmtDateTime, today } from '../../lib/util.js'
import { mealPlans } from '../../data/mock.js'
import { CUSTOMER_SECTIONS } from '../../data/customerNav.js'
import { useTabParam } from '../../components/hooks.js'
import { ReceiptModal } from '../../components/Receipt.jsx'
import PaymentModal from '../../components/PaymentModal.jsx'
import { BillQrModal } from '../../components/TableQR.jsx'

export function CustomerGuard({ children }) {
  const { currentCustomer } = useStore()
  const loc = useLocation()
  if (!currentCustomer) return <Navigate to={`/login?from=${encodeURIComponent(loc.pathname)}`} replace />
  return children
}

export function CustomerDashboard() {
  const { myOrders, bookings, campaigns, submissions, notifications, currentCustomer: me, products, orders, cart, customers } = useStore()
  const { loading } = useDemoLoad(250)
  const popular = (() => { const c = {}; orders.filter((o) => o.status !== 'cancelled').forEach((o) => o.items.forEach((i) => { c[i.productId] = (c[i.productId] || 0) + i.qty })); return Object.entries(c).sort((x, y) => y[1] - x[1]).map(([id]) => products.find((p) => p.id === id)).filter((p) => p?.available).slice(0, 4) })()
  const referred = customers.filter((c) => c.referredBy === me.id).length
  const cartCount = cart.reduce((s, l) => s + l.qty, 0)
  const mineSubs = submissions.filter((s) => s.customerId === me.id)
  const myBookings = bookings.filter((b) => b.customerId === me.id)
  const nots = notifications.filter((n) => n.audience === `customer:${me.id}`)
  const active = myOrders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled')
  const nextBooking = myBookings.filter((b) => ['Pending', 'Confirmed'].includes(b.status) && b.date >= today()).sort((a, b) => (a.date < b.date ? -1 : 1))[0]
  const activeCamps = campaigns.filter((c) => c.status === 'Active')
  if (loading) return <p className="p-8 text-center text-sm text-ink-500" role="status">Loading…</p>
  return (
    <Simple title={`Welcome back, ${me.name.split(' ')[0]}`} subtitle="Your overview">
      <div className="mb-4 grid grid-cols-5 gap-2" role="navigation" aria-label="Quick actions">{[['/customer/menu', '🍔', 'Menu'], ['/customer/orders', '🧾', 'Orders'], ['/customer/bookings', '📅', 'Book'], ['/site/cart', '🛒', cartCount ? `Cart (${cartCount})` : 'Cart'], ['/customer/rewards', '🎁', 'Rewards']].map(([to, ic, l]) => <Link key={to} to={to} className="flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-xl bg-white p-2 text-center text-xs font-semibold shadow-soft ring-1 ring-ink-100 hover:bg-ink-100"><span className="text-xl" aria-hidden>{ic}</span>{l}</Link>)}</div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total orders" value={myOrders.length} /><Stat label="Active orders" value={active.length} tone="text-amber-600" />
        <Stat label="Completed" value={myOrders.filter((o) => o.status === 'delivered').length} tone="text-emerald-600" /><Stat label="Pending payments" value={myOrders.filter((o) => o.payment !== 'paid' && o.status !== 'cancelled').length} tone="text-red-600" />
        <Stat label="Available campaigns" value={activeCamps.length} /><Stat label="My posts" value={mineSubs.length} /><Stat label="Approved posts" value={mineSubs.filter((s) => s.status === 'Approved').length} tone="text-emerald-600" />
        <Stat label="Unread notifications" value={nots.filter((n) => !n.read).length} />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2"><h2 className="mb-3 font-bold">Recent orders</h2>{myOrders.length === 0 ? <Empty text="No orders yet. Browse the menu to place your first order." /> :
          <ul className="divide-y divide-ink-100 text-sm">{myOrders.slice(0, 5).map((o) => <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span><b>{o.id}</b> · {fmtDateTime(o.createdAt)}</span><span className="flex items-center gap-1"><Badge>{o.status}</Badge><Badge>{o.payment}</Badge><b>{money(o.total)}</b></span></li>)}</ul>}</Card>
        <Card><h2 className="mb-3 font-bold">Next booking</h2>{nextBooking ? <DefList items={[['Date', `${nextBooking.date} ${nextBooking.time}`], ['Guests', nextBooking.guests], ['Table', nextBooking.table], ['Status', <Badge key="s">{nextBooking.status}</Badge>]]} /> : <p className="text-sm text-ink-500">No upcoming bookings.</p>}</Card>
        <Card className="lg:col-span-2"><div className="mb-3 flex items-center justify-between"><h2 className="font-bold">Popular right now</h2><Link to="/customer/menu?tab=popular" className="text-xs font-semibold text-brand-700">See all</Link></div>{popular.length === 0 ? <Empty text="Popular dishes will appear once orders come in." /> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{popular.map((p) => <Link key={p.id} to={`/site/product/${p.id}`} className="block overflow-hidden rounded-xl ring-1 ring-ink-100"><img src={p.img} alt={p.name} loading="lazy" className="h-24 w-full object-cover" /><div className="p-2"><p className="truncate text-sm font-semibold">{p.name}</p><p className="text-sm font-bold text-brand-700">{money(p.price)}</p></div></Link>)}</div>}</Card>
        <Card><h2 className="mb-3 font-bold">Rewards</h2><DefList items={[['Discounts earned', mineSubs.filter((s) => s.status === 'Approved').length], ['Awaiting review', mineSubs.filter((s) => s.status === 'Pending').length], ['Referred visitors', referred]]} /><Link to="/customer/rewards" className="btn-ghost btn-sm mt-3 inline-flex">View rewards</Link></Card>
        <Card className="lg:col-span-3"><h2 className="mb-3 font-bold">Offers & campaigns</h2><div className="grid gap-3 md:grid-cols-2">{activeCamps.map((c) => <div key={c.id} className="rounded-xl bg-brand-50 p-4"><p className="text-2xl font-black text-brand-700">{c.discount}% OFF</p><p className="font-semibold">{c.name}</p><p className="text-xs text-ink-500">until {c.end}</p></div>)}</div></Card>
      </div>
    </Simple>
  )
}

export function CustomerOrders() {
  const { myOrders, products, addToCart, cancelOrder, requestBill } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const { loading, error, retry } = useDemoLoad()
  const oTabs = CUSTOMER_SECTIONS.find((s) => s.key === 'orders').tabs.map(([value, label]) => ({ value, label }))
  const [status, setStatus] = useTabParam(oTabs.map((t) => t.value), 'all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [openId, setOpenId] = useState('')
  const [receipt, setReceipt] = useState('')
  const day = (o) => new Date(o.createdAt).toISOString().slice(0, 10)
  const inTab = (o) => ({ all: true, active: !['delivered', 'cancelled'].includes(o.status), pending: o.status === 'new', preparing: ['accepted', 'preparing'].includes(o.kitchen) && o.status !== 'delivered', ready: o.kitchen === 'ready' && o.status !== 'delivered', completed: o.status === 'delivered', cancelled: o.status === 'cancelled' }[status])
  const rows = myOrders.filter((o) => inTab(o) && (!from || day(o) >= from) && (!to || day(o) <= to))
  const reorder = (o) => {
    let n = 0
    o.items.forEach((it) => { if (products.find((p) => p.id === it.productId)?.available) { addToCart({ ...it }); n += 1 } })
    if (!n) return toast.error('None of these items are available right now')
    toast.success(`${n} item(s) added to your cart`); nav('/site/cart')
  }
  const cancel = async (o) => { if (await confirm({ title: `Cancel ${o.id}?`, message: 'The order has not reached the kitchen yet, so it can be cancelled.', confirmLabel: 'Cancel order', danger: true })) { cancelOrder(o.id); toast.success('Order cancelled') } }
  const open = myOrders.find((o) => o.id === openId)
  return (
    <Simple title="Orders" subtitle="Your orders, their kitchen progress and bills" actions={<Link to="/customer/tracking" className="btn-ghost">📍 Track an order</Link>}>
      <Tabs tabs={oTabs} value={status} onChange={setStatus} />
      <DataTable rows={rows} loading={loading} error={error} onRetry={retry} searchKeys={['id', 'source']} initialSort={{ key: 'createdAt', dir: 'desc' }} empty="You have no orders yet." onRowClick={(o) => setOpenId(o.id)}
        toolbar={<><input type="date" className="input w-auto" aria-label="From date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /><input type="date" className="input w-auto" aria-label="To date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />{(from || to) && <button className="btn-ghost btn-sm" onClick={() => { setFrom(''); setTo('') }}>Clear filters</button>}</>}
        columns={[{ key: 'id', label: 'Order', sortable: true }, { key: 'createdAt', label: 'Placed', sortable: true, render: (o) => fmtDateTime(o.createdAt) }, { key: 'source', label: 'Type', render: (o) => <Badge tone="gray">{o.source.replace('web-', '')}</Badge> }, { key: 'total', label: 'Total', sortable: true, render: (o) => money(o.total) },
          { key: 'table', label: 'Table', render: (o) => o.table || '—' }, { key: 'items', label: 'Items', render: (o) => o.items.reduce((s, i) => s + i.qty, 0) }, { key: 'status', label: 'Order', render: (o) => <Badge>{o.status}</Badge> }, { key: 'kitchen', label: 'Kitchen', render: (o) => <Badge tone="gray">{o.kitchen}</Badge> }, { key: 'payment', label: 'Payment', render: (o) => <Badge>{o.payment}</Badge> }, { key: 'act', label: '', render: (o) => <button className="btn-ghost btn-sm" onClick={() => setOpenId(o.id)}>Details</button> }]} />
      <Drawer open={!!open} onClose={() => setOpenId('')} title={open?.id || ''} footer={open && <div className="flex flex-wrap gap-2"><button className="btn-ghost" onClick={() => setReceipt(open.id)}>Receipt</button><button className="btn-primary" onClick={() => reorder(open)}>Reorder</button>{open.status === 'new' && open.kitchen === 'none' && <button className="btn-danger" onClick={() => cancel(open)}>Cancel order</button>}{open.balance > 0 && open.status !== 'cancelled' && <button className="btn-ghost" onClick={() => { requestBill(open.id); toast.success('Your waiter has been notified') }}>Request bill</button>}</div>}>
        {open && <div className="space-y-4 text-sm"><div className="flex gap-2"><Badge>{open.status}</Badge><Badge>{open.kitchen}</Badge><Badge>{open.payment}</Badge></div>
          <ul className="space-y-2">{open.items.map((it, i) => <li key={i} className="rounded-lg bg-ink-100/60 p-3"><div className="flex justify-between"><b>{it.qty}× {it.name}</b><span>{money(it.unit * it.qty)}</span></div>{it.opts.length > 0 && <p className="text-xs text-brand-700">{it.opts.join(' · ')}</p>}</li>)}</ul>
          <DefList items={[['Subtotal', money(open.subtotal)], ['Discount', money(open.discount)], ['Tax', money(open.tax)], ['Service', money(open.service)], ['Total', money(open.total)], ['Paid', money(open.paid)], ['Balance', money(open.balance)]]} /></div>}
      </Drawer>
      <ReceiptModal orderId={receipt} onClose={() => setReceipt('')} />
    </Simple>
  )
}

export function CustomerBilling() {
  const { myOrders, settings } = useStore()
  const pTabs = CUSTOMER_SECTIONS.find((s) => s.key === 'billing').tabs.map(([value, label]) => ({ value, label }))
  const [tab, setTab] = useTabParam(pTabs.map((t) => t.value), 'all')
  const [pstatus, setPstatus] = useState('all')
  const [payId, setPayId] = useState('')
  const [receipt, setReceipt] = useState('')
  const [qr, setQr] = useState('')
  const open = myOrders.filter((o) => o.balance > 0 && o.status !== 'cancelled')
  const history = myOrders.flatMap((o) => o.payments.map((p) => ({ ...p, orderId: o.id, orderPayment: o.payment, ref: p.ref || `TX-${String(p.at).slice(-6)}-${o.id.slice(-4)}`, table: o.table })))
    .filter((p) => (tab === 'online' ? p.method !== 'cash' : tab === 'cash' ? p.method === 'cash' : true) && (pstatus === 'all' || p.orderPayment === pstatus))
  return (
    <Simple title="Billing & Payments" subtitle={`Payment mode: ${settings.payMode === 'first' ? 'Pay First' : 'Pay Later'}`}>
      <Tabs tabs={pTabs} value={tab} onChange={setTab} />
      {tab === 'bills' && <><h2 className="mb-2 font-bold">Bills to pay</h2>
      <DataTable rows={open} empty="You have no unpaid bills." searchKeys={['id']} columns={[{ key: 'id', label: 'Order' }, { key: 'total', label: 'Total', render: (o) => money(o.total) }, { key: 'paid', label: 'Paid', render: (o) => money(o.paid) }, { key: 'balance', label: 'Balance', render: (o) => <b className="text-red-700">{money(o.balance)}</b> }, { key: 'payment', label: 'Status', render: (o) => <Badge>{o.payment}</Badge> },
        { key: 'act', label: '', render: (o) => <div className="flex flex-wrap gap-2"><button className="btn-primary btn-sm" onClick={() => setPayId(o.id)}>Pay / split</button><button className="btn-ghost btn-sm" onClick={() => setQr(o.id)}>Bill QR</button><button className="btn-ghost btn-sm" onClick={() => setReceipt(o.id)}>Receipt</button></div> }]} />
      </>}
      {tab !== 'bills' && <>
      <h2 className="mb-2 font-bold">Payment history</h2>
      <DataTable rows={history} empty="No payments match." toolbar={<select className="input w-auto" aria-label="Payment status" value={pstatus} onChange={(e) => setPstatus(e.target.value)}><option value="all">All order payment statuses</option><option value="paid">Paid</option><option value="partial">Partially paid</option><option value="unpaid">Unpaid</option></select>} searchKeys={['orderId', 'method', 'ref']} initialSort={{ key: 'at', dir: 'desc' }} columns={[{ key: 'at', label: 'Date', sortable: true, render: (p) => fmtDateTime(p.at) }, { key: 'ref', label: 'Reference' }, { key: 'orderId', label: 'Order' }, { key: 'method', label: 'Method', render: (p) => <span className="capitalize">{p.method}</span> }, { key: 'orderPayment', label: 'Order payment', render: (p) => <Badge>{p.orderPayment}</Badge> }, { key: 'amount', label: 'Amount', sortable: true, render: (p) => money(p.amount) },
        { key: 'act', label: '', render: (p) => <button className="btn-ghost btn-sm" onClick={() => setReceipt(p.orderId)}>Receipt</button> }]} />
      </>}
      <p className="mt-3 text-xs text-ink-500">Cash payments are recorded by your waiter at the table or counter.</p>
      {payId && <PaymentModal orderId={payId} onClose={() => setPayId('')} staff={false} />}
      <ReceiptModal orderId={receipt} onClose={() => setReceipt('')} />
      <BillQrModal orderId={qr} onClose={() => setQr('')} />
    </Simple>
  )
}

export function CustomerBookings() {
  const { bookings, requestBooking, setBookingStatus, currentCustomer: me, tables, branches } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const bTabs = CUSTOMER_SECTIONS.find((s) => s.key === 'bookings').tabs.map(([value, label]) => ({ value, label }))
  const [tab, setTab] = useTabParam(bTabs.map((t) => t.value), 'book')
  const [openId, setOpenId] = useState('')
  const f = useForm({ name: me.name, phone: me.phone === '—' ? '' : me.phone, date: '', time: '19:00', guests: 2, occasion: '', seat: 'No preference', table: '', note: '' }, {
    name: [(v) => minLen(v, 2, 'Name')], phone: [phoneRule],
    date: [(v) => required(v, 'Date'), (v) => (v < today() ? 'Choose today or a future date' : '')], time: [(v) => required(v, 'Time')],
    guests: [(v) => (Number(v) >= 1 && Number(v) <= 12 && Number.isInteger(Number(v)) ? '' : 'Guests must be between 1 and 12')],
  })
  const mine = bookings.filter((b) => b.customerId === me.id)
  const upcoming = mine.filter((b) => ['Pending', 'Confirmed'].includes(b.status) && b.date >= today())
  const history = mine.filter((b) => !upcoming.includes(b))
  const taken = (t) => bookings.some((b) => b.table === t.name && b.date === f.values.date && b.time === f.values.time && b.status === 'Confirmed')
  const fits = (t) => t.seats >= Number(f.values.guests || 1)
  const open = mine.find((b) => b.id === openId)
  const cancel = async (b) => { if (await confirm({ title: `Cancel ${b.id}?`, message: `Cancel your booking for ${b.date} at ${b.time}?` })) { setBookingStatus(b.id, 'Cancelled'); toast.success('Booking cancelled'); setOpenId('') } }
  const submit = () => {
    if (!f.check()) return
    const id = requestBooking({ customerId: me.id, customer: f.values.name, ...f.values })
    f.reset(); toast.success(`Booking request ${id} sent — the restaurant will confirm it`); setTab('upcoming')
  }
  const cols = [{ key: 'id', label: 'ID' }, { key: 'date', label: 'Date', sortable: true }, { key: 'time', label: 'Time' }, { key: 'guests', label: 'Guests' }, { key: 'table', label: 'Table', render: (b) => b.table || b.preferredTable || '—' }, { key: 'status', label: 'Status', render: (b) => <Badge>{b.status}</Badge> },
    { key: 'act', label: '', render: (b) => <div className="flex gap-2"><button className="btn-ghost btn-sm" onClick={() => setOpenId(b.id)}>Details</button>{['Pending', 'Confirmed'].includes(b.status) && <button className="btn-ghost btn-sm" onClick={() => cancel(b)}>Cancel</button>}</div> }]
  return (
    <Simple title="Book a Table" subtitle="Request a table and track its status">
      <Tabs tabs={bTabs} value={tab} onChange={setTab} />
      {tab === 'book' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
          <Card className="space-y-3"><h2 className="font-bold">Your details</h2>
            <TextField label="Name" value={f.values.name} onChange={f.set('name')} error={f.errors.name} />
            <TextField label="Phone" type="tel" value={f.values.phone} onChange={f.set('phone')} error={f.errors.phone} />
            <div className="grid grid-cols-2 gap-3"><TextField label="Date" type="date" min={today()} value={f.values.date} onChange={f.set('date')} error={f.errors.date} /><TextField label="Time" type="time" value={f.values.time} onChange={f.set('time')} error={f.errors.time} /></div>
            <TextField label="Guests" type="number" min="1" max="12" value={f.values.guests} onChange={f.set('guests')} error={f.errors.guests} />
            <SelectField label="Occasion" value={f.values.occasion} onChange={f.set('occasion')} options={[{ value: '', label: 'Just dining' }, 'Birthday', 'Anniversary', 'Business meeting', 'Family gathering', 'Date night']} />
            <SelectField label="Seat preference" value={f.values.seat} onChange={f.set('seat')} options={['No preference', 'Indoor', 'Outdoor / rooftop', 'Quiet corner', 'Near window']} />
            <TextAreaField label="Additional notes (optional)" value={f.values.note} onChange={f.set('note')} />
            <button className="btn-primary w-full" onClick={submit}>Send booking request</button></Card>
          <Card><h2 className="font-bold">Choose a table <span className="text-sm font-normal text-ink-500">(optional)</span></h2>
            <p className="mb-3 text-xs text-ink-500">Status shown is the table’s status right now. The restaurant confirms the final table for your date and time.</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{tables.map((t) => {
              const blocked = taken(t); const small = !fits(t); const sel = f.values.table === t.name
              return (<button key={t.id} type="button" disabled={blocked || small} aria-pressed={sel} onClick={() => f.set('table')({ target: { value: sel ? '' : t.name } })}
                className={cx('min-h-[72px] rounded-xl p-3 text-left text-sm ring-1 disabled:opacity-50', sel ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white ring-ink-300 hover:bg-ink-100')}>
                <b>{t.name}</b> · {t.seats} seats<span className="block text-xs opacity-80">{blocked ? 'Booked at this time' : small ? 'Too small for your group' : `${t.floor} · ${t.status} now`}</span></button>)
            })}</div>
            {branches.length > 1 && <p className="mt-3 text-xs text-ink-500">Tables from all branches are listed.</p>}</Card>
        </div>
      ) : <DataTable rows={tab === 'upcoming' ? upcoming : history} empty={tab === 'upcoming' ? 'No upcoming bookings.' : 'No booking history yet.'} searchKeys={['id', 'date', 'status']} initialSort={{ key: 'date', dir: 'desc' }} columns={cols} />}
      <Modal open={!!open} onClose={() => setOpenId('')} title={`Booking ${open?.id || ''}`} footer={open && ['Pending', 'Confirmed'].includes(open.status) ? <button className="btn-danger" onClick={() => cancel(open)}>Cancel booking</button> : <button className="btn-ghost" onClick={() => setOpenId('')}>Close</button>}>
        {open && <DefList items={[['Status', <Badge key="s">{open.status}</Badge>], ['Name', open.customer], ['Phone', open.phone || '—'], ['Date', open.date], ['Time', open.time], ['Guests', open.guests], ['Occasion', open.occasion || '—'], ['Seat preference', open.seat || '—'], ['Preferred table', open.preferredTable || '—'], ['Assigned table', open.table || 'Not assigned yet'], ['Notes', open.note || '—']]} />}
      </Modal>
    </Simple>
  )
}

function SubmitForm({ campaign }) {
  const { submitCampaign, currentCustomer: me } = useStore()
  const toast = useToast()
  const f = useForm({ platform: campaign.platforms[0], link: '', screenshot: '', isPublic: true }, { link: [urlRule], screenshot: [(v) => required(v, 'A screenshot')] })
  return (
    <div className="mt-3 space-y-3 border-t border-ink-100 pt-3">
      <SelectField label="Platform" value={f.values.platform} onChange={f.set('platform')} options={campaign.platforms} />
      <TextField label="Public post link" value={f.values.link} onChange={f.set('link')} error={f.errors.link} placeholder="https://" />
      <div><label className="label mb-1" htmlFor={`shot-${campaign.id}`}>Screenshot</label>
        <input id={`shot-${campaign.id}`} type="file" accept="image/*" className="block w-full text-sm" onChange={(e) => f.set('screenshot')(e.target.files?.[0]?.name || '')} />
        {f.errors.screenshot && <p className="mt-1 text-xs font-medium text-red-600" role="alert">{f.errors.screenshot}</p>}</div>
      <CheckField label="This post is public" checked={f.values.isPublic} onChange={f.set('isPublic')} />
      <button className="btn-primary w-full" onClick={() => { if (!f.check()) return; const r = submitCampaign({ campaignId: campaign.id, customerId: me.id, ...f.values }); if (!r.ok) { f.setErrors({ link: r.error }); toast.error(r.error); return } toast.success('Submitted for review'); f.reset({ platform: campaign.platforms[0], link: '', screenshot: '', isPublic: true }) }}>Submit post</button>
    </div>
  )
}

function Wrapper({ embedded, children, ...p }) { return embedded ? <>{children}</> : <Simple {...p}>{children}</Simple> }

export function CustomerCampaigns({ embedded = false }) {
  const { campaigns, submissions, currentCustomer: me } = useStore()
  const [open, setOpen] = useState('')
  const mine = submissions.filter((s) => s.customerId === me.id)
  return (
    <Wrapper embedded={embedded} title="Campaigns" subtitle="Post on social media, submit your link and screenshot, earn discounts">
      <div className="grid gap-4 md:grid-cols-2">
        {campaigns.map((c) => {
          const sub = mine.filter((s) => s.campaignId === c.id)
          return (
            <Card key={c.id}><div className="flex items-start justify-between gap-2"><div><h2 className="font-bold">{c.name}</h2><p className="text-xs text-ink-500">{c.platforms.join(', ')} · until {c.end}</p></div><span className="text-2xl font-black text-brand-700">{c.discount}%</span></div>
              <p className="mt-2 text-sm text-ink-700">{c.rules}</p>
              {sub.length > 0 && <p className="mt-2 flex flex-wrap items-center gap-1 text-xs">Your submissions: {sub.map((s) => <Badge key={s.id}>{s.status}</Badge>)}</p>}
              {c.status === 'Active' ? <><button className="btn-ghost mt-3 w-full" onClick={() => setOpen(open === c.id ? '' : c.id)} aria-expanded={open === c.id}>{open === c.id ? 'Close' : 'Participate'}</button>{open === c.id && <SubmitForm campaign={c} />}</> : <p className="mt-3"><Badge>{c.status}</Badge></p>}
            </Card>)
        })}
      </div>
    </Wrapper>
  )
}

export function CustomerPosts({ embedded = false }) {
  const { submissions, campaigns, currentCustomer: me, deleteSubmission } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const mine = submissions.filter((s) => s.customerId === me.id).map((s) => ({ ...s, campaign: campaigns.find((c) => c.id === s.campaignId), discount: s.status === 'Approved' ? campaigns.find((c) => c.id === s.campaignId)?.discount : 0 }))
  const earned = mine.filter((s) => s.status === 'Approved').map((s) => s.discount)
  return (
    <Wrapper embedded={embedded} title="My Posts" subtitle="Submission status and earned discounts">
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Submitted" value={mine.length} /><Stat label="Pending" value={mine.filter((s) => s.status === 'Pending').length} tone="text-amber-600" /><Stat label="Approved" value={earned.length} tone="text-emerald-600" /><Stat label="Rejected" value={mine.filter((s) => s.status === 'Rejected').length} tone="text-red-600" /></div>
      <DataTable rows={mine} empty="You haven't submitted any posts yet." searchKeys={['link', 'platform']} initialSort={{ key: 'at', dir: 'desc' }}
        columns={[{ key: 'at', label: 'Submitted', sortable: true, render: (s) => fmtDateTime(s.at) }, { key: 'camp', label: 'Campaign', render: (s) => s.campaign?.name || '—' }, { key: 'platform', label: 'Platform' }, { key: 'link', label: 'Link', render: (s) => <a className="text-brand-700 underline" href={s.link} target="_blank" rel="noreferrer">Open post</a> },
          { key: 'screenshot', label: 'Screenshot' }, { key: 'act', label: '', render: (s) => s.status === 'Pending' ? <button className="btn-ghost btn-sm text-red-600" onClick={async () => { if (await confirm({ title: 'Delete this post?', message: 'Pending submissions can be withdrawn.' })) { deleteSubmission(s.id); toast.success('Post removed') } }}>Delete</button> : null }, { key: 'status', label: 'Status', render: (s) => <Badge>{s.status}</Badge> }, { key: 'discount', label: 'Discount earned', render: (s) => (s.discount ? `${s.discount}%` : s.note || '—') }]} />
    </Wrapper>
  )
}

export function CustomerNotifications() {
  const { currentCustomer: me } = useStore()
  return <NotificationsPage audience={`customer:${me.id}`} />
}

export function CustomerReviews() {
  const { reviews, addReview, editReview, deleteReview, currentCustomer: me } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const blank = { rating: 0, food: 0, service: 0, text: '' }
  const f = useForm(blank, { rating: [(v) => (v >= 1 ? '' : 'Please choose an overall rating')], text: [(v) => minLen(v, 10, 'Your review')] })
  const [editing, setEditing] = useState('')
  const mine = reviews.filter((r) => r.customerId === me.id)
  const stars = (key, label) => (
    <div><p className="label mb-1">{label}</p><div className="flex gap-1" role="radiogroup" aria-label={label}>{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={f.values[key] === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} className={cx('min-h-[40px] min-w-[40px] rounded-lg text-xl ring-1 ring-ink-300', f.values[key] >= n ? 'bg-amber-100' : 'bg-white')} onClick={() => f.set(key)({ target: { value: n } })}>⭐</button>)}</div>
      {key === 'rating' && f.errors.rating && <p className="mt-1 text-xs font-medium text-red-600" role="alert">{f.errors.rating}</p>}</div>)
  const submit = () => {
    if (!f.check()) return
    const v = { rating: f.values.rating, food: f.values.food || f.values.rating, service: f.values.service || f.values.rating, text: f.values.text }
    if (editing) { editReview(editing, v); toast.success('Review updated'); setEditing('') } else { addReview({ customerId: me.id, ...v }); toast.success('Thank you for your feedback!') }
    f.reset()
  }
  const startEdit = (r) => { setEditing(r.id); f.setValues({ rating: r.rating, food: r.food || r.rating, service: r.service || r.rating, text: r.text }) }
  return (
    <Simple title="Reviews & Feedback" subtitle="Tell us about your food and service">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[400px_minmax(0,1fr)]">
        <Card className="space-y-3"><h2 className="font-bold">{editing ? 'Edit your review' : 'Write a review'}</h2>
          {stars('rating', 'Overall rating')}{stars('food', 'Food (optional)')}{stars('service', 'Service (optional)')}
          <TextAreaField label="Your review" rows={4} value={f.values.text} onChange={f.set('text')} error={f.errors.text} />
          <div className="flex gap-2"><button className="btn-primary flex-1" onClick={submit}>{editing ? 'Save changes' : 'Submit review'}</button>{editing && <button className="btn-ghost" onClick={() => { setEditing(''); f.reset() }}>Cancel</button>}</div></Card>
        <div className="space-y-3">{mine.length === 0 ? <Empty text="You haven't written any reviews yet." /> : mine.map((r) => (
          <Card key={r.id}><p>{'⭐'.repeat(r.rating)}</p><p className="text-xs text-ink-500">Food {r.food || r.rating}/5 · Service {r.service || r.rating}/5 · {fmtDateTime(r.at)}</p><p className="mt-1 text-sm">{r.text}</p>
            <div className="mt-3 flex gap-2"><button className="btn-ghost btn-sm" onClick={() => startEdit(r)}>Edit</button><button className="btn-ghost btn-sm text-red-600" onClick={async () => { if (await confirm({ title: 'Delete review?', message: 'This cannot be undone.' })) { deleteReview(r.id); toast.success('Review deleted') } }}>Delete</button></div></Card>))}</div>
      </div>
    </Simple>
  )
}

export function CustomerProfile() {
  const { currentCustomer: me, saveCustomer, changePassword } = useStore()
  const toast = useToast()
  const f = useForm({ name: me.name, email: me.email, phone: me.phone === '—' ? '' : me.phone, addresses: me.addresses || [], newAddress: '' }, { name: [(v) => required(v, 'Name')], email: [emailRule], phone: [phoneRule] })
  const pw = useForm({ current: '', next: '', confirm: '' }, { current: [(v) => required(v, 'Current password')], next: [(v) => minLen(v, 6, 'New password')], confirm: [(v, all) => (v === all.next ? '' : 'Passwords do not match')] })
  const [avatarErr, setAvatarErr] = useState('')
  const save = (patch = {}) => { const r = saveCustomer({ ...me, name: f.values.name, email: f.values.email, phone: f.values.phone, addresses: f.values.addresses, ...patch }); if (!r.ok) { f.setErrors({ email: r.error }); return false } return true }
  const onAvatar = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setAvatarErr('Choose an image file'); return }
    if (file.size > 150000) { setAvatarErr('Image must be under 150 KB'); return }
    const reader = new FileReader()
    reader.onload = () => { setAvatarErr(''); saveCustomer({ ...me, avatar: reader.result }); toast.success('Profile picture updated') }
    reader.readAsDataURL(file)
  }
  return (
    <Simple title="My Profile" subtitle={`Member since ${me.joined}`}>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center gap-4">{me.avatar ? <img src={me.avatar} alt="Profile" className="h-16 w-16 rounded-full object-cover" /> : <span className="grid h-16 w-16 place-items-center rounded-full bg-brand-100 text-2xl font-bold text-brand-800">{me.name[0]}</span>}
            <div><label className="btn-ghost cursor-pointer" htmlFor="avatar">Change picture</label><input id="avatar" type="file" accept="image/*" className="sr-only" onChange={onAvatar} />{avatarErr && <p className="mt-1 text-xs font-medium text-red-600" role="alert">{avatarErr}</p>}</div></div>
          <TextField label="Full name" value={f.values.name} onChange={f.set('name')} error={f.errors.name} />
          <TextField label="Email" type="email" value={f.values.email} onChange={f.set('email')} error={f.errors.email} />
          <TextField label="Phone" value={f.values.phone} onChange={f.set('phone')} error={f.errors.phone} />
          <button className="btn-primary" onClick={() => { if (f.check() && save()) toast.success('Profile saved') }}>Save profile</button>
        </Card>
        <Card className="space-y-3"><h2 className="font-bold">Addresses</h2>
          {f.values.addresses.length === 0 && <p className="text-sm text-ink-500">No saved addresses.</p>}
          <ul className="space-y-2">{f.values.addresses.map((a, i) => <li key={i} className="flex items-center justify-between gap-2 rounded-lg bg-ink-100/60 p-3 text-sm">{a}<button className="text-red-600" aria-label={`Remove address ${a}`} onClick={() => { const next = f.values.addresses.filter((_, k) => k !== i); f.setValues((v) => ({ ...v, addresses: next })); saveCustomer({ ...me, addresses: next }) }}>Remove</button></li>)}</ul>
          <div className="flex gap-2"><input className="input" aria-label="New address" placeholder="Add an address" value={f.values.newAddress} onChange={f.set('newAddress')} /><button className="btn-ghost" onClick={() => { const a = f.values.newAddress.trim(); if (a.length < 5) { toast.error('Enter a complete address'); return } const next = [...f.values.addresses, a]; f.setValues((v) => ({ ...v, addresses: next, newAddress: '' })); saveCustomer({ ...me, addresses: next }); toast.success('Address saved') }}>Add</button></div>
          <h2 className="pt-3 font-bold">Change password</h2>
          <TextField label="Current password" type="password" value={pw.values.current} onChange={pw.set('current')} error={pw.errors.current} />
          <TextField label="New password" type="password" value={pw.values.next} onChange={pw.set('next')} error={pw.errors.next} />
          <TextField label="Confirm new password" type="password" value={pw.values.confirm} onChange={pw.set('confirm')} error={pw.errors.confirm} />
          <button className="btn-primary" onClick={() => { if (!pw.check()) return; const r = changePassword(me.id, pw.values.current, pw.values.next); if (!r.ok) { pw.setErrors({ current: r.error }); return } pw.reset(); toast.success('Password changed') }}>Update password</button>
        </Card>
      </div>
    </Simple>
  )
}

export function CustomerSettings() {
  const { currentCustomer: me, saveCustomer } = useStore()
  const toast = useToast()
  const prefs = { orders: true, promos: true, campaigns: true, ...(me.prefs || {}) }
  const set = (k) => (e) => { saveCustomer({ ...me, prefs: { ...prefs, [k]: e.target.checked } }); toast.success('Preference saved') }
  return (
    <Simple title="Settings" subtitle="Notifications and appearance">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-1"><h2 className="mb-2 font-bold">Notification preferences</h2>
          <CheckField label="Order and payment updates" checked={prefs.orders} onChange={set('orders')} />
          <CheckField label="Promotional offers" checked={prefs.promos} onChange={set('promos')} />
          <CheckField label="Campaign updates" checked={prefs.campaigns} onChange={set('campaigns')} /></Card>
        <Card><h2 className="mb-3 font-bold">Theme</h2><ThemePicker /></Card>
      </div>
    </Simple>
  )
}
export { BillingPage, PageHeader }

export function CustomerSubscriptions() {
  const { subscriptions, requestSubscription, setSubscriptionStatus, currentCustomer: me } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const plans = mealPlans
  const sTabs = CUSTOMER_SECTIONS.find((s) => s.key === 'subscriptions').tabs.map(([value, label]) => ({ value, label }))
  const [tab, setTab] = useTabParam(sTabs.map((t) => t.value), 'packages')
  const f = useForm({ planId: plans[0].id, start: '', end: '', note: '' }, { start: [(v) => required(v, 'Start date')] })
  const plan = plans.find((p) => p.id === f.values.planId)
  const mine = subscriptions.filter((s) => s.customerId === me.id)
  const submit = () => {
    if (!f.check()) return
    const r = requestSubscription({ customerId: me.id, customer: me.name, ...f.values })
    r.ok ? (toast.success(`Request ${r.id} sent — the restaurant will confirm it`), f.reset()) : toast.error(r.error)
  }
  return (
    <Simple title="Meal Subscription" subtitle="Request a daily, weekly, monthly or custom meal package">
      <Tabs tabs={sTabs} value={tab} onChange={setTab} />
      {tab === 'packages' && <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="grid gap-3 sm:grid-cols-2">{plans.map((p) => <button key={p.id} type="button" aria-pressed={f.values.planId === p.id} onClick={() => f.set('planId')({ target: { value: p.id } })} className={cx('rounded-xl p-4 text-left ring-1', f.values.planId === p.id ? 'bg-brand-50 ring-2 ring-brand-500' : 'bg-white ring-ink-300')}><p className="text-xs font-bold uppercase text-ink-500">{p.type} · {p.period}</p><p className="font-bold">{p.name}</p><p className="text-lg font-extrabold text-brand-700">{money(p.price)}{p.period === 'Custom' ? ' / day' : ''}</p><p className="mt-1 text-sm text-ink-500">{p.note}</p></button>)}</div>
        <Card className="space-y-3 self-start"><h2 className="font-bold">Request a package</h2>
          <SelectField label="Package" value={f.values.planId} onChange={f.set('planId')} options={plans.map((p) => ({ value: p.id, label: `${p.name} — ${money(p.price)}${p.period === 'Custom' ? '/day' : ''}` }))} />
          <p className="rounded-lg bg-ink-100 p-3 text-xs text-ink-600">{plan.type} · {plan.period} · {plan.note}</p>
          <TextField label="Start date" type="date" min={today()} value={f.values.start} onChange={f.set('start')} error={f.errors.start} />
          {plan.period === 'Custom' && <TextField label="End date" type="date" min={f.values.start || today()} value={f.values.end} onChange={f.set('end')} />}
          <TextAreaField label="Notes (optional)" rows={2} value={f.values.note} onChange={f.set('note')} />
          <button className="btn-primary w-full" onClick={submit}>Send request</button>
          <p className="text-xs text-ink-500">Demo only: there is no automatic recurring payment. Payment is arranged with the restaurant after confirmation.</p></Card>
      </div>}
      {tab !== 'packages' && <DataTable rows={mine.filter((s) => (tab === 'history' ? ['Completed', 'Cancelled', 'Rejected'].includes(s.status) : !['Completed', 'Cancelled', 'Rejected'].includes(s.status)))} empty={tab === 'history' ? 'No past subscriptions.' : 'No active or pending requests.'} searchKeys={['id', 'plan']} initialSort={{ key: 'at', dir: 'desc' }}
          columns={[{ key: 'id', label: 'ID' }, { key: 'plan', label: 'Package' }, { key: 'start', label: 'Start', sortable: true }, { key: 'end', label: 'End' }, { key: 'price', label: 'Price', render: (s) => money(s.price) }, { key: 'status', label: 'Status', render: (s) => <Badge>{s.status}</Badge> },
            { key: 'act', label: '', render: (s) => ['Pending', 'Active'].includes(s.status) ? <button className="btn-ghost btn-sm" onClick={async () => { if (await confirm({ title: `Cancel ${s.id}?`, message: 'This cancels the subscription request.' })) { setSubscriptionStatus(s.id, 'Cancelled'); toast.success('Subscription cancelled') } }}>Cancel</button> : null }]} />}
    </Simple>
  )
}
