import { useState } from 'react'
import { Modal, money } from './ui.jsx'
import { useStore } from '../state/StoreContext.jsx'
import { cx } from '../lib/util.js'

// Customization form shared by the modal, product detail page, POS and QR menu.
// Prices come from product.options data — display math only, no separate pricing engine.
export function CustomizeForm({ product, onAdd, cta = 'Add' }) {
  const [sel, setSel] = useState({})
  const [qty, setQty] = useState(1)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const chosen = (g) => sel[g.name] || []
  const toggle = (g, item) => setSel((s) => {
    const cur = s[g.name] || []
    if (g.type === 'single') return { ...s, [g.name]: [item] }
    if (cur.some((i) => i.label === item.label)) return { ...s, [g.name]: cur.filter((i) => i.label !== item.label) }
    if (g.max && cur.length >= g.max) { setError(`${g.name}: you can choose up to ${g.max}`); return s }
    setError('')
    return { ...s, [g.name]: [...cur, item] }
  })
  const extras = Object.values(sel).flat().reduce((s, i) => s + i.price, 0)
  const unit = product.price + extras
  const opts = Object.values(sel).flat().map((i) => i.label)
  const add = () => {
    const missing = product.options.find((g) => g.type === 'single' && g.required && !chosen(g).length)
    if (missing) { setError(`Please choose ${missing.name}`); return }
    const short = product.options.find((g) => g.type === 'multi' && g.min && chosen(g).length < g.min)
    if (short) { setError(`${short.name}: choose at least ${short.min}`); return }
    onAdd({ productId: product.id, name: product.name, qty, unit, cost: product.cost, opts, note, img: product.img })
    setSel({}); setQty(1); setNote(''); setError('')
  }
  return (
    <div>
      {product.options.map((g) => (
        <fieldset key={g.name} className="mb-4">
          <legend className="mb-2 text-sm font-bold">{g.name} <span className="font-normal text-ink-500">· {g.type === 'single' ? (g.required ? 'choose one (required)' : 'choose one') : g.min || g.max ? `choose ${g.min ? `at least ${g.min}` : ''}${g.min && g.max ? ', ' : ''}${g.max ? `up to ${g.max}` : ''}` : 'choose any'}</span></legend>
          <div className="flex flex-wrap gap-2">
            {g.items.map((it) => {
              const on = chosen(g).some((i) => i.label === it.label)
              return (
                <button key={it.label} type="button" onClick={() => toggle(g, it)} aria-pressed={on}
                  className={cx('min-h-[40px] rounded-full px-3 py-1.5 text-sm font-medium ring-1', on ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white ring-ink-300 hover:bg-ink-100')}>
                  {it.label}{it.price > 0 && ` +${money(it.price)}`}
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}
      <label className="mb-4 block text-sm font-bold">Special instructions
        <textarea className="input mt-1 font-normal" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Allergies, cooking notes…" />
      </label>
      {error && <p className="mb-2 text-sm font-medium text-red-600" role="alert">{error}</p>}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button className="btn-ghost" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity">−</button>
          <span className="w-6 text-center font-bold" aria-live="polite">{qty}</span>
          <button className="btn-ghost" onClick={() => setQty(qty + 1)} aria-label="Increase quantity">+</button>
        </div>
        <button className="btn-primary flex-1" onClick={add}>{cta} · {money(unit * qty)}</button>
      </div>
    </div>
  )
}

export default function ProductModal({ product, onClose, onAdd }) {
  const { addToCart } = useStore()
  if (!product) return null
  return (
    <Modal open onClose={onClose} title={product.name} wide>
      <img src={product.img} alt={product.name} loading="lazy" className="mb-3 h-44 w-full rounded-xl object-cover" />
      <p className="mb-4 text-sm text-ink-500">{product.desc}</p>
      <CustomizeForm product={product} cta="Add" onAdd={(line) => { (onAdd || addToCart)(line); onClose() }} />
    </Modal>
  )
}
