import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Badge, Card, DataTable, DefList, Drawer, ErrorState, Modal, PageHeader, SelectField, SkeletonCards, Tabs, TextField, TextAreaField, CheckField, Empty, money, cx, useConfirm, useToast } from '../components/ui.jsx'
import { useStore } from '../state/StoreContext.jsx'
import { useDemoLoad, useNow } from '../components/hooks.js'
import { useForm } from '../components/useForm.js'
import PaymentModal from '../components/PaymentModal.jsx'
import { ReceiptModal } from '../components/Receipt.jsx'
import { BillQrModal, QrSheetModal, TableQrModal } from '../components/TableQR.jsx'
import { isDelayed, needsPaymentBeforeKitchen } from '../lib/billing.js'
import { addDays, fmtDateTime, today } from '../lib/util.js'
import { required, positive, integer, phone, email as emailRule, minLen } from '../lib/validate.js'

export function Simple({ title, subtitle, children, actions }) {
  return (<><PageHeader title={title} subtitle={subtitle}>{actions}</PageHeader>{children}</>)
}

/* ============================ ORDERS ============================ */
const sourceLabel = (s) => s.replace('web-', 'web · ').replace('qr', 'QR dine-in').replace('pos', 'POS')

export function OrdersPage({ mode = 'owner', waiterName }) {
  const { orders, tables, branches: allBranches, verifyAndForward, deliver, cancelOrder, deleteOrder, can, settings } = useStore()
  const role = mode === 'owner' ? 'Owner' : 'Waiter'
  const toast = useToast()
  const confirm = useConfirm()
  const now = useNow()
  const location = useLocation()
  const q0 = new URLSearchParams(location.search).get('q') || ''
  const { loading, error, retry } = useDemoLoad()
  const [tab, setTab] = useState('All')
  const [status, setStatus] = useState('all')
  const [payment, setPayment] = useState('all')
  const [source, setSource] = useState('all')
  const [branchF, setBranchF] = useState('all')
  const [from, setFrom] = useState(mode === 'waiter' ? today() : '')
  const [to, setTo] = useState('')
  const [mine, setMine] = useState(false)
  const [openId, setOpenId] = useState('')
  const [payId, setPayId] = useState('')
  const [receiptId, setReceiptId] = useState('')
  const [qrId, setQrId] = useState('')

  const myTables = new Set(tables.filter((t) => t.waiter === waiterName).map((t) => t.name))
  const verify = (id) => { const r = verifyAndForward(id); r.ok ? toast.success(`${id} verified and sent to kitchen`) : toast.error(r.error) }
  const needs = (o) => (o.status === 'new' ? (needsPaymentBeforeKitchen(o) ? 'payment' : 'verify') : o.kitchen === 'ready' && o.status !== 'delivered' ? 'deliver' : o.status !== 'cancelled' && o.payment !== 'paid' && o.status === 'delivered' ? 'payment' : '')
  const canVerify = can(role, 'orders.verify'); const canDeliver = can(role, 'orders.deliver'); const canPay = can(role, 'payments.record')

  const tabs = ['All', 'Needs verification', 'Needs payment', 'In kitchen', 'Ready to deliver', 'Delivered']
  const rows = orders.filter((o) => {
    if (tab === 'Needs verification' && !(o.status === 'new')) return false
    if (tab === 'Needs payment' && !(o.payment !== 'paid' && o.status !== 'cancelled')) return false
    if (tab === 'In kitchen' && !['new', 'accepted', 'preparing'].includes(o.kitchen)) return false
    if (tab === 'Ready to deliver' && !(o.kitchen === 'ready' && o.status !== 'delivered')) return false
    if (tab === 'Delivered' && o.status !== 'delivered') return false
    if (status !== 'all' && o.status !== status) return false
    if (payment !== 'all' && o.payment !== payment) return false
    if (source !== 'all' && !(source === 'online' ? o.source.startsWith('web') : o.source === source)) return false
    if (from && o.date < from) return false
    if (to && o.date > to) return false
    if (branchF !== 'all' && o.branchId !== branchF) return false
    if (mine && !myTables.has(o.table)) return false
    return true
  }).map((o) => ({ ...o, attention: needs(o), late: isDelayed(o, now, settings.order.delayMin) }))
  const open = orders.find((o) => o.id === openId)

  const columns = [
    { key: 'id', label: 'Order', sortable: true },
    { key: 'createdAt', label: 'Placed', sortable: true, render: (o) => fmtDateTime(o.createdAt) },
    { key: 'table', label: 'Table', sortable: true },
    { key: 'source', label: 'Source', render: (o) => <Badge tone="gray">{sourceLabel(o.source)}</Badge> },
    { key: 'status', label: 'Order', sortable: true, render: (o) => <Badge>{o.status}</Badge> },
    { key: 'kitchen', label: 'Kitchen', render: (o) => <Badge>{o.kitchen}</Badge> },
    { key: 'payment', label: 'Payment', sortable: true, render: (o) => <span className="inline-flex items-center gap-1"><Badge>{o.payment}</Badge>{o.payFirst && <Badge tone="amber">Pay First</Badge>}</span> },
    { key: 'total', label: 'Total', sortable: true, render: (o) => money(o.total) },
    { key: 'attention', label: 'Needs', render: (o) => (o.late ? <Badge tone="red">Delayed</Badge> : o.attention ? <Badge tone={o.attention === 'payment' ? 'red' : 'amber'}>{o.attention}</Badge> : <span className="text-ink-300">—</span>) },
    { key: 'act', label: '', render: (o) => (
      <div className="flex flex-wrap gap-2">
        <button className="btn-ghost btn-sm" onClick={() => setOpenId(o.id)}>Details</button>
        {o.status === 'new' && canVerify && <button className="btn-primary btn-sm" onClick={() => verify(o.id)}>Verify & send</button>}
        {o.kitchen === 'ready' && o.status !== 'delivered' && canDeliver && <button className="btn-primary btn-sm" onClick={() => deliver(o.id)}>Deliver</button>}
      </div>) },
  ]

  return (
    <>
      <PageHeader title={mode === 'owner' ? 'Orders' : 'Order Management'} subtitle="Customer order → waiter verification → kitchen → delivery" />
      {loading ? <SkeletonCards /> : (
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[['Need verification', orders.filter((o) => o.status === 'new' && !needsPaymentBeforeKitchen(o)).length, 'text-amber-600'], ['Waiting for payment (Pay First)', orders.filter((o) => needsPaymentBeforeKitchen(o) && o.status === 'new').length, 'text-red-600'],
            ['Ready to deliver', orders.filter((o) => o.kitchen === 'ready' && o.status !== 'delivered').length, 'text-emerald-600'], ['Delayed', orders.filter((o) => isDelayed(o, now, settings.order.delayMin)).length, 'text-red-600']].map(([l, v, c]) => (
            <Card key={l} className="p-4"><p className="text-xs uppercase text-ink-500">{l}</p><p className={cx('text-2xl font-bold', c)}>{v}</p></Card>))}
        </div>
      )}
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {mode === 'owner' && allBranches.length > 1 && <SelectField label="Branch" value={branchF} onChange={(e) => setBranchF(e.target.value)} options={[{ value: 'all', label: 'All branches' }, ...allBranches.map((b) => ({ value: b.id, label: b.name }))]} />}
        <SelectField label="Order status" value={status} onChange={(e) => setStatus(e.target.value)} options={[{ value: 'all', label: 'All' }, 'new', 'verified', 'delivered', 'cancelled']} />
        <SelectField label="Payment" value={payment} onChange={(e) => setPayment(e.target.value)} options={[{ value: 'all', label: 'All' }, 'unpaid', 'partial', 'paid']} />
        <SelectField label="Source" value={source} onChange={(e) => setSource(e.target.value)} options={[{ value: 'all', label: 'All' }, { value: 'qr', label: 'QR dine-in' }, { value: 'pos', label: 'POS' }, { value: 'online', label: 'Website' }, { value: 'web-pickup', label: 'Pickup' }, { value: 'web-delivery', label: 'Delivery' }]} />
        <TextField label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <TextField label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        <div className="flex items-end gap-2">
          {mode === 'waiter' && <CheckField label="My tables" checked={mine} onChange={(e) => setMine(e.target.checked)} />}
          <button className="btn-ghost btn-sm" onClick={() => { setStatus('all'); setPayment('all'); setSource('all'); setFrom(''); setTo(''); setTab('All'); setMine(false) }}>Reset</button>
        </div>
      </div>
      <DataTable columns={columns} rows={rows} searchKeys={['id', 'table', 'source', 'status', 'payment']} loading={loading} error={error} onRetry={retry}
        initialQuery={q0} searchPlaceholder="Search order, table, source…" initialSort={{ key: 'createdAt', dir: 'desc' }} empty="No orders match these filters."
        rowClass={(o) => (o.late ? 'bg-red-50' : o.attention === 'verify' ? 'bg-amber-50/60' : '')} onRowClick={(o) => setOpenId(o.id)} />

      <Drawer open={!!open} onClose={() => setOpenId('')} title={open ? `${open.id} · Table ${open.table}` : ''}
        footer={open && <>
          {open.status === 'new' && canVerify && <button className="btn-primary" onClick={() => verify(open.id)}>Verify & send to kitchen</button>}
          {open.kitchen === 'ready' && open.status !== 'delivered' && canDeliver && <button className="btn-primary" onClick={() => deliver(open.id)}>Mark delivered</button>}
          {open.balance > 0 && open.status !== 'cancelled' && canPay && <button className="btn-ghost" onClick={() => setPayId(open.id)}>Payment</button>}
          <button className="btn-ghost" onClick={() => setReceiptId(open.id)}>Receipt</button>
          <button className="btn-ghost" onClick={() => setQrId(open.id)}>Bill QR</button>
          {mode === 'owner' && open.status !== 'cancelled' && open.status !== 'delivered' && <button className="btn-ghost" onClick={async () => { if (await confirm({ title: 'Cancel order?', message: `Cancel ${open.id}? It will be removed from the kitchen.`, confirmLabel: 'Cancel order' })) { cancelOrder(open.id); toast.success('Order cancelled') } }}>Cancel order</button>}
          {mode === 'owner' && <button className="btn-danger" onClick={async () => { if (await confirm({ title: 'Delete order?', message: `Permanently delete ${open.id} from the demo data? This cannot be undone.` })) { deleteOrder(open.id); setOpenId(''); toast.success('Order deleted') } }}>Delete</button>}
        </>}>
        {open && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap gap-2"><Badge>{open.status}</Badge><Badge>{open.kitchen}</Badge><Badge>{open.payment}</Badge>{open.payFirst && <Badge tone="amber">Pay First</Badge>}</div>
            {open.payFirst && open.payment !== 'paid' && open.status === 'new' && <p className="rounded-lg bg-amber-50 p-3 text-amber-800">Pay First: this order cannot go to the kitchen until the bill is fully paid.</p>}
            <DefList items={[['Placed', fmtDateTime(open.createdAt)], ['Source', sourceLabel(open.source)], ['Branch', open.branchId]]} />
            <div>
              <h3 className="mb-2 font-bold">Items</h3>
              <ul className="space-y-2">{open.items.map((it, i) => (
                <li key={i} className="rounded-lg bg-ink-100/60 p-3"><div className="flex justify-between"><b>{it.qty}× {it.name}</b><span>{money(it.unit * it.qty)}</span></div>
                  {it.opts.length > 0 && <p className="text-xs text-brand-700">{it.opts.join(' · ')}</p>}{it.note && <p className="text-xs text-amber-700">📝 {it.note}</p>}</li>))}</ul>
            </div>
            <div>
              <h3 className="mb-2 font-bold">Bill</h3>
              <dl className="space-y-1">
                <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(open.subtotal)}</dd></div>
                <div className="flex justify-between"><dt>Discount</dt><dd>−{money(open.discount)}</dd></div>
                <div className="flex justify-between"><dt>Tax</dt><dd>{money(open.tax)}</dd></div>
                <div className="flex justify-between"><dt>Service</dt><dd>{money(open.service)}</dd></div>
                <div className="flex justify-between border-t border-ink-100 pt-1 text-base font-bold"><dt>Total</dt><dd>{money(open.total)}</dd></div>
                <div className="flex justify-between"><dt>Paid</dt><dd>{money(open.paid)}</dd></div>
                <div className="flex justify-between font-semibold"><dt>Balance</dt><dd>{money(open.balance)}</dd></div>
              </dl>
            </div>
            {open.payments.length > 0 && <div><h3 className="mb-2 font-bold">Payments</h3><ul className="space-y-1">{open.payments.map((p) => <li key={p.id} className="flex justify-between"><span className="capitalize">{p.method}{p.shareLabel ? ` · ${p.shareLabel}` : ''}</span><b>{money(p.amount)}</b></li>)}</ul></div>}
          </div>
        )}
      </Drawer>
      {payId && <PaymentModal orderId={payId} onClose={() => setPayId('')} />}
      <ReceiptModal orderId={receiptId} onClose={() => setReceiptId('')} />
      <BillQrModal orderId={qrId} onClose={() => setQrId('')} />
    </>
  )
}

