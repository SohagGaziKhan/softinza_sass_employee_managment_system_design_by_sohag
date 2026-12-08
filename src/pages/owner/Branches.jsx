import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Badge, Card, DataTable, DefList, Empty, Modal, SelectField, Stat, TextField, money, useToast } from '../../components/ui.jsx'
import { Simple } from '../shared.jsx'
import { useStore } from '../../state/StoreContext.jsx'
import { useForm } from '../../components/useForm.js'
import { required, phone as phoneRule, email as emailRule } from '../../lib/validate.js'

function BranchForm({ branch, onClose }) {
  const { saveBranch } = useStore()
  const toast = useToast()
  const f = useForm({ name: branch?.name || '', address: branch?.address || '', phone: branch?.phone || '', email: branch?.email || '', manager: branch?.manager || '', status: branch?.status || 'Active', hours: branch?.hours || '11:00 – 23:00' },
    { name: [(v) => required(v, 'Branch name')], address: [(v) => required(v, 'Address')], phone: [phoneRule], email: [emailRule] })
  return (
    <Modal open onClose={onClose} wide title={branch ? `Edit ${branch.name}` : 'Add branch'} footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={() => { if (!f.check()) return; saveBranch({ ...branch, ...f.values }); toast.success(branch ? 'Branch updated' : 'Branch added'); onClose() }}>Save branch</button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Branch name" value={f.values.name} onChange={f.set('name')} error={f.errors.name} />
        <SelectField label="Status" value={f.values.status} onChange={f.set('status')} options={['Active', 'Inactive', 'Coming soon']} />
        <TextField className="sm:col-span-2" label="Address" value={f.values.address} onChange={f.set('address')} error={f.errors.address} />
        <TextField label="Phone" value={f.values.phone} onChange={f.set('phone')} error={f.errors.phone} />
        <TextField label="Email" type="email" value={f.values.email} onChange={f.set('email')} error={f.errors.email} />
        <TextField label="Manager" value={f.values.manager} onChange={f.set('manager')} />
        <TextField label="Opening hours" value={f.values.hours} onChange={f.set('hours')} />
      </div>
    </Modal>
  )
}

export function BranchesPage() {
  const { branches, tables, staff, orders } = useStore()
  const nav = useNavigate()
  const [status, setStatus] = useState('all')
  const [edit, setEdit] = useState(null)
  const rows = branches.filter((b) => status === 'all' || b.status === status).map((b) => ({ ...b, tables: tables.filter((t) => t.branchId === b.id).length, staff: staff.filter((s) => s.branchId === b.id).length, orders: orders.filter((o) => o.branchId === b.id).length }))
  return (
    <Simple title="Branches" subtitle="Locations, contact details and status" actions={<button className="btn-primary" onClick={() => setEdit({})}>+ Add branch</button>}>
      <DataTable rows={rows} searchKeys={['name', 'address', 'manager']} onRowClick={(b) => nav(`/owner/branches/${b.id}`)} empty="No branches match."
        toolbar={<select className="input w-auto" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All statuses</option><option>Active</option><option>Inactive</option><option>Coming soon</option></select>}
        columns={[{ key: 'name', label: 'Branch', sortable: true }, { key: 'address', label: 'Address' }, { key: 'manager', label: 'Manager' }, { key: 'tables', label: 'Tables', sortable: true }, { key: 'staff', label: 'Staff', sortable: true }, { key: 'orders', label: 'Orders', sortable: true },
          { key: 'status', label: 'Status', render: (b) => <Badge>{b.status}</Badge> },
          { key: 'act', label: '', render: (b) => <div className="flex gap-2"><Link to={`/owner/branches/${b.id}`} className="btn-ghost btn-sm">Details</Link><button className="btn-ghost btn-sm" onClick={() => setEdit(b)}>Edit</button></div> }]} />
      {edit && <BranchForm branch={edit.id ? edit : null} onClose={() => setEdit(null)} />}
    </Simple>
  )
}

export function BranchDetail() {
  const { id } = useParams()
  const { branches, tables, staff, orders } = useStore()
  const nav = useNavigate()
  const [edit, setEdit] = useState(false)
  const b = branches.find((x) => x.id === id)
  if (!b) return <Empty text="Branch not found." action="Back to branches" onAction={() => nav('/owner/branches')} />
  const os = orders.filter((o) => o.branchId === id && o.status !== 'cancelled')
  return (
    <Simple title={b.name} subtitle={b.address} actions={<><Link to="/owner/branches" className="btn-ghost">← Branches</Link><button className="btn-primary" onClick={() => setEdit(true)}>Edit</button></>}>
      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4"><Stat label="Status" value={b.status} /><Stat label="Tables" value={tables.filter((t) => t.branchId === id).length} /><Stat label="Staff" value={staff.filter((s) => s.branchId === id).length} /><Stat label="Revenue (60 days)" value={money(os.reduce((s, o) => s + o.total, 0))} /></div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card><h2 className="mb-3 font-bold">Contact</h2><DefList items={[['Manager', b.manager], ['Phone', b.phone], ['Email', b.email], ['Hours', b.hours]]} /></Card>
        <Card><h2 className="mb-3 font-bold">Tables</h2>{tables.filter((t) => t.branchId === id).length === 0 ? <p className="text-sm text-ink-500">No tables yet.</p> : <ul className="space-y-1 text-sm">{tables.filter((t) => t.branchId === id).map((t) => <li key={t.id} className="flex justify-between"><span>{t.name} · {t.floor}</span><Badge>{t.status}</Badge></li>)}</ul>}</Card>
        <Card><h2 className="mb-3 font-bold">Staff</h2>{staff.filter((s) => s.branchId === id).length === 0 ? <p className="text-sm text-ink-500">No staff assigned.</p> : <ul className="space-y-1 text-sm">{staff.filter((s) => s.branchId === id).map((s) => <li key={s.id} className="flex justify-between"><span>{s.name} · {s.role}</span><Badge>{s.status}</Badge></li>)}</ul>}</Card>
      </div>
      <h2 className="mb-2 mt-6 font-bold">Recent orders</h2>
      <DataTable rows={os.slice(0, 40)} searchKeys={['id']} pageSize={5} columns={[{ key: 'id', label: 'Order' }, { key: 'date', label: 'Date', sortable: true }, { key: 'source', label: 'Channel' }, { key: 'total', label: 'Total', render: (o) => money(o.total) }]} />
      {edit && <BranchForm branch={b} onClose={() => setEdit(false)} />}
    </Simple>
  )
}
