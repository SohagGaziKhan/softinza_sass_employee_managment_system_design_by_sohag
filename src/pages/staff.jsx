import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge, Card, DataTable, DefList, ErrorState, PageHeader, Stat, SkeletonCards, Tabs, money, cx, useToast } from '../components/ui.jsx'
import { Simple } from './shared.jsx'
import KDS, { ShortageModal, chipClass } from '../components/KDS.jsx'
import PaymentModal from '../components/PaymentModal.jsx'
import { ReceiptModal } from '../components/Receipt.jsx'
import { BillQrModal } from '../components/TableQR.jsx'
import { useStore } from '../state/StoreContext.jsx'
import { useDemoLoad, useNow } from '../components/hooks.js'
import { isDelayed, needsPaymentBeforeKitchen } from '../lib/billing.js'
import { fmtDateTime, fmtTime, minutesAgo, today } from '../lib/util.js'

/* ============================ WAITER ============================ */
export function WaiterDashboard({ waiterName }) {
  const { orders, tables, notifications, settings } = useStore()
  const now = useNow()
  const { loading } = useDemoLoad(250)
  const nav = useNavigate()
  const live = orders.filter((o) => o.date === today())
  const c = (f) => live.filter(f).length
  const mine = tables.filter((t) => t.waiter === waiterName)
  const alerts = notifications.filter((n) => n.audience === 'waiter' && !n.read).slice(0, 6)
  const ready = live.filter((o) => o.kitchen === 'ready' && o.status !== 'delivered')
  const late = live.filter((o) => isDelayed(o, now, settings.order.delayMin))
  if (loading) return <SkeletonCards count={8} />
  return (
    <>
      <PageHeader title="Overview" subtitle={`Your shift at a glance · ${waiterName}`} />
      {ready.length > 0 && (
        <button onClick={() => nav('/waiter/kitchen')} className="mb-4 flex w-full items-center justify-between rounded-xl2 bg-emerald-600 p-4 text-left text-white shadow-soft">
          <span className="text-lg font-bold">🛎️ {ready.length} order{ready.length > 1 ? 's' : ''} ready — tables {ready.map((o) => o.table).join(', ')}</span><span className="btn bg-white text-emerald-700">Deliver</span>
        </button>)}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="My tables" value={mine.length} hint={mine.map((t) => t.name).join(', ')} />
        <Stat label="Available tables" value={tables.filter((t) => t.status === 'available').length} tone="text-emerald-600" />
        <Stat label="Occupied tables" value={tables.filter((t) => ['occupied', 'billing'].includes(t.status)).length} tone="text-red-600" />
        <Stat label="New orders" value={c((o) => o.status === 'new')} tone="text-sky-600" />
        <Stat label="Pending verification" value={c((o) => o.status === 'new' && !needsPaymentBeforeKitchen(o))} tone="text-amber-600" />
        <Stat label="Verified" value={c((o) => o.status === 'verified')} />
        <Stat label="In kitchen" value={c((o) => ['new', 'accepted', 'preparing'].includes(o.kitchen))} />
        <Stat label="Ready" value={c((o) => o.kitchen === 'ready' && o.status !== 'delivered')} tone="text-emerald-600" />
        <Stat label="Completed" value={c((o) => o.status === 'delivered')} />
        <Stat label="Delayed" value={late.length} tone="text-red-600" />
        <Stat label="Waiting for payment" value={c((o) => needsPaymentBeforeKitchen(o) && o.status === 'new')} tone="text-red-600" />
        <Stat label="Unpaid bills" value={c((o) => o.payment !== 'paid' && o.status !== 'cancelled')} tone="text-amber-600" />
      </div>
      <Card className="mt-6"><h2 className="mb-3 font-bold">Alerts</h2>
        {alerts.length === 0 ? <p className="text-sm text-ink-500">No new alerts.</p> : <ul className="space-y-2 text-sm">{alerts.map((n) => <li key={n.id}>• {n.text}</li>)}</ul>}</Card>
    </>
  )
}

