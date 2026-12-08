import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Badge, Tabs, SelectField, money, cx, useToast } from '../../components/ui.jsx'
import { ProductGrid, TrackOrders } from './Site.jsx'
import { useStore } from '../../state/StoreContext.jsx'

// Guest QR menu: no login. Multiple orders in one table session keep their own order numbers.
export default function QRMenu() {
  const { cart, cartTotals, removeFromCart, placeOrder, clearCart, settings, categories, products, tables, myOrders } = useStore()
  const params = new URLSearchParams(useLocation().search)
  const tableName = params.get('table') || 'T2'
  const table = tables.find((t) => t.name === tableName)
  const toast = useToast()
  const [cat, setCat] = useState('All')
  const [showCart, setShowCart] = useState(false)
  const [wifi, setWifi] = useState(true)
  const [method, setMethod] = useState('card')
  const [msg, setMsg] = useState('')
  const needsPayFirst = settings.payMode === 'first' || cart.some((l) => products.find((p) => p.id === l.productId)?.payFirst)
  const digital = Object.entries(settings.payMethods).filter(([m, on]) => on && m !== 'cash').map(([m]) => m)
  const session = myOrders.filter((o) => o.table === tableName && o.source === 'qr')
  const send = () => {
    if (!settings.order.allowGuestOrdering) { toast.error('Ordering from this table is currently disabled. Please ask a waiter.'); return }
    const id = placeOrder({ table: tableName, source: 'qr', branchId: table?.branchId || 'b1', collect: needsPayFirst ? method : undefined,
      items: cart.map((l) => ({ productId: l.productId, name: l.name, qty: l.qty, unit: l.unit, cost: l.cost, opts: l.opts, note: l.note })) })
    clearCart(); setShowCart(false); setMsg(`Order ${id} sent! A waiter will confirm it with you shortly.`)
  }
  return (
    <div className="mx-auto min-h-screen max-w-md bg-white pb-28">
      <header className="sticky top-0 z-20 bg-brand-600 p-4 text-white"><p className="font-display text-lg font-bold">{settings.name}</p><p className="text-xs opacity-90">Table {tableName} · No login needed</p></header>
      {settings.qr.showWifi && wifi && <p className="m-3 flex items-center justify-between gap-2 rounded-lg bg-sky-50 p-3 text-xs text-sky-800">📶 Optional: connect to “{settings.qr.wifiName}” for faster loading.<button onClick={() => setWifi(false)} aria-label="Dismiss">✕</button></p>}
      {msg && <p className="m-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700" role="status">{msg}</p>}
      <div className="p-3"><Tabs tabs={['All', ...categories.map((c) => c.name)]} value={cat} onChange={setCat} /><ProductGrid compact filter={(p) => (cat === 'All' || p.category === cat) && (!p.branchIds?.length || p.branchIds.includes(table?.branchId || 'b1'))} /></div>
      {session.length > 0 && (
        <section className="p-3"><h2 className="mb-2 font-bold">Your orders at this table</h2>
          <ul className="space-y-2">{session.map((o) => <li key={o.id} className="rounded-xl p-3 text-sm ring-1 ring-ink-100"><div className="flex items-center justify-between"><b>{o.id}</b><span className="flex gap-1"><Badge>{o.status === 'new' ? 'awaiting waiter' : o.kitchen === 'none' ? o.status : o.kitchen}</Badge><Badge>{o.payment}</Badge></span></div><p className="text-xs text-ink-500">{o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</p></li>)}</ul>
          <Link to="/site/track" className="mt-2 inline-block text-sm font-semibold text-brand-700 underline">Full tracking</Link></section>)}
      {cart.length > 0 && <button className="btn-primary fixed bottom-4 left-1/2 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 py-4 text-base shadow-soft" onClick={() => setShowCart(true)}>View cart · {cart.length} items · {money(cartTotals.total)}</button>}
      {showCart && (
        <div className="fixed inset-0 z-40 flex items-end bg-ink-900/50" onClick={() => setShowCart(false)}>
          <div className="mx-auto max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5" role="dialog" aria-modal="true" aria-label="Your order" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-2 font-bold">Your order</h2>
            {cart.map((l) => <div key={l.key} className="flex items-start justify-between gap-2 py-1 text-sm"><span>{l.qty}× {l.name}{l.opts.length > 0 && <span className="block text-xs text-ink-500">{l.opts.join(', ')}</span>}</span><button className="text-red-600" onClick={() => removeFromCart(l.key)}>Remove</button></div>)}
            <dl className="mt-2 space-y-1 border-t border-ink-100 pt-2 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{money(cartTotals.subtotal)}</dd></div><div className="flex justify-between"><dt>Tax + service</dt><dd>{money(cartTotals.tax + cartTotals.service)}</dd></div><div className="flex justify-between font-bold"><dt>Total</dt><dd>{money(cartTotals.total)}</dd></div></dl>
            {needsPayFirst && <div className="mt-3 space-y-2"><p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Pay First: payment is taken now, then your order goes to the waiter.</p><SelectField label="Pay with" value={method} onChange={(e) => setMethod(e.target.value)} options={digital.map((m) => ({ value: m, label: m === 'bkash' ? 'bKash' : 'Card' }))} /></div>}
            <button className="btn-primary mt-3 w-full py-3" onClick={send}>{needsPayFirst ? `Pay ${money(cartTotals.total)} & submit` : 'Submit order'}</button>
          </div>
        </div>)}
    </div>
  )
}
export { cx }
