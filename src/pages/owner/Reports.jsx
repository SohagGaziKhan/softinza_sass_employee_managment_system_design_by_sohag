import { useMemo, useState } from 'react'
import { Badge, BarChart, Card, DataTable, Empty, PageHeader, SelectField, Stat, Tabs, TextField, money, cx, useToast } from '../../components/ui.jsx'
import { useStore } from '../../state/StoreContext.jsx'
import { useDemoLoad } from '../../components/hooks.js'
import { orderReport, pnlReport, presetRange, salesReport, toCsv } from '../../lib/reports.js'
import { downloadText, printNode } from '../../components/print.js'
import { fmtTime, today } from '../../lib/util.js'
import { useRef } from 'react'
import { InventoryReport, PaymentsReport, StaffReport } from './ExtraReports.jsx'

const TYPES = [{ value: 'sales', label: 'Sales report' }, { value: 'orders', label: 'Order report' }, { value: 'pnl', label: 'Profit & Loss' }, { value: 'payments', label: 'Payments' }, { value: 'inventory', label: 'Inventory' }, { value: 'staff', label: 'Staff' }]
const PRESETS = [['today', 'Today'], ['7d', 'Last 7 days'], ['30d', 'Last 30 days'], ['month', 'This month'], ['custom', 'Custom']]

export default function ReportsPage() {
  const { orders, branches } = useStore()
  const toast = useToast()
  const ref = useRef(null)
  const { loading } = useDemoLoad(300)
  const [type, setType] = useState('sales')
  const [preset, setPreset] = useState('30d')
  const [range, setRange] = useState(presetRange('30d', today()))
  const [group, setGroup] = useState('day')
  const [source, setSource] = useState('all')
  const [branch, setBranch] = useState('all')

  const pick = (p) => { setPreset(p); const r = presetRange(p, today()); if (r) setRange(r) }
  const opts = { ...range, group, source, branch }
  const invalid = range.from && range.to && range.from > range.to
  const data = useMemo(() => {
    if (invalid) return null
    return type === 'sales' ? salesReport(orders, opts) : type === 'orders' ? orderReport(orders, opts) : pnlReport(orders, opts)
  }, [orders, type, range, group, source, branch]) // eslint-disable-line react-hooks/exhaustive-deps

  const exportCsv = () => {
    const cols = type === 'orders'
      ? [{ key: 'id', label: 'Order' }, { key: 'date', label: 'Date' }, { key: 'source', label: 'Source' }, { key: 'status', label: 'Status' }, { key: 'payment', label: 'Payment' }, { key: 'total', label: 'Total' }]
      : type === 'sales' ? [{ key: 'label', label: 'Period' }, { key: 'orders', label: 'Orders' }, { key: 'revenue', label: 'Revenue' }, { key: 'tax', label: 'Tax' }, { key: 'service', label: 'Service' }, { key: 'discount', label: 'Discount' }]
        : [{ key: 'label', label: 'Period' }, { key: 'revenue', label: 'Revenue' }, { key: 'cogs', label: 'COGS' }, { key: 'gross', label: 'Gross profit' }, { key: 'expenses', label: 'Expenses' }, { key: 'net', label: 'Net profit' }]
    downloadText(toCsv(data.rows, cols), `${type}-report-${range.from}-to-${range.to}.csv`, 'text/csv')
    toast.success('CSV exported')
  }

  return (
    <>
      <PageHeader title="Reports" subtitle="Filters change every figure, chart and table below">
        <button className="btn-ghost" disabled={!data || data.empty || !['sales', 'orders', 'pnl'].includes(type)} title={['sales', 'orders', 'pnl'].includes(type) ? '' : 'CSV export is available for Sales, Order and P&L reports'} onClick={exportCsv}>Export CSV</button>
        <button className="btn-primary" disabled={!data} onClick={() => printNode(ref.current, 'Report')}>Print</button>
      </PageHeader>
      <Tabs tabs={TYPES} value={type} onChange={setType} />
      <Card className="mb-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <SelectField label="Period" value={preset} onChange={(e) => pick(e.target.value)} options={PRESETS.map(([v, l]) => ({ value: v, label: l }))} />
          <TextField label="From" type="date" value={range.from} max={range.to} onChange={(e) => { setPreset('custom'); setRange({ ...range, from: e.target.value }) }} />
          <TextField label="To" type="date" value={range.to} max={today()} onChange={(e) => { setPreset('custom'); setRange({ ...range, to: e.target.value }) }} />
          <SelectField label="Group by" value={group} onChange={(e) => setGroup(e.target.value)} options={['day', 'week', 'month']} />
          <SelectField label="Channel" value={source} onChange={(e) => setSource(e.target.value)} options={[{ value: 'all', label: 'All channels' }, { value: 'qr', label: 'QR dine-in' }, { value: 'pos', label: 'POS' }, { value: 'online', label: 'Online (website)' }]} />
          <SelectField label="Branch" value={branch} onChange={(e) => setBranch(e.target.value)} options={[{ value: 'all', label: 'All branches' }, ...branches.map((b) => ({ value: b.id, label: b.name }))]} />
        </div>
        {invalid && <p className="mt-3 text-sm font-medium text-red-600" role="alert">The start date must be before the end date.</p>}
      </Card>

      <div ref={ref}>
        <h2 className="mb-3 hidden text-lg font-bold print:block">{TYPES.find((t) => t.value === type).label} · {range.from} → {range.to}</h2>
        {!data ? <Empty text="Fix the date range to see this report." /> : loading ? <Card><p className="py-10 text-center text-sm text-ink-500" role="status">Building report…</p></Card> : data.empty ? <Empty text="No orders match these filters. Try a wider date range or another channel." /> : (
          <>
            {type === 'sales' && <SalesView d={data} />}
            {type === 'orders' && <OrdersView d={data} />}
            {type === 'pnl' && <PnlView d={data} />}
            {type === 'payments' && <PaymentsReport range={range} branch={branch} />}
            {type === 'inventory' && <InventoryReport range={range} />}
            {type === 'staff' && <StaffReport range={range} />}
          </>
        )}
      </div>
    </>
  )
}