// Read-only kitchen view for waiters: they never change chef statuses.
export function WaiterKitchen() {
  const { orders, deliver, settings, can } = useStore()
  const now = useNow()
  const [tab, setTab] = useState('All')
  const list = orders.filter((o) => ['new', 'accepted', 'preparing', 'ready'].includes(o.kitchen) && o.status !== 'cancelled' && o.status !== 'delivered')
    .filter((o) => tab === 'All' || (tab === 'Ready' ? o.kitchen === 'ready' : tab === 'Delayed' ? isDelayed(o, now, settings.order.delayMin) : o.kitchen !== 'ready'))
    .sort((a, b) => (a.kitchen === 'ready' ? -1 : 1) - (b.kitchen === 'ready' ? -1 : 1))
  return (
    <Simple title="Kitchen & Ready Orders" subtitle="View only — chefs control preparation status">
      <Tabs tabs={['All', 'Ready', 'In kitchen', 'Delayed']} value={tab} onChange={setTab} />
      {list.length === 0 && <p className="text-sm text-ink-500">No orders in this view.</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((o) => {
          const late = isDelayed(o, now, settings.order.delayMin)
          return (
            <Card key={o.id} className={cx(o.kitchen === 'ready' && 'ring-2 ring-emerald-400', late && 'ring-2 ring-red-500')}>
              <div className="flex items-center justify-between"><p className="text-3xl font-black">{o.table}</p><div className="flex gap-1">{late && <Badge tone="red">Delayed</Badge>}<Badge>{o.kitchen}</Badge></div></div>
              <p className="text-xs text-ink-500">{o.id} · {fmtTime(o.createdAt)} · {minutesAgo(o.verifiedAt || o.createdAt, now)} min</p>
              <ul className="mt-2 space-y-1 text-sm">{o.items.map((i, k) => (
                <li key={k}><b>{i.qty}× {i.name}</b>{i.opts.length > 0 && <span className="mt-1 flex flex-wrap gap-1">{i.opts.map((x) => <span key={x} className={cx('rounded-full px-2 py-0.5 text-xs font-semibold', chipClass(x))}>{x}</span>)}</span>}{i.note && <span className="block text-xs text-amber-700">📝 {i.note}</span>}</li>))}</ul>
              {o.kitchen === 'ready' && can('Waiter', 'orders.deliver') && <button className="btn-primary mt-3 min-h-[52px] w-full text-base" onClick={() => deliver(o.id)}>Deliver to table {o.table}</button>}
            </Card>
          )
        })}
      </div>
    </Simple>
  )
}

const METHODS = ['cash', 'card', 'bkash']
export function BillingPage({ staff = true }) {
  const { orders, can } = useStore()
  const { loading, error, retry } = useDemoLoad()
  const [tab, setTab] = useState('Unpaid')
  const [payId, setPayId] = useState('')
  const [receiptId, setReceiptId] = useState('')
  const [qrId, setQrId] = useState('')
  const base = orders.filter((o) => o.status !== 'cancelled' && o.date === today())
  const collected = (m) => base.flatMap((o) => o.payments).filter((p) => p.method === m).reduce((s, p) => s + p.amount, 0)
  const outstanding = base.reduce((s, o) => s + o.balance, 0)
  const rows = base.filter((o) => (tab === 'Unpaid' ? o.payment !== 'paid' : tab === 'Pay First' ? o.payFirst && o.payment !== 'paid' : tab === 'Pay Later' ? !o.payFirst && o.payment !== 'paid' : o.payment === 'paid'))
  const canPay = can('Waiter', 'payments.record')
  return (
    <Simple title="Billing & Payment" subtitle="Today's bills · payment breakdown">
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {METHODS.map((m) => <Stat key={m} label={`${m} collected`} value={money(collected(m))} />)}
        <Stat label="Outstanding" value={money(outstanding)} tone="text-red-600" />
        <Stat label="Paid bills" value={base.filter((o) => o.payment === 'paid').length} tone="text-emerald-600" />
      </div>
      <Tabs tabs={['Unpaid', 'Pay First', 'Pay Later', 'Paid']} value={tab} onChange={setTab} />
      {tab === 'Pay First' && <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Pay First orders cannot go to the kitchen until they are fully paid.</p>}
      <DataTable rows={rows} loading={loading} error={error} onRetry={retry} searchKeys={['id', 'table']} empty="No bills in this view." initialSort={{ key: 'balance', dir: 'desc' }}
        columns={[{ key: 'id', label: 'Order', sortable: true }, { key: 'table', label: 'Table', sortable: true },
          { key: 'mode', label: 'Mode', render: (o) => <Badge tone={o.payFirst ? 'amber' : 'gray'}>{o.payFirst ? 'Pay First' : 'Pay Later'}</Badge> },
          { key: 'total', label: 'Total', sortable: true, render: (o) => money(o.total) }, { key: 'paid', label: 'Paid', render: (o) => money(o.paid) },
          { key: 'balance', label: 'Balance', sortable: true, render: (o) => <b className={o.balance ? 'text-red-700' : 'text-emerald-700'}>{money(o.balance)}</b> },
          { key: 'payment', label: 'Status', render: (o) => <Badge>{o.payment}</Badge> },
          { key: 'act', label: '', render: (o) => (
            <div className="flex flex-wrap gap-2">
              {o.balance > 0 && (canPay || !staff) && <button className="btn-primary btn-sm" onClick={() => setPayId(o.id)}>{o.paid > 0 ? 'Pay balance' : 'Pay / split'}</button>}
              <button className="btn-ghost btn-sm" onClick={() => setReceiptId(o.id)}>Receipt</button>
              <button className="btn-ghost btn-sm" onClick={() => setQrId(o.id)}>Bill QR</button>
            </div>) }]} />
      {payId && <PaymentModal orderId={payId} onClose={() => setPayId('')} staff={staff} />}
      <ReceiptModal orderId={receiptId} onClose={() => setReceiptId('')} />
      <BillQrModal orderId={qrId} onClose={() => setQrId('')} />
    </Simple>
  )
}

