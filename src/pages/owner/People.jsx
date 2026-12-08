import { useState } from 'react'
import { Badge, Card, DataTable, DefList, Drawer, Modal, SelectField, Tabs, TextField, TextAreaField, money, cx, useConfirm, useToast } from '../../components/ui.jsx'
import { Simple } from '../shared.jsx'
import { useStore } from '../../state/StoreContext.jsx'
import { useForm } from '../../components/useForm.js'
import { permissionLabels } from '../../data/mock.js'
import { required, phone as phoneRule, email as emailRule } from '../../lib/validate.js'
import { addDays, fmtDateTime, today } from '../../lib/util.js'

/* ---------- customers ---------- */
function CustomerForm({ customer, onClose }) {
  const { saveCustomer } = useStore()
  const toast = useToast()
  const f = useForm({ name: customer.name, email: customer.email, phone: customer.phone === '—' ? '' : customer.phone, status: customer.status, notes: customer.notes || '' },
    { name: [(v) => required(v, 'Name')], email: [(v) => (customer.type === 'Registered' ? emailRule(v) : '')], phone: [(v) => (v ? phoneRule(v) : '')] })
  const submit = () => { if (!f.check()) return; const r = saveCustomer({ ...customer, ...f.values, phone: f.values.phone || '—' }); if (!r.ok) { f.setErrors({ email: r.error }); return } toast.success('Customer updated'); onClose() }
  return (
    <Modal open onClose={onClose} title={`Edit ${customer.name}`} footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={submit}>Save</button></>}>
      <div className="grid gap-3">
        <TextField label="Name" value={f.values.name} onChange={f.set('name')} error={f.errors.name} />
        <TextField label="Email (login)" type="email" value={f.values.email} onChange={f.set('email')} error={f.errors.email} />
        <TextField label="Phone" value={f.values.phone} onChange={f.set('phone')} error={f.errors.phone} />
        <SelectField label="Account status" value={f.values.status} onChange={f.set('status')} options={['Active', 'Disabled']} />
        <TextAreaField label="Notes" value={f.values.notes} onChange={f.set('notes')} />
      </div>
    </Modal>
  )
}

export function CustomersPage() {
  const { customers, orders } = useStore()
  const [type, setType] = useState('all')
  const [edit, setEdit] = useState(null)
  const [viewId, setViewId] = useState('')
  const stats = (c) => { const os = orders.filter((o) => o.customerId === c.id && o.status !== 'cancelled'); return { orders: os.length, spent: os.reduce((s, o) => s + o.total, 0) } }
  const rows = customers.filter((c) => type === 'all' || c.type === type).map((c) => ({ ...c, ...stats(c) }))
  const view = rows.find((c) => c.id === viewId)
  const history = view ? orders.filter((o) => o.customerId === view.id).slice(0, 10) : []
  return (
    <Simple title="Customers" subtitle="Registered and guest customers">
      <DataTable rows={rows} searchKeys={['name', 'email', 'phone']} onRowClick={(c) => setViewId(c.id)} initialSort={{ key: 'spent', dir: 'desc' }}
        toolbar={<select className="input w-auto" aria-label="Type" value={type} onChange={(e) => setType(e.target.value)}><option value="all">All types</option><option>Registered</option><option>Guest</option></select>}
        columns={[{ key: 'name', label: 'Name', sortable: true }, { key: 'type', label: 'Type', render: (c) => <Badge>{c.type}</Badge> }, { key: 'phone', label: 'Phone' }, { key: 'orders', label: 'Orders', sortable: true }, { key: 'spent', label: 'Spent', sortable: true, render: (c) => money(c.spent) },
          { key: 'status', label: 'Status', render: (c) => <Badge>{c.status}</Badge> },
          { key: 'act', label: '', render: (c) => <div className="flex gap-2"><button className="btn-ghost btn-sm" onClick={() => setViewId(c.id)}>View</button><button className="btn-ghost btn-sm" onClick={() => setEdit(c)}>Edit</button></div> }]} />
      <Drawer open={!!view} onClose={() => setViewId('')} title={view?.name || ''} footer={view && <button className="btn-primary" onClick={() => { setEdit(view); setViewId('') }}>Edit customer</button>}>
        {view && <div className="space-y-5">
          <DefList items={[['Type', view.type], ['Email', view.email], ['Phone', view.phone], ['Joined', view.joined], ['Status', view.status], ['Addresses', view.addresses.join('; ')], ['Notes', view.notes], ['Orders', view.orders], ['Total spent', money(view.spent)]]} />
          <div><h3 className="mb-2 font-bold">Order history</h3>{history.length === 0 ? <p className="text-sm text-ink-500">No orders yet.</p> : <ul className="divide-y divide-ink-100 text-sm">{history.map((o) => <li key={o.id} className="flex justify-between py-2"><span>{o.id} · {fmtDateTime(o.createdAt)}</span><b>{money(o.total)}</b></li>)}</ul>}</div></div>}
      </Drawer>
      {edit && <CustomerForm customer={edit} onClose={() => setEdit(null)} />}
    </Simple>
  )
}