/* ============================ TABLES ============================ */
const tone = { available: 'border-emerald-300 bg-emerald-50', occupied: 'border-red-300 bg-red-50', reserved: 'border-sky-300 bg-sky-50', cleaning: 'border-amber-300 bg-amber-50', billing: 'border-violet-300 bg-violet-50', cleaned: 'border-teal-300 bg-teal-50' }

function TableForm({ table, onClose }) {
  const { saveTable, branches, staff, settings } = useStore()
  const toast = useToast()
  const f = useForm({ name: table?.name || '', floor: table?.floor || 'Ground', seats: table?.seats ?? settings.table.defaultSeats, waiter: table?.waiter || '', branchId: table?.branchId || 'b1' },
    { name: [(v) => required(v, 'Table name')], floor: [(v) => required(v, 'Floor')], seats: [(v) => positive(v, 'Seats'), (v) => integer(v, 'Seats')] })
  const submit = () => {
    if (!f.check()) return
    const r = saveTable({ ...table, ...f.values, name: f.values.name.trim(), seats: Number(f.values.seats) })
    if (!r.ok) { f.setErrors({ name: r.error }); return }
    toast.success(table ? 'Table updated' : 'Table added'); onClose()
  }
  return (
    <Modal open onClose={onClose} title={table ? `Edit table ${table.name}` : 'Add table'} footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={submit}>Save</button></>}>
      <div className="grid gap-3">
        <TextField label="Table name" value={f.values.name} onChange={f.set('name')} error={f.errors.name} />
        <TextField label="Floor" value={f.values.floor} onChange={f.set('floor')} error={f.errors.floor} />
        <TextField label="Seats" type="number" min="1" value={f.values.seats} onChange={f.set('seats')} error={f.errors.seats} />
        <SelectField label="Branch" value={f.values.branchId} onChange={f.set('branchId')} options={branches.map((b) => ({ value: b.id, label: b.name }))} />
        <SelectField label="Assigned waiter" value={f.values.waiter} onChange={f.set('waiter')} options={[{ value: '', label: 'Unassigned' }, ...staff.filter((s) => s.role === 'Waiter').map((s) => s.name)]} />
      </div>
    </Modal>
  )
}


