import { useState } from 'react'
import { Badge, Card, Tabs, money, useToast, SelectField, TextField, CheckField } from './ui.jsx'
import ProductModal from './ProductModal.jsx'
import { ReceiptModal } from './Receipt.jsx'
import { useStore } from '../state/StoreContext.jsx'
import { computeTotals } from '../lib/billing.js'
import { uid } from '../lib/util.js'

// POS: tablet/desktop two-pane layout. Staff-created orders go straight to the kitchen
// unless Pay First applies and the bill has not been paid.
export default function POS({ waiterName }) {
  const { products, categories, tables, customers, settings, placeOrder } = useStore()
  const toast = useToast()
  const [cat, setCat] = useState('All')
  const [lines, setLines] = useState([])
  const [table, setTable] = useState('')
  const [onlyMine, setOnlyMine] = useState(!!waiterName)
  const [customerId, setCustomerId] = useState('')
  const [discount, setDiscount] = useState('')
  const [collect, setCollect] = useState(false)
  const [method, setMethod] = useState('cash')
  const [pick, setPick] = useState(null)
  const [receipt, setReceipt] = useState('')
  const [lastId, setLastId] = useState('')

  const list = products.filter((p) => cat === 'All' || p.category === cat)
  const disc = Math.max(0, Number(discount) || 0)
  const t = computeTotals(lines, settings, disc)
  const payFirst = settings.payMode === 'first' || lines.some((l) => products.find((p) => p.id === l.productId)?.payFirst)
  const methods = Object.entries(settings.payMethods).filter(([, on]) => on).map(([m]) => m)
  const regs = customers.filter((c) => c.type === 'Registered')

  const setQty = (key, qty) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, qty: Math.max(1, qty) } : l)))
  const submit = () => {
    const id = placeOrder({ table, source: 'pos', staffCreated: true, customerId: customerId || null, discount: disc, collect: collect ? method : undefined,
      items: lines.map((l) => ({ productId: l.productId, name: l.name, qty: l.qty, unit: l.unit, cost: l.cost, opts: l.opts, note: l.note })) })
    setLines([]); setDiscount(''); setCollect(false); setLastId(id)
    toast.success(payFirst && !collect ? `Order ${id} created — payment needed before kitchen` : `Order ${id} sent to kitchen`)
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
      <div className="min-w-0">
        <Tabs tabs={['All', ...categories.map((c) => c.name)]} value={cat} onChange={setCat} />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {list.map((p) => (
            <button key={p.id} disabled={!p.available} onClick={() => setPick(p)} className="overflow-hidden rounded-xl bg-white text-left shadow-soft transition hover:-translate-y-0.5 disabled:opacity-50">
              <img src={p.img} alt="" loading="lazy" className="h-24 w-full object-cover" />
              <div className="p-3"><p className="text-sm font-bold leading-tight">{p.name}</p>
                <p className="text-sm text-brand-700">{p.available ? money(p.price) : 'Unavailable'}</p></div>
            </button>
          ))}
        </div>
      </div>

      <Card className="h-fit lg:sticky lg:top-20">
        <h2 className="mb-3 font-bold">Current order</h2>
        <div className="mb-3 grid gap-3">
          <SelectField label="Table" value={table} onChange={(e) => setTable(e.target.value)} options={[{ value: '', label: 'Select table…' }, ...tables.filter((x) => !onlyMine || x.waiter === waiterName).map((x) => ({ value: x.name, label: `${x.name} · ${x.floor} (${x.status})` }))]} />
          {waiterName && <CheckField label="Only my assigned tables" checked={onlyMine} onChange={(e) => { setOnlyMine(e.target.checked); setTable('') }} />}
          <SelectField label="Customer" value={customerId} onChange={(e) => setCustomerId(e.target.value)} options={[{ value: '', label: 'Walk-in guest' }, ...regs.map((c) => ({ value: c.id, label: c.name }))]} />
        </div>
        {lastId && (
          <p className="mb-3 flex items-center justify-between gap-2 rounded-lg bg-emerald-50 p-2 text-sm text-emerald-700">
            <span>Last order {lastId}</span><button className="font-semibold underline" onClick={() => setReceipt(lastId)}>View receipt</button>
          </p>
        )}
        {lines.length === 0 ? <p className="py-6 text-center text-sm text-ink-500">Tap a product to add it.</p> : (
          <ul className="mb-3 divide-y divide-ink-100">
            {lines.map((l) => (
              <li key={l.key} className="py-2 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div><p className="font-semibold">{l.name}</p>{l.opts.length > 0 && <p className="text-xs text-ink-500">{l.opts.join(', ')}</p>}</div>
                  <p>{money(l.unit * l.qty)}</p>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <button className="btn-ghost btn-sm" aria-label={`Decrease ${l.name}`} onClick={() => setQty(l.key, l.qty - 1)}>−</button><span className="w-5 text-center font-bold">{l.qty}</span>
                  <button className="btn-ghost btn-sm" aria-label={`Increase ${l.name}`} onClick={() => setQty(l.key, l.qty + 1)}>+</button>
                  <button className="ml-auto text-xs text-red-600" onClick={() => setLines(lines.filter((x) => x.key !== l.key))}>Remove</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <TextField label="Discount (flat)" type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="0" />
        <dl className="mt-3 space-y-1 border-t border-ink-100 pt-3 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(t.subtotal)}</dd></div>
          {t.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{money(t.discount)}</dd></div>}
          <div className="flex justify-between"><dt>Tax ({settings.taxRate}%)</dt><dd>{money(t.tax)}</dd></div>
          <div className="flex justify-between"><dt>Service ({settings.serviceRate}%)</dt><dd>{money(t.service)}</dd></div>
          <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{money(t.total)}</dd></div>
        </dl>
        {payFirst && <p className="mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-800"><Badge tone="amber">Pay First</Badge> Collect payment before this order goes to the kitchen.</p>}
        <div className="mt-3 space-y-2">
          <CheckField label="Collect payment now" checked={collect} onChange={(e) => setCollect(e.target.checked)} />
          {collect && <SelectField label="Method" value={method} onChange={(e) => setMethod(e.target.value)} options={methods.map((m) => ({ value: m, label: m }))} />}
        </div>
        <button className="btn-primary mt-4 w-full py-3" disabled={!lines.length || !table} onClick={submit}>{payFirst && !collect ? 'Create order (awaiting payment)' : 'Send to kitchen'}</button>
        {!table && lines.length > 0 && <p className="mt-2 text-xs text-ink-500">Select a table to continue.</p>}
      </Card>

      <ProductModal product={pick} onClose={() => setPick(null)} onAdd={(l) => setLines((ls) => [...ls, { ...l, key: uid('l') }])} />
      <ReceiptModal orderId={receipt} onClose={() => setReceipt('')} />
    </div>
  )
}