/* ---------- staff ---------- */
function StaffForm({ member, onClose }) {
  const { saveStaff, branches } = useStore()
  const toast = useToast()
  const f = useForm({ name: member?.name || '', role: member?.role || 'Waiter', phone: member?.phone || '', email: member?.email || '', status: member?.status || 'On shift', branchId: member?.branchId || 'b1' },
    { name: [(v) => required(v, 'Name')], phone: [phoneRule], email: [emailRule] })
  const submit = () => { if (!f.check()) return; const r = saveStaff({ ...member, ...f.values }); if (!r.ok) { f.setErrors({ email: r.error }); return } toast.success(member ? 'Staff updated' : 'Staff added'); onClose() }
  return (
    <Modal open onClose={onClose} title={member ? `Edit ${member.name}` : 'Add staff'} footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={submit}>Save</button></>}>
      <div className="grid gap-3">
        <TextField label="Full name" value={f.values.name} onChange={f.set('name')} error={f.errors.name} />
        <SelectField label="Role" value={f.values.role} onChange={f.set('role')} options={['Waiter', 'Chef']} />
        <TextField label="Phone" value={f.values.phone} onChange={f.set('phone')} error={f.errors.phone} />
        <TextField label="Email" type="email" value={f.values.email} onChange={f.set('email')} error={f.errors.email} />
        <SelectField label="Branch" value={f.values.branchId} onChange={f.set('branchId')} options={branches.map((b) => ({ value: b.id, label: b.name }))} />
        <SelectField label="Status" value={f.values.status} onChange={f.set('status')} options={['On shift', 'Off']} />
      </div>
    </Modal>
  )
}
export function StaffPage() {
  const { staff, branches, orders } = useStore()
  const [edit, setEdit] = useState(null)
  const [viewId, setViewId] = useState('')
  const view = staff.find((s) => s.id === viewId)
  return (
    <Simple title="Staff" subtitle="Directory" actions={<button className="btn-primary" onClick={() => setEdit({})}>+ Add staff</button>}>
      <DataTable rows={staff} searchKeys={['name', 'role', 'phone']} onRowClick={(s) => setViewId(s.id)} empty="No staff yet."
        columns={[{ key: 'name', label: 'Name', sortable: true }, { key: 'role', label: 'Role', sortable: true }, { key: 'phone', label: 'Phone' }, { key: 'branch', label: 'Branch', render: (s) => branches.find((b) => b.id === s.branchId)?.name },
          { key: 'status', label: 'Status', render: (s) => <Badge>{s.status}</Badge> }, { key: 'act', label: '', render: (s) => <button className="btn-ghost btn-sm" onClick={() => setEdit(s)}>Edit</button> }]} />
      <Drawer open={!!view} onClose={() => setViewId('')} title={view?.name || ''} footer={view && <button className="btn-primary" onClick={() => { setEdit(view); setViewId('') }}>Edit staff</button>}>
        {view && <DefList items={[['Role', view.role], ['Status', view.status], ['Phone', view.phone], ['Email', view.email], ['Branch', branches.find((b) => b.id === view.branchId)?.name], ['Orders handled today', orders.filter((o) => o.verifiedAt && o.date === new Date().toISOString().slice(0, 10)).length ? 'See Audit Log' : '—']]} />}
      </Drawer>
      {edit && <StaffForm member={edit.id ? edit : null} onClose={() => setEdit(null)} />}
    </Simple>
  )
}

