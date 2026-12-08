import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge, BarChart, Card, DataTable, ErrorState, PageHeader, SkeletonCards, Stat, TextAreaField, TextField, SelectField, money, useToast } from '../../components/ui.jsx'
import { Simple } from '../shared.jsx'
import { riders } from '../../data/mock.js'
import KDS from '../../components/KDS.jsx'
import { useStore } from '../../state/StoreContext.jsx'
import { useDemoLoad } from '../../components/hooks.js'
import { useForm } from '../../components/useForm.js'
import { salesReport } from '../../lib/reports.js'
import { addDays, fmtDateTime, today } from '../../lib/util.js'
import { required, minLen } from '../../lib/validate.js'

export function OwnerDashboard() {
  const { orders, tables, inventory, notifications, settings } = useStore()
  const nav = useNavigate()
  const { loading, error, retry } = useDemoLoad(300)
  if (error) return <ErrorState message={error} onRetry={retry} />
  if (loading) return <SkeletonCards count={8} />
  const t = today()
  const todays = orders.filter((o) => o.date === t && o.status !== 'cancelled')
  const week = salesReport(orders, { from: addDays(t, -6), to: t, group: 'day' })
  const low = inventory.filter((i) => i.stock <= i.min)
  const feed = notifications.filter((n) => n.audience === 'owner').slice(0, 6)
  const k = (f) => orders.filter((o) => o.date === t && f(o)).length
  return (
    <>
      <PageHeader title="Overview" subtitle={`${settings.name} · today`}>
        <button className="btn-primary" onClick={() => nav('/owner/pos')}>+ New POS order</button>
        <button className="btn-ghost" onClick={() => nav('/owner/kitchen')}>Kitchen</button>
        <button className="btn-ghost" onClick={() => nav('/owner/reports')}>Reports</button>
      </PageHeader>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Today's sales" value={money(todays.reduce((s, o) => s + o.total, 0))} />
        <Stat label="Revenue (7 days)" value={money(week.summary.revenue)} />
        <Stat label="Total orders today" value={todays.length} />
        <Stat label="Pending verification" value={k((o) => o.status === 'new')} tone="text-amber-600" />
        <Stat label="Completed" value={k((o) => o.status === 'delivered')} tone="text-emerald-600" />
        <Stat label="Occupied tables" value={tables.filter((x) => ['occupied', 'billing'].includes(x.status)).length} />
        <Stat label="Available tables" value={tables.filter((x) => x.status === 'available').length} />
        <Stat label="In kitchen" value={k((o) => ['new', 'accepted', 'preparing'].includes(o.kitchen))} />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2"><h2 className="mb-4 font-bold">Sales — last 7 days</h2><BarChart data={week.series} /></Card>
        <Card><h2 className="mb-3 font-bold">Inventory alerts</h2>
          {low.length === 0 ? <p className="text-sm text-ink-500">Stock levels are healthy.</p> : <ul className="space-y-2 text-sm">{low.map((i) => <li key={i.id} className="flex justify-between"><span>{i.name}</span><Badge tone={i.stock === 0 ? 'red' : 'amber'}>{i.stock} {i.unit}</Badge></li>)}</ul>}</Card>
        <Card className="lg:col-span-2"><h2 className="mb-3 font-bold">Recent orders</h2>
          <ul className="divide-y divide-ink-100 text-sm">{orders.slice(0, 6).map((o) => <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span><b>{o.id}</b> · {o.table} · {fmtDateTime(o.createdAt)}</span><span className="flex gap-1"><Badge>{o.status}</Badge><Badge>{o.payment}</Badge><b>{money(o.total)}</b></span></li>)}</ul></Card>
        <Card><h2 className="mb-3 font-bold">Notifications</h2><ul className="space-y-2 text-sm">{feed.map((n) => <li key={n.id}>• {n.text}</li>)}</ul></Card>
      </div>
    </>
  )
}

export const OwnerKitchen = () => (<><PageHeader title="Kitchen Display" subtitle="Owner can perform all chef actions" /><KDS /></>)

export function AutomationPage() {
  const flows = [['Order workflow', 'Customer → waiter verification → kitchen → delivery'], ['Kitchen notifications', 'Chef is notified when an order is forwarded'], ['Stock alerts', 'Owner is alerted when stock reaches its minimum'],
    ['Table status workflow', 'Customer left → cleaning → available'], ['Customer notifications', 'Order, payment, booking and campaign updates']]
  const { notifications } = useStore()
  return (
    <Simple title="Automation Center" subtitle="Status of existing automations (view only)">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {flows.map(([a, d]) => <Card key={a}><div className="flex items-center justify-between"><span className="font-semibold">{a}</span><Badge tone="green">Running</Badge></div><p className="mt-1 text-sm text-ink-500">{d}</p></Card>)}
      </div>
      <h2 className="mb-2 mt-6 font-bold">Automated task monitor</h2>
      <DataTable rows={notifications.slice(0, 50)} searchKeys={['text', 'audience']} columns={[{ key: 'at', label: 'Time', sortable: true, render: (n) => fmtDateTime(n.at) }, { key: 'audience', label: 'Sent to' }, { key: 'text', label: 'Message' }]} />
    </Simple>
  )
}