const NOTE_CATS = [['order', /order|ORD-|kitchen|ready|delivered|bill/i], ['booking', /booking|table|subscription/i], ['payment', /pay|paid|refund/i], ['stock', /stock|shortage|ingredient/i], ['staff', /leave|shift/i], ['campaign', /campaign|offer|coupon|review/i]]
export const noteCategory = (text) => (NOTE_CATS.find(([, re]) => re.test(text)) || ['other'])[0]
export function NotificationsPage({ audience }) {
  const { notifications, markRead, markAllRead } = useStore()
  const navigate = useNavigate()
  const [read, setRead] = useState('all')
  const [cat, setCat] = useState('all')
  const all = notifications.filter((n) => n.audience === audience)
  const rows = all.filter((n) => (read === 'all' || (read === 'unread' ? !n.read : n.read)) && (cat === 'all' || noteCategory(n.text) === cat))
  const base = audience.startsWith('customer') ? '/customer' : `/${audience}`
  const target = (t) => { const c = noteCategory(t); return audience.startsWith('customer') ? (c === 'booking' ? '/customer/bookings' : c === 'payment' ? '/customer/billing' : '/customer/orders') : audience === 'owner' ? (c === 'booking' ? '/owner/bookings' : c === 'stock' ? '/owner/inventory' : c === 'staff' ? '/owner/payroll' : c === 'payment' ? '/owner/reports' : '/owner/orders') : audience === 'chef' ? '/chef/kds' : (c === 'payment' ? '/waiter/billing' : '/waiter/orders') }
  return (
    <Simple title="Notifications" subtitle={`${all.filter((n) => !n.read).length} unread of ${all.length}`} actions={<button className="btn-ghost" disabled={!all.some((n) => !n.read)} onClick={() => markAllRead(audience)}>Mark all read</button>}>
      <div className="mb-4 flex flex-wrap gap-3">
        <SelectField className="w-40" aria-label="Read status" value={read} onChange={(e) => setRead(e.target.value)} options={[{ value: 'all', label: 'All' }, { value: 'unread', label: 'Unread' }, { value: 'read', label: 'Read' }]} />
        <SelectField className="w-44" aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)} options={[{ value: 'all', label: 'All categories' }, ...[...NOTE_CATS.map(([c]) => c), 'other'].map((c) => ({ value: c, label: c[0].toUpperCase() + c.slice(1) }))]} />
        {(read !== 'all' || cat !== 'all') && <button className="btn-ghost btn-sm" onClick={() => { setRead('all'); setCat('all') }}>Clear filters</button>}
      </div>
      {rows.length === 0 ? <Empty text={all.length ? 'No notifications match these filters.' : 'No notifications yet.'} /> : (
        <Card className="p-0"><ul className="divide-y divide-ink-100">{rows.map((n) => (
          <li key={n.id} className={cx('flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm', !n.read && 'bg-brand-50')}>
            <div className="min-w-0 flex-1"><p className={cx(!n.read && 'font-semibold')}>{n.text}</p><p className="text-xs text-ink-500"><Badge tone="gray">{noteCategory(n.text)}</Badge> {fmtDateTime(n.at)}</p></div>
            <div className="flex gap-2"><button className="btn-ghost btn-sm" onClick={() => { markRead(n.id); navigate(target(n.text)) }}>Open</button>{!n.read && <button className="btn-ghost btn-sm" onClick={() => markRead(n.id)}>Mark read</button>}</div></li>))}</ul></Card>)}
      <span className="hidden">{base}</span>
    </Simple>
  )
}