export function CompletedPage({ kitchen = false }) {
  const { orders } = useStore()
  const { loading, error, retry } = useDemoLoad()
  const [from, setFrom] = useState(today())
  const rows = orders.filter((o) => (kitchen ? o.kitchen === 'completed' : o.status === 'delivered') && (!from || o.date >= from))
    .map((o) => ({ ...o, prep: o.readyAt && o.verifiedAt ? Math.round((o.readyAt - o.verifiedAt) / 60000) : null }))
  return (
    <Simple title="Completed Orders" subtitle={kitchen ? 'Completed kitchen orders' : 'Delivered orders'}>
      <div className="mb-4 flex items-end gap-3"><div><label className="label mb-1" htmlFor="from">Since</label><input id="from" type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <button className="btn-ghost" onClick={() => setFrom('')}>All history</button></div>
      <DataTable rows={rows} loading={loading} error={error} onRetry={retry} searchKeys={['id', 'table']} empty="No completed orders in this range." initialSort={{ key: 'createdAt', dir: 'desc' }}
        columns={[{ key: 'id', label: 'Order', sortable: true }, { key: 'table', label: 'Table' }, { key: 'createdAt', label: 'Time', sortable: true, render: (o) => fmtDateTime(o.createdAt) },
          { key: 'items', label: 'Items', render: (o) => o.items.map((i) => `${i.qty}× ${i.name}`).join(', '), sortValue: (o) => o.items.length },
          ...(kitchen ? [{ key: 'prep', label: 'Prep time', sortable: true, render: (o) => (o.prep ? `${o.prep} min` : '—') }] : [{ key: 'payment', label: 'Payment', render: (o) => <Badge>{o.payment}</Badge> }])]} />
    </Simple>
  )
}

export function TipsPage({ staffName }) {
  const { tips, confirmTip } = useStore()
  const toast = useToast()
  const mine = tips.filter((t) => t.staff === staffName)
  const received = (t) => !t.status || t.status === 'Received'
  const sum = (src) => mine.filter((t) => received(t) && (!src || t.source === src)).reduce((s, t) => s + t.amount, 0)
  return (
    <Simple title="Tips" subtitle="Online and recorded cash tips">
      <div className="mb-4 grid grid-cols-3 gap-3 sm:max-w-xl"><Stat label="Total" value={money(sum())} /><Stat label="Online" value={money(sum('Online'))} /><Stat label="Cash" value={money(sum('Cash'))} /></div>
      <DataTable rows={mine} empty="No tips recorded yet." columns={[{ key: 'date', label: 'Date', sortable: true }, { key: 'source', label: 'Source' }, { key: 'amount', label: 'Amount', sortable: true, render: (t) => money(t.amount) }, { key: 'status', label: 'Status', render: (t) => <Badge tone={received(t) ? 'green' : 'amber'}>{t.status || 'Received'}</Badge> }, { key: 'act', label: '', render: (t) => !received(t) && t.source === 'Cash' ? <button className="btn-primary btn-sm" onClick={() => { confirmTip(t.id); toast.success('Cash tip marked as received') }}>Mark received</button> : null }]} />
    </Simple>
  )
}