function Cards({ items }) { return <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">{items.map(([l, v, t]) => <Stat key={l} label={l} value={v} tone={t} />)}</div> }

function SalesView({ d }) {
  const s = d.summary
  return (
    <>
      <Cards items={[['Revenue', money(s.revenue)], ['Orders', s.orders], ['Avg order value', money(s.aov)], ['Discounts given', money(s.discount)], ['Tax collected', money(s.tax)], ['Service charge', money(s.service)]]} />
      <Card className="mb-4"><h2 className="mb-3 font-bold">Revenue</h2><BarChart data={d.series} /></Card>
      <DataTable rows={d.rows.map((r) => ({ ...r, id: r.key }))} searchKeys={['label']} pageSize={12} initialSort={{ key: 'label', dir: 'desc' }}
        columns={[{ key: 'label', label: 'Period', sortable: true }, { key: 'orders', label: 'Orders', sortable: true }, { key: 'revenue', label: 'Revenue', sortable: true, render: (r) => money(r.revenue) }, { key: 'tax', label: 'Tax', render: (r) => money(r.tax) }, { key: 'service', label: 'Service', render: (r) => money(r.service) }, { key: 'discount', label: 'Discounts', render: (r) => money(r.discount) }]} />
    </>
  )
}

function OrdersView({ d }) {
  const s = d.summary
  return (
    <>
      <Cards items={[['Total orders', s.total], ['Delivered', s.delivered, 'text-emerald-600'], ['Cancelled', s.cancelled, 'text-red-600'], ['Open now', s.open, 'text-amber-600'], ['Avg items / order', s.avgItems]]} />
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2"><h2 className="mb-3 font-bold">Orders over time</h2><BarChart data={d.series} /></Card>
        <Card><h2 className="mb-3 font-bold">By channel</h2><ul className="space-y-2 text-sm">{d.bySource.map((x) => <li key={x.label} className="flex justify-between"><span className="capitalize">{x.label.replace('-', ' ')}</span><b>{x.value}</b></li>)}</ul>
          <h2 className="mb-2 mt-4 font-bold">By payment</h2><ul className="space-y-2 text-sm">{d.byPayment.map((x) => <li key={x.label} className="flex justify-between"><Badge>{x.label}</Badge><b>{x.value}</b></li>)}</ul></Card>
      </div>
      <DataTable rows={d.rows} searchKeys={['id', 'source', 'status']} initialSort={{ key: 'createdAt', dir: 'desc' }}
        columns={[{ key: 'id', label: 'Order', sortable: true }, { key: 'date', label: 'Date', sortable: true, render: (o) => `${o.date} ${fmtTime(o.createdAt)}` }, { key: 'source', label: 'Channel', render: (o) => <Badge tone="gray">{o.source}</Badge> }, { key: 'status', label: 'Status', render: (o) => <Badge>{o.status}</Badge> }, { key: 'payment', label: 'Payment', render: (o) => <Badge>{o.payment}</Badge> }, { key: 'total', label: 'Total', sortable: true, render: (o) => money(o.total) }]} />
    </>
  )
}

function PnlView({ d }) {
  const s = d.summary
  return (
    <>
      <Cards items={[['Revenue (ex-tax)', money(s.revenue)], ['Cost of goods', money(s.cogs)], ['Gross profit', money(s.gross), s.gross >= 0 ? 'text-emerald-600' : 'text-red-600'], ['Operating expenses', money(s.opex)], ['Net profit', money(s.net), s.net >= 0 ? 'text-emerald-600' : 'text-red-600'], ['Net margin', `${s.margin}%`, s.net >= 0 ? 'text-emerald-600' : 'text-red-600']]} />
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2"><h2 className="mb-3 font-bold">Revenue vs net profit</h2><BarChart data={d.series} series={[{ key: 'revenue', label: 'Revenue' }, { key: 'profit', label: 'Net profit' }]} /></Card>
        <Card><h2 className="mb-3 font-bold">Expenses (prorated)</h2><ul className="space-y-2 text-sm">{d.expenses.map((e) => <li key={e.label} className="flex justify-between"><span>{e.label}</span><b>{money(e.amount)}</b></li>)}</ul><p className="mt-3 text-xs text-ink-500">Demo expense figures. Product cost comes from each product's cost price.</p></Card>
      </div>
      <DataTable rows={d.rows.map((r) => ({ ...r, id: r.key }))} searchKeys={['label']} pageSize={12} initialSort={{ key: 'label', dir: 'desc' }}
        columns={[{ key: 'label', label: 'Period', sortable: true }, { key: 'revenue', label: 'Revenue', sortable: true, render: (r) => money(r.revenue) }, { key: 'cogs', label: 'COGS', render: (r) => money(r.cogs) }, { key: 'gross', label: 'Gross', sortable: true, render: (r) => money(r.gross) }, { key: 'expenses', label: 'Expenses', render: (r) => money(r.expenses) },
          { key: 'net', label: 'Net', sortable: true, render: (r) => <b className={cx(r.net >= 0 ? 'text-emerald-700' : 'text-red-700')}>{money(r.net)}</b> }]} />
    </>
  )
}