function FloorsModal({ onClose }) {
  const { floors, tables, branches, saveFloor, deleteFloor } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const f = useForm({ id: '', name: '', description: '', status: 'Active', branchId: branches[0]?.id || 'b1' }, { name: [(v) => required(v, 'Floor name')] })
  const save = () => { if (!f.check()) return; const r = saveFloor(f.values); r.ok ? (toast.success('Floor saved'), f.reset()) : toast.error(r.error) }
  return (
    <Modal open onClose={onClose} title="Floor management" wide footer={<button className="btn-ghost" onClick={onClose}>Close</button>}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3"><h3 className="font-bold">{f.values.id ? 'Edit floor' : 'Add floor'}</h3>
          <TextField label="Floor name" value={f.values.name} onChange={f.set('name')} error={f.errors.name} />
          <TextField label="Description" value={f.values.description} onChange={f.set('description')} />
          <SelectField label="Branch" value={f.values.branchId} onChange={f.set('branchId')} options={branches.map((b) => ({ value: b.id, label: b.name }))} />
          <SelectField label="Status" value={f.values.status} onChange={f.set('status')} options={['Active', 'Inactive']} />
          <div className="flex gap-2"><button className="btn-primary flex-1" onClick={save}>{f.values.id ? 'Save floor' : 'Add floor'}</button>{f.values.id && <button className="btn-ghost" onClick={() => f.reset()}>Cancel</button>}</div></div>
        <ul className="space-y-2">{floors.length === 0 && <li><Empty text="No floors yet." /></li>}{floors.map((fl) => {
          const count = tables.filter((t) => t.floor === fl.name && t.branchId === fl.branchId).length
          return (<li key={fl.id} className="rounded-lg bg-ink-100/60 p-3 text-sm"><div className="flex items-start justify-between gap-2"><div><b>{fl.name}</b> <Badge tone={fl.status === 'Active' ? 'green' : 'gray'}>{fl.status}</Badge><p className="text-xs text-ink-500">{branches.find((b) => b.id === fl.branchId)?.name} · {count} table{count === 1 ? '' : 's'}</p>{fl.description && <p className="text-xs">{fl.description}</p>}</div>
            <div className="flex gap-1"><button className="btn-ghost btn-sm" onClick={() => f.reset({ ...fl })}>Edit</button><button className="btn-ghost btn-sm text-red-600" onClick={async () => { if (await confirm({ title: `Delete floor ${fl.name}?`, message: 'Floors with tables cannot be deleted.' })) { const r = deleteFloor(fl.id); r.ok ? toast.success('Floor deleted') : toast.error(r.error) } }}>Delete</button></div></div></li>)
        })}</ul>
      </div>
    </Modal>
  )
}