const deliveryStatus = (o) => (o.status === 'cancelled' ? 'Cancelled' : o.status === 'delivered' ? (o.source === 'web-delivery' ? 'Delivered' : 'Picked up') : o.kitchen === 'ready' ? (o.source === 'web-delivery' && o.rider ? 'On the way' : 'Ready for pickup') : o.kitchen === 'preparing' || o.kitchen === 'accepted' ? 'Preparing' : o.status === 'verified' ? 'Confirmed' : 'Pending')
export function DeliveryPage() {
  const { orders, verifyAndForward, deliver, assignRider } = useStore()
  const toast = useToast()
  const [ds, setDs] = useState('all')
  const rows = orders.filter((o) => o.source.startsWith('web')).map((o) => ({ ...o, ds: deliveryStatus(o) })).filter((o) => ds === 'all' || o.ds === ds)
  return (
    <Simple title="Delivery & Pickup" subtitle="Website orders">
      <DataTable rows={rows} empty="No delivery or pickup orders." searchKeys={['id', 'source', 'ds']} initialSort={{ key: 'createdAt', dir: 'desc' }}
        toolbar={<select className="input w-auto" aria-label="Delivery status" value={ds} onChange={(e) => setDs(e.target.value)}><option value="all">All statuses</option>{['Pending', 'Confirmed', 'Preparing', 'Ready for pickup', 'On the way', 'Delivered', 'Picked up', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}</select>}
        columns={[{ key: 'id', label: 'Order', sortable: true }, { key: 'source', label: 'Type', render: (o) => <Badge tone="gray">{o.source.replace('web-', '')}</Badge> }, { key: 'createdAt', label: 'Placed', sortable: true, render: (o) => fmtDateTime(o.createdAt) },
          { key: 'ds', label: 'Delivery status', render: (o) => <Badge>{deliveryStatus(o)}</Badge> },
          { key: 'rider', label: 'Rider', render: (o) => o.source === 'web-delivery' && o.status !== 'cancelled' && o.status !== 'delivered' ? <select className="input w-auto py-1 text-xs" aria-label={`Rider for ${o.id}`} value={o.rider || ''} onChange={(e) => { assignRider(o.id, e.target.value); toast.success(e.target.value ? `${e.target.value} assigned` : 'Rider removed') }}><option value="">Unassigned</option>{riders.map((r) => <option key={r}>{r}</option>)}</select> : <span className="text-xs">{o.rider || '—'}</span> }, { key: 'kitchen', label: 'Kitchen', render: (o) => <Badge>{o.kitchen}</Badge> }, { key: 'payment', label: 'Payment', render: (o) => <Badge>{o.payment}</Badge> },
          { key: 'act', label: '', render: (o) => (<div className="flex gap-2">
            {o.status === 'new' && <button className="btn-primary btn-sm" onClick={() => { const r = verifyAndForward(o.id); r.ok ? toast.success('Sent to kitchen') : toast.error(r.error) }}>Confirm</button>}
            {o.kitchen === 'ready' && o.status !== 'delivered' && <button className="btn-primary btn-sm" onClick={() => deliver(o.id)}>{o.source === 'web-delivery' ? 'Mark delivered' : 'Handed over'}</button>}</div>) }]} />
    </Simple>
  )
}

export function SupportPage() {
  const { tickets, submitTicket } = useStore()
  const toast = useToast()
  const f = useForm({ subject: '', priority: 'Medium', message: '' }, { subject: [(v) => minLen(v, 4, 'Subject')], message: [(v) => minLen(v, 10, 'Message')] })
  const submit = () => { if (!f.check()) return; const id = submitTicket(f.values); f.reset(); toast.success(`Request ${id} submitted. We'll reply soon.`) }
  return (
    <Simple title="Help & Support" subtitle="Submit and track requests">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[380px_minmax(0,1fr)]">
        <Card className="space-y-3"><h2 className="font-bold">New request</h2>
          <TextField label="Subject" value={f.values.subject} onChange={f.set('subject')} error={f.errors.subject} />
          <SelectField label="Priority" value={f.values.priority} onChange={f.set('priority')} options={['Low', 'Medium', 'High']} />
          <TextAreaField label="Message" rows={4} value={f.values.message} onChange={f.set('message')} error={f.errors.message} />
          <button className="btn-primary w-full" onClick={submit}>Submit request</button></Card>
        <DataTable rows={tickets} searchKeys={['id', 'subject']} columns={[{ key: 'id', label: 'ID' }, { key: 'subject', label: 'Subject' }, { key: 'priority', label: 'Priority', render: (t) => <Badge>{t.priority}</Badge> }, { key: 'at', label: 'Submitted', render: (t) => fmtDateTime(t.at) }, { key: 'status', label: 'Status', render: (t) => <Badge>{t.status}</Badge> }]} />
      </div>
    </Simple>
  )
}
export { required }
