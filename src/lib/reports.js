import { addDays, daysBetween, iso } from './util.js'

const live = (o) => o.status !== 'cancelled'

export function filterOrders(orders, { from, to, source = 'all', branch = 'all' }) {
  return orders.filter((o) => {
    if (from && o.date < from) return false
    if (to && o.date > to) return false
    if (source !== 'all' && !(source === 'online' ? o.source.startsWith('web') : o.source === source)) return false
    if (branch !== 'all' && o.branchId !== branch) return false
    return true
  })
}

const weekStart = (d) => {
  const [y, m, day] = d.split('-').map(Number)
  const dt = new Date(y, m - 1, day)
  const back = (dt.getDay() + 6) % 7
  return addDays(d, -back)
}
export const bucketKey = (date, group) => (group === 'month' ? date.slice(0, 7) : group === 'week' ? weekStart(date) : date)
const bucketLabel = (key, group) => (group === 'month' ? key : group === 'week' ? `Wk ${key.slice(5)}` : key.slice(5))

function buckets(list, group, init, add) {
  const map = new Map()
  for (const o of list) {
    const k = bucketKey(o.date, group)
    if (!map.has(k)) map.set(k, init())
    add(map.get(k), o)
  }
  return [...map.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => ({ key: k, label: bucketLabel(k, group), ...v }))
}

export const orderCost = (o) => o.items.reduce((s, i) => s + (i.cost ?? Math.round(i.unit * 0.35)) * i.qty, 0)

export function salesReport(orders, opts) {
  const list = filterOrders(orders, opts).filter(live)
  const rows = buckets(list, opts.group || 'day', () => ({ orders: 0, revenue: 0, tax: 0, service: 0, discount: 0 }), (b, o) => {
    b.orders += 1; b.revenue += o.total; b.tax += o.tax; b.service += o.service; b.discount += o.discount
  })
  const revenue = list.reduce((s, o) => s + o.total, 0)
  return {
    empty: list.length === 0,
    summary: {
      revenue, orders: list.length, aov: list.length ? Math.round(revenue / list.length) : 0,
      tax: list.reduce((s, o) => s + o.tax, 0), service: list.reduce((s, o) => s + o.service, 0), discount: list.reduce((s, o) => s + o.discount, 0),
    },
    series: rows.map((r) => ({ label: r.label, value: r.revenue })),
    rows,
  }
}

export function orderReport(orders, opts) {
  const list = filterOrders(orders, opts)
  const count = (fn) => list.filter(fn).length
  const tally = (keyFn) => {
    const m = {}
    list.forEach((o) => { const k = keyFn(o); m[k] = (m[k] || 0) + 1 })
    return Object.entries(m).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
  }
  const series = buckets(list, opts.group || 'day', () => ({ orders: 0 }), (b) => { b.orders += 1 }).map((r) => ({ label: r.label, value: r.orders }))
  return {
    empty: list.length === 0,
    summary: {
      total: list.length, delivered: count((o) => o.status === 'delivered'), cancelled: count((o) => o.status === 'cancelled'),
      open: count((o) => o.status === 'new' || o.status === 'verified'),
      avgItems: list.length ? (list.reduce((s, o) => s + o.items.reduce((a, i) => a + i.qty, 0), 0) / list.length).toFixed(1) : '0.0',
    },
    series, bySource: tally((o) => o.source), byStatus: tally((o) => o.status), byPayment: tally((o) => o.payment),
    rows: [...list].sort((a, b) => b.createdAt - a.createdAt),
  }
}

export const FIXED_MONTHLY_EXPENSES = [
  { label: 'Rent', amount: 80000 }, { label: 'Staff salaries', amount: 150000 },
  { label: 'Utilities', amount: 20000 }, { label: 'Marketing', amount: 15000 },
]

export function pnlReport(orders, opts) {
  const list = filterOrders(orders, opts).filter(live)
  const days = opts.from && opts.to ? Math.max(1, daysBetween(opts.from, opts.to) + 1) : 30
  const expenses = FIXED_MONTHLY_EXPENSES.map((e) => ({ label: e.label, amount: Math.round((e.amount / 30) * days) }))
  const revenue = list.reduce((s, o) => s + (o.total - o.tax), 0) // tax is passed through, not income
  const cogs = list.reduce((s, o) => s + orderCost(o), 0)
  const opex = expenses.reduce((s, e) => s + e.amount, 0)
  const gross = revenue - cogs
  const net = gross - opex
  const dailyOpex = opex / days
  const rows = buckets(list, opts.group || 'day', () => ({ revenue: 0, cogs: 0, days: new Set() }), (b, o) => {
    b.revenue += o.total - o.tax; b.cogs += orderCost(o); b.days.add(o.date)
  }).map((r) => {
    const span = opts.group === 'month' ? 30 : opts.group === 'week' ? 7 : 1
    const ex = Math.round(dailyOpex * span)
    return { key: r.key, label: r.label, revenue: r.revenue, cogs: r.cogs, gross: r.revenue - r.cogs, expenses: ex, net: r.revenue - r.cogs - ex }
  })
  return {
    empty: list.length === 0,
    summary: { revenue, cogs, gross, opex, net, margin: revenue ? Math.round((net / revenue) * 1000) / 10 : 0 },
    expenses, rows,
    series: rows.map((r) => ({ label: r.label, revenue: r.revenue, profit: r.net })),
  }
}

export const presetRange = (preset, todayIso) => {
  if (preset === 'today') return { from: todayIso, to: todayIso }
  if (preset === '7d') return { from: addDays(todayIso, -6), to: todayIso }
  if (preset === '30d') return { from: addDays(todayIso, -29), to: todayIso }
  if (preset === 'month') return { from: `${todayIso.slice(0, 7)}-01`, to: todayIso }
  return null
}

export function toCsv(rows, columns) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  return [columns.map((c) => esc(c.label)).join(','), ...rows.map((r) => columns.map((c) => esc(c.csv ? c.csv(r) : r[c.key])).join(','))].join('\n')
}
export { iso }