/* ---------- leave & payroll ---------- */

function LeaveCalendar({ leaves }) {
  const [offset, setOffset] = useState(0)
  const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + offset)
  const y = base.getFullYear(); const m = base.getMonth()
  const first = new Date(y, m, 1).getDay(); const days = new Date(y, m + 1, 0).getDate()
  const key = (d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  const on = (d) => leaves.filter((l) => l.status !== 'Rejected' && l.from <= key(d) && l.to >= key(d))
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
  return (
    <Card className="mt-6"><div className="mb-3 flex items-center justify-between"><h2 className="font-bold">Leave calendar — {base.toLocaleString('en', { month: 'long', year: 'numeric' })}</h2>
      <div className="flex gap-2"><button className="btn-ghost btn-sm" onClick={() => setOffset(offset - 1)} aria-label="Previous month">‹</button><button className="btn-ghost btn-sm" onClick={() => setOffset(0)}>Today</button><button className="btn-ghost btn-sm" onClick={() => setOffset(offset + 1)} aria-label="Next month">›</button></div></div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-ink-500">{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i}>{d}</span>)}</div>
      <div className="mt-1 grid grid-cols-7 gap-1">{cells.map((d, i) => d === null ? <span key={i} /> : (
        <div key={i} className={cx('min-h-[52px] rounded-lg p-1 text-[11px] ring-1 ring-ink-100', key(d) === today() && 'ring-2 ring-brand-500')}><span className="font-semibold">{d}</span>
          {on(d).slice(0, 2).map((l) => <span key={l.id} className={cx('mt-0.5 block truncate rounded px-1', l.status === 'Approved' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800')} title={`${l.staff} (${l.status})`}>{l.staff.split(' ')[0]}</span>)}{on(d).length > 2 && <span className="text-ink-500">+{on(d).length - 2}</span>}</div>))}</div>
      <p className="mt-2 text-xs text-ink-500"><span className="rounded bg-green-100 px-1">Approved</span> <span className="rounded bg-amber-100 px-1">Pending</span></p></Card>
  )
}

export function PayrollPage() {
  const { leaves, setLeaveStatus, staff } = useStore()
  const toast = useToast()
  return (
    <Simple title="Leave & Payroll" subtitle="Approve leave requests">
      <DataTable rows={leaves} searchKeys={['staff', 'reason', 'status']} initialSort={{ key: 'from', dir: 'desc' }} empty="No leave requests."
        columns={[{ key: 'staff', label: 'Staff', sortable: true }, { key: 'from', label: 'From', sortable: true }, { key: 'to', label: 'To' }, { key: 'reason', label: 'Reason' }, { key: 'status', label: 'Status', render: (l) => <Badge>{l.status}</Badge> },
          { key: 'act', label: '', render: (l) => l.status === 'Pending' ? <div className="flex gap-2"><button className="btn-primary btn-sm" onClick={() => { setLeaveStatus(l.id, 'Approved'); toast.success('Leave approved') }}>Approve</button><button className="btn-ghost btn-sm" onClick={() => { setLeaveStatus(l.id, 'Rejected'); toast.info('Leave rejected') }}>Reject</button></div> : <button className="btn-ghost btn-sm" onClick={() => setLeaveStatus(l.id, 'Pending')}>Reopen</button> }]} />
      <LeaveCalendar leaves={leaves} />
      <h2 className="mb-2 mt-6 font-bold">Payroll (demo)</h2>
      <DataTable rows={staff.map((s) => ({ ...s, base: s.role === 'Chef' ? 32000 : 22000, status2: s.status }))} searchKeys={['name']} columns={[{ key: 'name', label: 'Staff' }, { key: 'role', label: 'Role' }, { key: 'base', label: 'Monthly salary', render: (s) => money(s.base) }, { key: 'paid', label: 'Last payment', render: () => 'End of last month' }]} />
    </Simple>
  )
}

/* ---------- bookings ---------- */
export function BookingsPage() {
  const { bookings, tables, setBookingStatus, subscriptions, setSubscriptionStatus } = useStore()
  const [tab, setTab] = useState('bookings')
  const conflict = (b) => b.table && ['Pending', 'Confirmed'].includes(b.status) && bookings.some((x) => x.id !== b.id && x.table === b.table && x.date === b.date && x.time === b.time && x.status === 'Confirmed')
  const toast = useToast()
  const [status, setStatus] = useState('all')
  const [pick, setPick] = useState(null)
  const [table, setTable] = useState('')
  const rows = bookings.filter((b) => status === 'all' || b.status === status)
  const confirmWith = () => { setBookingStatus(pick.id, 'Confirmed', table || pick.table); toast.success(`Booking ${pick.id} confirmed`); setPick(null) }
  return (
    <Simple title="Bookings" subtitle="Table bookings and meal-subscription requests">
      <Tabs tabs={[{ value: 'bookings', label: 'Table bookings' }, { value: 'subs', label: `Meal subscriptions (${subscriptions.filter((s) => s.status === 'Pending').length} pending)` }]} value={tab} onChange={setTab} />
      {tab === 'subs' ? <DataTable rows={subscriptions} empty="No subscription requests." searchKeys={['id', 'customer', 'plan']} initialSort={{ key: 'at', dir: 'desc' }}
        columns={[{ key: 'id', label: 'ID' }, { key: 'customer', label: 'Customer', sortable: true }, { key: 'plan', label: 'Package' }, { key: 'start', label: 'Start', sortable: true }, { key: 'end', label: 'End' }, { key: 'price', label: 'Price', render: (s) => money(s.price) }, { key: 'status', label: 'Status', render: (s) => <Badge>{s.status}</Badge> },
          { key: 'act', label: '', render: (s) => (<div className="flex gap-2">{s.status === 'Pending' && <><button className="btn-primary btn-sm" onClick={() => { setSubscriptionStatus(s.id, 'Active'); toast.success('Subscription activated') }}>Activate</button><button className="btn-ghost btn-sm" onClick={() => { setSubscriptionStatus(s.id, 'Rejected'); toast.success('Subscription rejected') }}>Reject</button></>}{s.status === 'Active' && <button className="btn-ghost btn-sm" onClick={() => { setSubscriptionStatus(s.id, 'Completed'); toast.success('Marked completed') }}>Mark completed</button>}</div>) }]} /> : <>
      <DataTable rows={rows} rowClass={(b) => (conflict(b) ? 'bg-red-50' : '')} searchKeys={['id', 'customer', 'date']} initialSort={{ key: 'date', dir: 'desc' }} empty="No bookings."
        toolbar={<select className="input w-auto" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All statuses</option>{['Pending', 'Confirmed', 'Rejected', 'Cancelled', 'Completed'].map((s) => <option key={s}>{s}</option>)}</select>}
        columns={[{ key: 'id', label: 'ID' }, { key: 'customer', label: 'Customer', sortable: true }, { key: 'date', label: 'Date', sortable: true }, { key: 'time', label: 'Time' }, { key: 'guests', label: 'Guests', sortable: true }, { key: 'table', label: 'Table' },
          { key: 'status', label: 'Status', render: (b) => <span className="inline-flex flex-wrap items-center gap-1"><Badge>{b.status}</Badge>{conflict(b) && <Badge tone="red">Table conflict</Badge>}</span> },
          { key: 'act', label: '', render: (b) => (
            <div className="flex flex-wrap gap-2">
              {b.status === 'Pending' && <><button className="btn-primary btn-sm" onClick={() => { setPick(b); setTable(b.table || tables[0]?.name) }}>Confirm</button><button className="btn-ghost btn-sm" onClick={() => { setBookingStatus(b.id, 'Rejected'); toast.info('Booking rejected') }}>Reject</button></>}
              {b.status === 'Confirmed' && <><button className="btn-ghost btn-sm" onClick={() => { setBookingStatus(b.id, 'Completed'); toast.success('Marked completed') }}>Mark completed</button><button className="btn-ghost btn-sm text-red-600" onClick={() => { setBookingStatus(b.id, 'Cancelled'); toast.success('Booking cancelled') }}>Cancel</button></>}
            </div>) }]} />
      </>}
      <Modal open={!!pick} onClose={() => setPick(null)} title={`Confirm ${pick?.id}`} footer={<><button className="btn-ghost" onClick={() => setPick(null)}>Cancel</button><button className="btn-primary" onClick={confirmWith}>Confirm booking</button></>}>
        {pick && <><p className="mb-3 text-sm">{pick.customer} · {pick.date} {pick.time} · {pick.guests} guests</p>
          <SelectField label="Assign table" value={table} onChange={(e) => setTable(e.target.value)} options={tables.filter((t) => t.seats >= pick.guests).map((t) => ({ value: t.name, label: `${t.name} · ${t.seats} seats` }))} /></>}
      </Modal>
    </Simple>
  )
}

/* ---------- roles & permissions ---------- */
export function RolesPage() {
  const { permissions, savePermissions } = useStore()
  const toast = useToast()
  const [draft, setDraft] = useState(permissions)
  const dirty = JSON.stringify(draft) !== JSON.stringify(permissions)
  const all = Object.keys(permissionLabels)
  const toggle = (role, perm) => setDraft((d) => ({ ...d, [role]: { ...d[role], [perm]: !d[role][perm] } }))
  return (
    <Simple title="Roles & Permissions" subtitle="Owner has full access. Customize what Waiters and Chefs can do." actions={<><button className="btn-ghost" disabled={!dirty} onClick={() => setDraft(permissions)}>Discard</button><button className="btn-primary" disabled={!dirty} onClick={() => { savePermissions(draft); toast.success('Permissions saved') }}>Save changes</button></>}>
      <div className="grid gap-4 md:grid-cols-2">
        {['Waiter', 'Chef'].map((role) => (
          <Card key={role}><h2 className="mb-3 font-bold">{role}</h2>
            {all.map((p) => (
              <label key={p} className="flex min-h-[44px] items-center justify-between gap-3 border-b border-ink-100 text-sm last:border-0">{permissionLabels[p]}
                <input type="checkbox" className="h-5 w-5 accent-brand-600" checked={!!draft[role]?.[p]} onChange={() => toggle(role, p)} aria-label={`${role}: ${permissionLabels[p]}`} /></label>))}</Card>))}
        <Card><h2 className="mb-2 font-bold">Owner</h2><p className="text-sm text-ink-500">Full access to every module, including POS, waiter and chef tasks. Cannot be restricted.</p></Card>
        <Card><h2 className="mb-2 font-bold">Customer</h2><p className="text-sm text-ink-500">Guest QR ordering needs no login. Registered customers manage orders, bookings and campaigns.</p></Card>
      </div>
    </Simple>
  )
}

export function AuditPage() {
  const { notifications, orders } = useStore()
  const rows = [
    ...orders.filter((o) => o.verifiedAt).slice(0, 30).map((o) => ({ id: `v-${o.id}`, at: o.verifiedAt, actor: 'Waiter', kind: 'Order', action: `Verified order ${o.id}` })),
    ...orders.flatMap((o) => o.payments.slice(0, 1).map((p) => ({ id: `p-${p.id}`, at: p.at, actor: 'Cashier', kind: 'Payment', action: `${p.method} payment ${money(p.amount)} on ${o.id}` }))).slice(0, 30),
    ...notifications.filter((n) => n.audience === 'owner').map((n) => ({ id: n.id, at: n.at, actor: 'System', kind: 'Change', action: n.text })),
  ].sort((a, b) => b.at - a.at)
  const [kind, setKind] = useState('all')
  return (
    <Simple title="Audit Log" subtitle="Read-only record of important activity">
      <DataTable rows={rows.filter((r) => kind === 'all' || r.kind === kind)} searchKeys={['actor', 'action']} initialSort={{ key: 'at', dir: 'desc' }}
        toolbar={<select className="input w-auto" aria-label="Type" value={kind} onChange={(e) => setKind(e.target.value)}><option value="all">All activity</option><option>Order</option><option>Payment</option><option>Change</option></select>}
        columns={[{ key: 'at', label: 'Time', sortable: true, render: (r) => fmtDateTime(r.at) }, { key: 'actor', label: 'Actor' }, { key: 'kind', label: 'Type', render: (r) => <Badge tone="gray">{r.kind}</Badge> }, { key: 'action', label: 'Action' }]} />
    </Simple>
  )
}
export { cx, useConfirm }