export function CustomerService() {
  const { orders, tables } = useStore()
  const occupied = tables.filter((t) => t.status === 'occupied')
  const requests = [{ id: 1, table: 'T2', request: 'Extra napkins' }, { id: 2, table: 'T3', request: 'Allergy: nuts — please confirm with chef' }]
  return (
    <Simple title="Customer Service" subtitle="Active table sessions and special requests">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {occupied.map((t) => {
          const os = orders.filter((o) => o.table === t.name && o.date === today() && o.status !== 'cancelled')
          return (
            <Card key={t.id}><div className="flex justify-between"><h2 className="text-xl font-black">{t.name}</h2><Badge>{t.status}</Badge></div>
              <p className="text-xs text-ink-500">{t.floor} · {t.seats} seats</p>
              <ul className="mt-2 space-y-1 text-sm">{os.map((o) => <li key={o.id} className="flex justify-between"><span>{o.id}</span><span className="flex gap-1"><Badge>{o.status}</Badge><Badge>{o.payment}</Badge></span></li>)}</ul>
              {requests.filter((r) => r.table === t.name).map((r) => <p key={r.id} className="mt-2 rounded bg-amber-50 p-2 text-xs text-amber-800">🙋 {r.request}</p>)}</Card>)
        })}
      </div>
    </Simple>
  )
}

/* ============================ CHEF ============================ */
export function ChefDashboard() {
  const { orders, inventory, settings, notifications } = useStore()
  const now = useNow()
  const { loading } = useDemoLoad(250)
  const today_ = orders.filter((o) => o.date === today() && o.kitchen !== 'none')
  const c = (k) => today_.filter((o) => o.kitchen === k).length
  const pending = c('new') + c('accepted') + c('preparing')
  const late = today_.filter((o) => isDelayed(o, now, settings.order.delayMin)).length
  const alerts = notifications.filter((n) => n.audience === 'chef' && !n.read).slice(0, 5)
  if (loading) return <SkeletonCards count={8} />
  return (
    <>
      <PageHeader title="Kitchen overview" subtitle="Verified orders only" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Today's kitchen orders" value={today_.length} /><Stat label="New" value={c('new')} tone="text-sky-600" />
        <Stat label="Accepted" value={c('accepted')} tone="text-amber-600" /><Stat label="Preparing" value={c('preparing')} tone="text-amber-600" />
        <Stat label="Ready" value={c('ready')} tone="text-emerald-600" /><Stat label="Completed" value={c('completed')} />
        <Stat label="Pending" value={pending} /><Stat label="Delayed" value={late} tone="text-red-600" />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card><h2 className="mb-3 font-bold">Kitchen workload</h2>
          <div className="h-3 overflow-hidden rounded-full bg-ink-100"><div className={cx('h-full rounded-full', pending > 6 ? 'bg-red-500' : pending > 3 ? 'bg-amber-500' : 'bg-emerald-500', pending > 6 ? 'w-full' : pending > 3 ? 'w-2/3' : pending > 0 ? 'w-1/3' : 'w-0')} /></div>
          <p className="mt-2 text-sm text-ink-500">{pending} orders in progress · {pending > 6 ? 'Heavy' : pending > 3 ? 'Moderate' : 'Light'} load</p></Card>
        <Card><h2 className="mb-3 font-bold">Alerts</h2>
          <ul className="space-y-2 text-sm">{alerts.map((n) => <li key={n.id}>• {n.text}</li>)}{inventory.filter((i) => i.stock <= i.min).map((i) => <li key={i.id}>• Low stock: {i.name} ({i.stock} {i.unit})</li>)}</ul></Card>
      </div>
    </>
  )
}

