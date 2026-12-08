// Bill maths. Uses the restaurant's configured tax / service percentages only — no separate pricing engine.
export function computeTotals(lines, settings, discount = 0) {
  const subtotal = lines.reduce((s, l) => s + (Number(l.unit) || 0) * (Number(l.qty) || 0), 0)
  const disc = Math.min(Math.max(0, Number(discount) || 0), subtotal)
  const taxable = subtotal - disc
  const tax = Math.round((taxable * (Number(settings.taxRate) || 0)) / 100)
  const service = Math.round((taxable * (Number(settings.serviceRate) || 0)) / 100)
  return { subtotal, discount: disc, tax, service, total: taxable + tax + service }
}

export function paymentStatus(total, paid) {
  if (paid <= 0) return 'unpaid'
  return paid >= total ? 'paid' : 'partial'
}

export function enrichOrder(order, settings) {
  const t = computeTotals(order.items, settings, order.discount)
  const paid = (order.payments || []).reduce((s, p) => s + p.amount, 0)
  return { ...t, paid, balance: Math.max(0, t.total - paid), payment: paymentStatus(t.total, paid) }
}

// Equal split that always sums to the exact amount (extra taka go to the first shares).
export function splitEqual(amount, n) {
  const parts = Math.max(1, Math.floor(n))
  const base = Math.floor(amount / parts)
  const extra = amount - base * parts
  return Array.from({ length: parts }, (_, i) => base + (i < extra ? 1 : 0))
}

export function checkPayment(balance, amount) {
  const a = Number(amount)
  if (!Number.isFinite(a) || a <= 0) return 'Enter an amount greater than 0'
  if (!Number.isInteger(a)) return 'Enter a whole amount'
  if (a > balance) return `Amount cannot exceed the remaining balance`
  return ''
}

// Pay First: kitchen processing is blocked until the bill is fully paid.
export function needsPaymentBeforeKitchen(order) {
  return !!order.payFirst && order.payment !== 'paid'
}
export function isDelayed(order, now, delayMin) {
  if (order.status === 'delivered' || order.status === 'cancelled') return false
  if (order.kitchen === 'ready' || order.kitchen === 'completed') return false
  if (order.status === 'new') return (now - order.createdAt) / 60000 > delayMin
  return (now - (order.verifiedAt || order.createdAt)) / 60000 > delayMin
}