export function TablesPage({ manage = false, waiterName }) {
  const { tables, orders, branches, confirmLeft, setTable, deleteTable, can } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const navigate = useNavigate()
  const base = manage ? '/owner' : '/waiter'
  const [mine, setMine] = useState(false)
  const [branch, setBranch] = useState('all')
  const [edit, setEdit] = useState(null)
  const [qr, setQr] = useState(null)
  const [sheet, setSheet] = useState(false)
  const [floorsOpen, setFloorsOpen] = useState(false)
  const role = manage ? 'Owner' : 'Waiter'
  const canUpdate = can(role, 'tables.update')
  const shown = tables.filter((t) => (!mine || t.waiter === waiterName) && (branch === 'all' || t.branchId === branch))
  const floors = [...new Set(shown.map((t) => `${t.branchId}|${t.floor}`))]
  const sessionOf = (t) => orders.filter((o) => o.table === t.name && o.branchId === t.branchId && o.status !== 'cancelled' && !(o.status === 'delivered' && o.payment === 'paid') && o.date === today())

  return (
    <>
      {floorsOpen && <FloorsModal onClose={() => setFloorsOpen(false)} />}
      <PageHeader title="Tables & Floor" subtitle="Live table status and active sessions">
        {manage && <button className="btn-primary" onClick={() => setEdit({})}>+ Add table</button>}
        {manage && <button className="btn-ghost" onClick={() => setFloorsOpen(true)}>Floors</button>}
        {manage && <button className="btn-ghost" onClick={() => setSheet(true)}>QR codes</button>}
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {!manage && <CheckField label="Assigned to me" checked={mine} onChange={(e) => setMine(e.target.checked)} />}
        {branches.length > 1 && <SelectField className="w-48" value={branch} onChange={(e) => setBranch(e.target.value)} options={[{ value: 'all', label: 'All branches' }, ...branches.map((b) => ({ value: b.id, label: b.name }))]} aria-label="Branch" />}
      </div>
      {shown.length === 0 && <Empty text="No tables match." />}
      {floors.map((key) => {
        const [bid, f] = key.split('|')
        return (
          <section key={key} className="mb-6">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink-500">{f} floor · {branches.find((b) => b.id === bid)?.name}</h2>
            <div className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {shown.filter((t) => t.branchId === bid && t.floor === f).map((t) => {
                const sess = sessionOf(t)
                const due = sess.reduce((s, o) => s + o.balance, 0)
                return (
                  <div key={t.id} className={cx('rounded-xl2 border-2 p-4', tone[t.status])}>
                    <div className="flex items-center justify-between"><p className="text-2xl font-black">{t.name}</p><Badge>{t.status}</Badge></div>
                    <p className="mt-1 text-xs text-ink-500">{t.seats} seats · {t.waiter || 'Unassigned'}</p>
                    {sess.length > 0 && <p className="mt-2 text-xs text-ink-500">Session S-{t.name}-{today().slice(5).replace('-', '')}</p>}
                    {sess.length > 0 && <p className="mt-1 text-sm"><b>{sess.length}</b> active order{sess.length > 1 ? 's' : ''}{due > 0 && <> · due <b className="text-red-700">{money(due)}</b></>}</p>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {sess.length > 0 && <button className="btn-ghost btn-sm" onClick={() => navigate(`${base}/orders?q=${encodeURIComponent(t.name)}`)}>Orders</button>}
                      {t.status === 'occupied' && canUpdate && <button className="btn-primary btn-sm" onClick={() => { confirmLeft(t.id); toast.success(`${t.name}: customer left, marked for cleaning`) }}>Customer left</button>}
                      {t.status === 'occupied' && canUpdate && sess.length > 0 && <button className="btn-ghost btn-sm" onClick={() => { setTable(t.id, 'billing'); toast.success(`${t.name}: billing started`) }}>Start billing</button>}
                      {t.status === 'billing' && canUpdate && <button className="btn-primary btn-sm" disabled={due > 0} title={due > 0 ? 'Settle the balance first' : ''} onClick={() => { confirmLeft(t.id); toast.success(`${t.name}: customer left, marked for cleaning`) }}>Customer left</button>}
                      {t.status === 'cleaning' && canUpdate && <button className="btn-primary btn-sm" onClick={() => setTable(t.id, 'cleaned')}>Mark cleaned</button>}
                      {t.status === 'cleaned' && canUpdate && <button className="btn-primary btn-sm" onClick={() => setTable(t.id, 'available')}>Make available</button>}
                      {t.status === 'available' && canUpdate && <button className="btn-ghost btn-sm" onClick={() => setTable(t.id, 'occupied')}>Seat guests</button>}
                      {t.status === 'reserved' && canUpdate && <button className="btn-ghost btn-sm" onClick={() => setTable(t.id, 'occupied')}>Guests arrived</button>}
                      {manage && <><button className="btn-ghost btn-sm" onClick={() => setQr(t)}>QR</button><button className="btn-ghost btn-sm" onClick={() => setEdit(t)}>Edit</button>
                        <button className="btn-ghost btn-sm text-red-600" onClick={async () => { if (await confirm({ title: 'Delete table?', message: `Delete table ${t.name}?` })) { const r = deleteTable(t.id); r.ok ? toast.success('Table deleted') : toast.error(r.error) } }}>Delete</button></>}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}
      {edit && <TableForm table={edit.id ? edit : null} onClose={() => setEdit(null)} />}
      {qr && <TableQrModal table={qr} onClose={() => setQr(null)} />}
      {sheet && <QrSheetModal tables={shown} onClose={() => setSheet(false)} />}
    </>
  )
}

/* ============================ PROFILE / LEAVE ============================ */
export function ProfilePage({ name, role }) {
  const { staff, saveStaff, theme } = useStore()
  const toast = useToast()
  const me = staff.find((s) => s.name === name)
  const [avatarErr, setAvatarErr] = useState('')
  const onAvatar = (e) => {
    const file = e.target.files?.[0]
    if (!file || !me) return
    if (!file.type.startsWith('image/')) return setAvatarErr('Choose an image file')
    if (file.size > 150000) return setAvatarErr('Image must be under 150 KB')
    const reader = new FileReader()
    reader.onload = () => { setAvatarErr(''); saveStaff({ ...me, avatar: reader.result }); toast.success('Profile photo updated') }
    reader.readAsDataURL(file)
  }
  const f = useForm({ name: me?.name || name, phone: me?.phone || '', email: me?.email || '', newPassword: '' },
    { name: [(v) => required(v, 'Name')], phone: [phone], email: [emailRule], newPassword: [(v) => (v ? minLen(v, 6, 'Password') : '')] })
  const submit = () => {
    if (!f.check()) return
    if (me) { const r = saveStaff({ ...me, name: f.values.name, phone: f.values.phone, email: f.values.email }); if (!r.ok) { f.setErrors({ email: r.error }); return } }
    toast.success('Profile saved'); f.setValues((v) => ({ ...v, newPassword: '' }))
  }
  return (
    <Simple title="Profile & Settings" subtitle={`${role}${me ? ` · ${me.status}` : ''}`}>
      <Card className="max-w-xl space-y-3">
        <div className="flex items-center gap-4">{me?.avatar ? <img src={me.avatar} alt="Profile" className="h-16 w-16 rounded-full object-cover" /> : <span className="grid h-16 w-16 place-items-center rounded-full bg-ink-900 text-xl font-bold text-white">{(me?.name || name)[0]}</span>}
          <div><label className="label" htmlFor="staff-avatar">Profile photo</label><input id="staff-avatar" type="file" accept="image/*" className="text-sm" onChange={onAvatar} />{avatarErr && <p className="text-xs text-red-600" role="alert">{avatarErr}</p>}<p className="text-xs text-ink-500">Max 150 KB. Stored in this browser only.</p></div></div>
        <TextField label="Full name" value={f.values.name} onChange={f.set('name')} error={f.errors.name} />
        <TextField label="Phone" value={f.values.phone} onChange={f.set('phone')} error={f.errors.phone} />
        <TextField label="Email" type="email" value={f.values.email} onChange={f.set('email')} error={f.errors.email} />
        <TextField label="New password" type="password" value={f.values.newPassword} onChange={f.set('newPassword')} error={f.errors.newPassword} hint="Leave blank to keep your current password" />
        <p className="text-xs text-ink-500">Theme: <b className="capitalize">{theme}</b> (change it from the top bar)</p>
        <button className="btn-primary" onClick={submit}>Save changes</button>
      </Card>
    </Simple>
  )
}

export function LeavePage({ staffName }) {
  const { leaves, requestLeave } = useStore()
  const toast = useToast()
  const f = useForm({ from: '', to: '', reason: '' }, {
    from: [(v) => required(v, 'Start date'), (v) => (v < today() ? 'Start date cannot be in the past' : '')],
    to: [(v) => required(v, 'End date'), (v, all) => (v < all.from ? 'End date must be after the start date' : '')],
    reason: [(v) => minLen(v, 3, 'Reason')],
  })
  const mine = leaves.filter((l) => l.staff === staffName)
  return (
    <Simple title="Leave Management" subtitle={staffName}>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Card className="space-y-3">
          <h2 className="font-bold">Request leave</h2>
          <TextField label="From" type="date" min={today()} value={f.values.from} onChange={f.set('from')} error={f.errors.from} />
          <TextField label="To" type="date" min={f.values.from || today()} value={f.values.to} onChange={f.set('to')} error={f.errors.to} />
          <TextAreaField label="Reason" value={f.values.reason} onChange={f.set('reason')} error={f.errors.reason} />
          <button className="btn-primary w-full" onClick={() => { if (!f.check()) return; requestLeave({ staff: staffName, ...f.values }); f.reset(); toast.success('Leave request submitted to the owner') }}>Submit request</button>
        </Card>
        <DataTable rows={mine} empty="No leave requests yet." columns={[{ key: 'from', label: 'From', sortable: true }, { key: 'to', label: 'To' }, { key: 'reason', label: 'Reason' }, { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> }]} />
      </div>
    </Simple>
  )
}
export { addDays }