export function ChefKDS({ only, title, subtitle, by }) {
  const [shortage, setShortage] = useState(false)
  return (
    <>
      <PageHeader title={title || 'Kitchen Display'} subtitle={subtitle || 'New → Accepted → Preparing → Ready'}>
        <button className="btn-ghost" onClick={() => setShortage(true)}>⚠️ Report shortage</button>
      </PageHeader>
      <KDS only={only} />
      <ShortageModal open={shortage} onClose={() => setShortage(false)} by={by} />
    </>
  )
}

export function ChefStock({ by }) {
  const { inventory, shortages, products } = useStore()
  const [open, setOpen] = useState(false)
  const unavailable = products.filter((p) => !p.available)
  return (
    <Simple title="Ingredients & Stock" subtitle="View only — report shortages to the owner" actions={<button className="btn-primary" onClick={() => setOpen(true)}>⚠️ Report shortage</button>}>
      <DataTable rows={inventory} searchKeys={['name', 'supplier']} columns={[{ key: 'name', label: 'Ingredient', sortable: true }, { key: 'stock', label: 'Stock', sortable: true, render: (i) => `${i.stock} ${i.unit}` }, { key: 'min', label: 'Minimum' },
        { key: 's', label: 'Level', render: (i) => <Badge tone={i.stock === 0 ? 'red' : i.stock <= i.min ? 'amber' : 'green'}>{i.stock === 0 ? 'Out' : i.stock <= i.min ? 'Low' : 'OK'}</Badge> }]} />
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card><h2 className="mb-3 font-bold">Unavailable products</h2>{unavailable.length === 0 ? <p className="text-sm text-ink-500">Everything is available.</p> : <ul className="space-y-1 text-sm">{unavailable.map((p) => <li key={p.id}>• {p.name}</li>)}</ul>}</Card>
        <Card><h2 className="mb-3 font-bold">Shortage reports</h2>{shortages.length === 0 ? <p className="text-sm text-ink-500">No reports yet.</p> : <ul className="space-y-2 text-sm">{shortages.map((s) => <li key={s.id} className="flex items-center justify-between gap-2"><span>{s.name} · {s.severity}</span><Badge>{s.status}</Badge></li>)}</ul>}</Card>
      </div>
      <ShortageModal open={open} onClose={() => setOpen(false)} by={by} />
    </Simple>
  )
}

export function ChefPerformance() {
  const { orders, settings } = useStore()
  const now = useNow()
  const t = orders.filter((o) => o.date === today() && o.kitchen !== 'none')
  const all = orders.filter((o) => o.readyAt && o.verifiedAt)
  const avg = all.length ? Math.round(all.reduce((s, o) => s + (o.readyAt - o.verifiedAt) / 60000, 0) / all.length) : null
  const recent = [...all].sort((a, b) => b.readyAt - a.readyAt).slice(0, 15).map((o) => ({ ...o, prep: Math.round((o.readyAt - o.verifiedAt) / 60000) }))
  return (
    <Simple title="Kitchen Performance" subtitle="Preparation time is measured from verification to Ready">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Prepared today" value={t.filter((o) => ['ready', 'completed'].includes(o.kitchen)).length} /><Stat label="Avg prep time" value={avg ? `${avg} min` : '—'} hint="all recorded orders" />
        <Stat label="Delayed now" value={orders.filter((o) => isDelayed(o, now, settings.order.delayMin)).length} tone="text-red-600" /><Stat label="Pending" value={t.filter((o) => ['new', 'accepted', 'preparing'].includes(o.kitchen)).length} />
      </div>
      <h2 className="mb-2 mt-6 font-bold">Recent kitchen activity</h2>
      <DataTable rows={recent} searchKeys={['id']} columns={[{ key: 'id', label: 'Order' }, { key: 'readyAt', label: 'Ready at', render: (o) => fmtDateTime(o.readyAt), sortable: true }, { key: 'prep', label: 'Prep time', sortable: true, render: (o) => `${o.prep} min` }, { key: 'items', label: 'Items', render: (o) => o.items.map((i) => `${i.qty}× ${i.name}`).join(', ') }]} />
    </Simple>
  )
}

export function KitchenList({ title, only }) { return <ChefKDS title={title} only={only} by="Chef Karim" subtitle="Verified orders only" /> }
export { DefList, ErrorState }
