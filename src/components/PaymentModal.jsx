import { useEffect, useState } from 'react'
import { Badge, Modal, SelectField, TextField, money, useToast, cx } from './ui.jsx'
import { checkPayment, splitEqual } from '../lib/billing.js'
import { useStore } from '../state/StoreContext.jsx'

const METHOD_LABEL = { cash: 'Cash', card: 'Card', bkash: 'bKash' }

// Single or split payment for one bill. `staff` can record cash; customers pay with digital methods.
export default function PaymentModal({ orderId, onClose, staff = true }) {
  const { orderById, addPayment, settings } = useStore()
  const toast = useToast()
  const order = orderId ? orderById(orderId) : null
  const methods = Object.entries(settings.payMethods).filter(([m, on]) => on && (staff || m !== 'cash')).map(([m]) => ({ value: m, label: METHOD_LABEL[m] }))
  const [mode, setMode] = useState('single')
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState(methods[0]?.value || 'cash')
  const [count, setCount] = useState(2)
  const [shares, setShares] = useState([])
  const [error, setError] = useState('')

  useEffect(() => { setMode('single'); setShares([]); setError(''); setAmount(order ? String(order.balance) : '') }, [orderId]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!order) return null

  const pay = (amt, m, label) => {
    const r = addPayment(order.id, { amount: amt, method: m, shareLabel: label })
    if (!r.ok) { setError(r.error); return false }
    setError('')
    toast.success(r.remaining === 0 ? 'Bill fully paid' : `Payment recorded. ${money(r.remaining)} remaining`)
    return true
  }
  const createShares = () => setShares(splitEqual(order.balance, count).map((a, i) => ({ id: i, label: `Share ${i + 1}`, amount: a, method: methods[0]?.value, paid: false })))
  const setShare = (i, patch) => setShares((s) => s.map((x, k) => (k === i ? { ...x, ...patch } : x)))
  const pendingSum = shares.filter((s) => !s.paid).reduce((a, s) => a + Number(s.amount || 0), 0)

  return (
    <Modal open onClose={onClose} title={`Payment · ${order.id}`} wide footer={<button className="btn-ghost" onClick={onClose}>Done</button>}>
      <div className="mb-4 grid grid-cols-3 gap-3 text-center">
        <div className="rounded-lg bg-ink-100 p-3"><p className="text-xs text-ink-500">Total</p><p className="font-bold">{money(order.total)}</p></div>
        <div className="rounded-lg bg-emerald-50 p-3"><p className="text-xs text-ink-500">Paid</p><p className="font-bold text-emerald-700">{money(order.paid)}</p></div>
        <div className={cx('rounded-lg p-3', order.balance ? 'bg-red-50' : 'bg-emerald-50')}><p className="text-xs text-ink-500">Remaining</p><p className={cx('font-bold', order.balance ? 'text-red-700' : 'text-emerald-700')}>{money(order.balance)}</p></div>
      </div>
      <p className="mb-3 flex items-center gap-2 text-sm">Status: <Badge>{order.payment}</Badge>{order.payFirst && <Badge tone="amber">Pay First</Badge>}</p>

      {order.payments.length > 0 && (
        <ul className="mb-4 divide-y divide-ink-100 rounded-lg ring-1 ring-ink-100">
          {order.payments.map((p) => <li key={p.id} className="flex justify-between px-3 py-2 text-sm"><span className="capitalize">{p.method}{p.shareLabel ? ` · ${p.shareLabel}` : ''}</span><b>{money(p.amount)}</b></li>)}
        </ul>
      )}

      {order.balance === 0 ? <p className="rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-700">This bill is fully paid.</p> : (
        <>
          <div className="mb-3 flex gap-2" role="tablist">
            {[['single', 'Single payment'], ['split', 'Split bill']].map(([v, l]) => (
              <button key={v} role="tab" aria-selected={mode === v} onClick={() => { setMode(v); setError('') }} className={cx('btn flex-1', mode === v ? 'bg-brand-600 text-white' : 'bg-white ring-1 ring-ink-300')}>{l}</button>
            ))}
          </div>
          {mode === 'single' ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label="Amount" type="number" inputMode="numeric" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} error={error} hint="Partial payments keep the bill open" />
              <SelectField label="Method" value={method} onChange={(e) => setMethod(e.target.value)} options={methods} />
              <button className="btn-primary sm:col-span-2" onClick={() => { const e = checkPayment(order.balance, amount); if (e) setError(e); else if (pay(Number(amount), method)) setAmount(String(order.balance - Number(amount))) }}>
                {staff && method === 'cash' ? 'Record cash payment' : 'Pay now'}
              </button>
            </div>
          ) : (
            <div>
              <div className="mb-3 flex items-end gap-3">
                <TextField label="Split into" type="number" min="2" max="10" value={count} onChange={(e) => setCount(Math.min(10, Math.max(2, Number(e.target.value) || 2)))} className="w-28" />
                <button className="btn-ghost" onClick={createShares}>Split equally</button>
              </div>
              {shares.length > 0 && (
                <ul className="space-y-2">
                  {shares.map((s, i) => (
                    <li key={s.id} className="grid grid-cols-[1fr_auto] items-end gap-2 rounded-lg ring-1 ring-ink-100 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
                      <span className="font-semibold">{s.label}</span>
                      <input className="input" type="number" min="1" aria-label={`${s.label} amount`} disabled={s.paid} value={s.amount} onChange={(e) => setShare(i, { amount: e.target.value })} />
                      <select className="input" aria-label={`${s.label} method`} disabled={s.paid} value={s.method} onChange={(e) => setShare(i, { method: e.target.value })}>{methods.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select>
                      {s.paid ? <Badge tone="green">Paid</Badge> : <button className="btn-primary btn-sm" onClick={() => { if (pay(Number(s.amount), s.method, s.label)) setShare(i, { paid: true }) }}>Pay</button>}
                    </li>
                  ))}
                </ul>
              )}
              {shares.length > 0 && <p className={cx('mt-2 text-xs', pendingSum === order.balance ? 'text-ink-500' : 'font-semibold text-amber-700')}>Unpaid shares total {money(pendingSum)} · remaining balance {money(order.balance)}</p>}
              {error && <p className="mt-2 text-sm font-medium text-red-600" role="alert">{error}</p>}
            </div>
          )}
        </>
      )}
    </Modal>
  )
}
