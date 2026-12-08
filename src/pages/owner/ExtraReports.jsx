import { useMemo } from 'react'
import { Badge, BarChart, Card, DataTable, Empty, Stat, money } from '../../components/ui.jsx'
import { useStore } from '../../state/StoreContext.jsx'
import { daysBetween, fmtDateTime } from '../../lib/util.js'

const dayOf = (ts) => new Date(ts).toISOString().slice(0, 10)
const inRange = (d, r) => (!r.from || d >= r.from) && (!r.to || d <= r.to)

function Cards({ items }) { return <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">{items.map(([l, v, t]) => <Stat key={l} label={l} value={v} tone={t} />)}</div> }

export function PaymentsReport({ range, branch }) {
  const { orders } = useStore()
  const pays = useMemo(() => orders.filter((o) => o.status !== 'cancelled' && (branch === 'all' || o.branchId === branch))
    .flatMap((o) => o.payments.map((p) => ({ ...p, orderId: o.id, day: dayOf(p.at) }))).filter((p) => inRange(p.day, range)), [orders, range, branch])
  const live = orders.filter((o) => o.status !== 'cancelled' && (branch === 'all' || o.branchId === branch) && inRange(o.date || dayOf(o.createdAt), range))
  const unpaid = live.reduce((s, o) => s + Math.max(0, o.balance), 0)
  const partial = live.filter((o) => o.payment === 'partial').length
  const by = {}; pays.forEach((p) => { by[p.method] = (by[p.method] || 0) + p.amount })
  const total = pays.reduce((s, p) => s + p.amount, 0)
  if (!pays.length && !unpaid) return <Empty text="No payments in this period. Try a wider date range." />
  return (
    <>
      <Cards items={[['Collected', money(total)], ['Transactions', pays.length], ['Partially paid orders', partial, 'text-amber-600'], ['Unpaid balance', money(unpaid), unpaid ? 'text-red-600' : undefined]]} />
      <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2"><Card><h2 className="mb-3 font-bold">By method</h2><BarChart data={Object.entries(by).map(([label, value]) => ({ label, value }))} format={money} /></Card>
        <Card><h2 className="mb-2 font-bold">Method breakdown</h2><ul className="space-y-2 text-sm">{Object.entries(by).map(([m, v]) => <li key={m} className="flex justify-between"><span className="capitalize">{m}</span><b>{money(v)} <span className="font-normal text-ink-500">({total ? Math.round((v / total) * 100) : 0}%)</span></b></li>)}</ul>
          <p className="mt-3 text-xs text-ink-500">Refund data is not tracked in this demo, so it is not shown.</p></Card></div>
      <DataTable rows={pays.map((p) => ({ ...p, id: p.id }))} searchKeys={['orderId', 'method']} initialSort={{ key: 'at', dir: 'desc' }} empty="No transactions."
        columns={[{ key: 'at', label: 'Date', sortable: true, render: (p) => fmtDateTime(p.at) }, { key: 'orderId', label: 'Order', sortable: true }, { key: 'method', label: 'Method', render: (p) => <Badge tone="gray">{p.method}</Badge> }, { key: 'amount', label: 'Amount', sortable: true, render: (p) => money(p.amount) }]} />
    </>
  )
}

export function InventoryReport({ range }) {
  const { inventory, movements, shortages } = useStore()
  const mv = movements.filter((m) => inRange(dayOf(m.at), range))
  const sum = (t) => mv.filter((m) => m.type === t).reduce((s, m) => s + m.qty, 0)
  const priced = inventory.filter((i) => i.price != null)
  const value = priced.reduce((s, i) => s + i.stock * i.price, 0)
  const purchases = mv.filter((m) => m.type === 'in' && m.price != null).reduce((s, m) => s + m.qty * m.price, 0)
  const low = inventory.filter((i) => i.stock <= i.min)
  const rows = inventory.map((i) => { const m = mv.filter((x) => x.itemId === i.id); return { ...i, in: m.filter((x) => x.type === 'in').reduce((s, x) => s + x.qty, 0), out: m.filter((x) => x.type === 'out').reduce((s, x) => s + x.qty, 0), moves: m.length, status: i.stock === 0 ? 'Out of stock' : i.stock <= i.min ? 'Low' : 'OK' } })
  return (
    <>
      <Cards items={[['Items', inventory.length], ['Low / out of stock', low.length, low.length ? 'text-red-600' : undefined], ['Stock in (period)', sum('in')], ['Stock used (period)', sum('out')], ['Wastage (period)', sum('waste'), sum('waste') ? 'text-red-600' : undefined], ['Purchases (priced)', money(purchases)], [`Stock value (${priced.length}/${inventory.length} priced)`, priced.length ? money(value) : 'Unavailable']]} />
      <p className="mb-3 text-xs text-ink-500">Stock value only counts items that have a purchase price; items without one are excluded. Open shortage reports: {shortages.filter((s) => s.status === 'Open').length}.</p>
      <DataTable rows={rows} searchKeys={['name', 'supplier']} empty="No inventory items." initialSort={{ key: 'status', dir: 'desc' }}
        columns={[{ key: 'name', label: 'Item', sortable: true }, { key: 'stock', label: 'Stock', sortable: true, render: (i) => `${i.stock} ${i.unit}` }, { key: 'min', label: 'Min' }, { key: 'in', label: 'In', sortable: true }, { key: 'out', label: 'Used', sortable: true }, { key: 'supplier', label: 'Supplier' }, { key: 'status', label: 'Status', sortable: true, render: (i) => <Badge tone={i.status === 'OK' ? 'green' : 'red'}>{i.status}</Badge> }]} />
    </>
  )
}

export function StaffReport({ range }) {
  const { staff, tips, leaves } = useStore()
  const rows = staff.map((s) => {
    const t = tips.filter((x) => x.staff === s.name && inRange(x.date, range))
    const lv = leaves.filter((l) => l.staff === s.name && l.status === 'Approved' && l.to >= (range.from || '0000') && l.from <= (range.to || '9999'))
    return { ...s, cash: t.filter((x) => x.source !== 'Online').reduce((a, x) => a + x.amount, 0), online: t.filter((x) => x.source === 'Online').reduce((a, x) => a + x.amount, 0), leaveDays: lv.reduce((a, l) => a + daysBetween(l.from, l.to) + 1, 0) }
  })
  return (
    <>
      <Cards items={[['Staff', staff.length], ['Total tips', money(rows.reduce((a, r) => a + r.cash + r.online, 0))], ['Leave days (approved)', rows.reduce((a, r) => a + r.leaveDays, 0)], ['Active leave requests', leaves.filter((l) => l.status === 'Pending').length]]} />
      <p className="mb-3 text-xs text-ink-500">Per-staff order handling and attendance are not recorded in this demo data, so only tips and approved leave are reported.</p>
      <DataTable rows={rows} searchKeys={['name', 'role']} empty="No staff." columns={[{ key: 'name', label: 'Staff', sortable: true }, { key: 'role', label: 'Role', sortable: true }, { key: 'cash', label: 'Cash tips', sortable: true, render: (r) => money(r.cash) }, { key: 'online', label: 'Online tips', sortable: true, render: (r) => money(r.online) }, { key: 'leaveDays', label: 'Leave days', sortable: true }]} />
    </>
  )
}
