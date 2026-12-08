import test from 'node:test'
import assert from 'node:assert/strict'
import { qrMatrix, qrSvg } from '../src/lib/qr.js'
import { checkPayment, computeTotals, enrichOrder, isDelayed, needsPaymentBeforeKitchen, paymentStatus, splitEqual } from '../src/lib/billing.js'
import { orderReport, pnlReport, presetRange, salesReport, toCsv } from '../src/lib/reports.js'
import { validate, required, email, url, positive } from '../src/lib/validate.js'
import { addDays, daysBetween } from '../src/lib/util.js'
import { buildHistory, defaultSettings, initialLiveOrders } from '../src/data/mock.js'

const S = { taxRate: 5, serviceRate: 10 }

test('QR matrix has valid size, finder patterns and is deterministic', () => {
  const m = qrMatrix('https://example.com/qr?table=T2')
  assert.equal(m.length, 29) // 31 bytes → version 3
  assert.ok(m[0][0] && m[0][6] && m[6][0] && m[3][3]) // finder corners/centre
  assert.deepEqual(m, qrMatrix('https://example.com/qr?table=T2'))
  assert.notDeepEqual(m, qrMatrix('https://example.com/qr?table=T3'))
  assert.match(qrSvg('hi'), /^<svg/)
  assert.throws(() => qrMatrix('x'.repeat(400)))
})

test('computeTotals applies discount before tax and service', () => {
  const t = computeTotals([{ unit: 500, qty: 2 }], S, 100)
  assert.deepEqual(t, { subtotal: 1000, discount: 100, tax: 45, service: 90, total: 1035 })
  assert.equal(computeTotals([{ unit: 100, qty: 1 }], S, 9999).discount, 100) // discount capped
})

test('payment status, balance and validation', () => {
  assert.equal(paymentStatus(100, 0), 'unpaid')
  assert.equal(paymentStatus(100, 40), 'partial')
  assert.equal(paymentStatus(100, 100), 'paid')
  const o = enrichOrder({ items: [{ unit: 1000, qty: 1 }], discount: 0, payments: [{ amount: 400 }] }, S)
  assert.equal(o.total, 1150); assert.equal(o.paid, 400); assert.equal(o.balance, 750); assert.equal(o.payment, 'partial')
  assert.ok(checkPayment(750, 800)); assert.ok(checkPayment(750, 0)); assert.ok(checkPayment(750, 10.5)); assert.equal(checkPayment(750, 750), '')
})

test('splitEqual always sums to the exact amount', () => {
  for (const [amt, n] of [[1000, 3], [1, 4], [999, 7], [1202, 2], [5, 5]]) {
    const parts = splitEqual(amt, n)
    assert.equal(parts.length, n); assert.equal(parts.reduce((a, b) => a + b, 0), amt)
    assert.ok(Math.max(...parts) - Math.min(...parts) <= 1)
  }
})

test('Pay First blocks kitchen until fully paid; delayed detection', () => {
  assert.equal(needsPaymentBeforeKitchen({ payFirst: true, payment: 'partial' }), true)
  assert.equal(needsPaymentBeforeKitchen({ payFirst: true, payment: 'paid' }), false)
  assert.equal(needsPaymentBeforeKitchen({ payFirst: false, payment: 'unpaid' }), false)
  const now = Date.now()
  assert.equal(isDelayed({ status: 'verified', kitchen: 'preparing', createdAt: now - 40 * 60000, verifiedAt: now - 30 * 60000 }, now, 20), true)
  assert.equal(isDelayed({ status: 'verified', kitchen: 'ready', createdAt: now - 90 * 60000 }, now, 20), false)
  assert.equal(isDelayed({ status: 'delivered', kitchen: 'completed', createdAt: now - 90 * 60000 }, now, 20), false)
})

const enriched = () => [...buildHistory(), ...initialLiveOrders()].map((o) => ({ ...o, date: new Date(o.createdAt).toLocaleDateString('en-CA'), ...enrichOrder(o, defaultSettings) }))

test('seeded orders: live demo orders have consistent payment states', () => {
  const live = Object.fromEntries(initialLiveOrders().map((o) => [o.id, enrichOrder(o, defaultSettings)]))
  assert.equal(live['ORD-1037'].payment, 'paid') // Pay First, paid in full
  assert.equal(live['ORD-1038'].payment, 'partial') // split-bill demo
  assert.equal(live['ORD-1036'].payment, 'paid')
  assert.equal(live['ORD-1041'].payment, 'unpaid')
})

test('reports change with filters and are not identical across types', () => {
  const orders = enriched()
  const t = new Date().toLocaleDateString('en-CA')
  const r7 = presetRange('7d', t); const r30 = presetRange('30d', t)
  const s7 = salesReport(orders, { ...r7, group: 'day' }); const s30 = salesReport(orders, { ...r30, group: 'day' })
  assert.ok(s30.summary.revenue > s7.summary.revenue); assert.ok(s30.series.length > s7.series.length)
  const online = salesReport(orders, { ...r30, group: 'day', source: 'online' })
  assert.ok(online.summary.revenue < s30.summary.revenue && online.summary.orders > 0)
  const weekly = salesReport(orders, { ...r30, group: 'week' })
  assert.ok(weekly.series.length < s30.series.length)
  assert.equal(weekly.summary.revenue, s30.summary.revenue)
  const o30 = orderReport(orders, { ...r30, group: 'day' })
  assert.equal(o30.summary.total, o30.rows.length); assert.ok(o30.summary.cancelled > 0)
  const p = pnlReport(orders, { ...r30, group: 'day' })
  assert.equal(p.summary.gross, p.summary.revenue - p.summary.cogs); assert.equal(p.summary.net, p.summary.gross - p.summary.opex)
  assert.notEqual(p.summary.revenue, s30.summary.revenue) // P&L excludes tax
  assert.equal(salesReport(orders, { from: '2000-01-01', to: '2000-01-02', group: 'day' }).empty, true)
  assert.equal(salesReport(orders, { ...r30, group: 'day', branch: 'b2' }).summary.orders < s30.summary.orders, true)
})

test('csv export escapes quotes', () => {
  assert.equal(toCsv([{ a: 'x"y' }], [{ key: 'a', label: 'A' }]), '"A"\n"x""y"')
})

test('validators', () => {
  const r = validate({ name: [(v) => required(v, 'Name')], mail: [email], link: [url], price: [(v) => positive(v, 'Price')] }, { name: ' ', mail: 'bad', link: 'ftp://x', price: 0 })
  assert.equal(r.ok, false); assert.deepEqual(Object.keys(r.errors).sort(), ['link', 'mail', 'name', 'price'])
  assert.equal(validate({ mail: [email], link: [url] }, { mail: 'a@b.co', link: 'https://x.com/p/1' }).ok, true)
})

test('date helpers', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01'); assert.equal(daysBetween('2026-12-01', '2026-12-05'), 4)
})
