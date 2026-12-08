import { useState } from 'react'
import { Badge, Modal, SelectField, TextAreaField, cx, useToast } from './ui.jsx'
import { useStore } from '../state/StoreContext.jsx'
import { useNow } from './hooks.js'
import { isDelayed } from '../lib/billing.js'
import { fmtTime, minutesAgo } from '../lib/util.js'

const columns = [
  { key: 'new', title: 'New', next: 'accepted', cta: 'Accept' },
  { key: 'accepted', title: 'Accepted', next: 'preparing', cta: 'Start preparing' },
  { key: 'preparing', title: 'Preparing', next: 'ready', cta: 'Mark ready' },
  { key: 'ready', title: 'Ready', next: null, cta: null },
]

// chip colour by meaning: removals red, extras green, everything else neutral
export const chipClass = (label) => (/^no\b|^without|^remove/i.test(label) ? 'bg-red-100 text-red-700' : /^extra|^add|^double/i.test(label) ? 'bg-emerald-100 text-emerald-700' : 'bg-brand-100 text-brand-800')

export function ShortageModal({ open, onClose, by }) {
  const { inventory, reportShortage } = useStore()
  const toast = useToast()
  const [itemId, setItemId] = useState(inventory[0]?.id || '')
  const [severity, setSeverity] = useState('Medium')
  const [note, setNote] = useState('')
  const submit = () => {
    const item = inventory.find((i) => i.id === itemId)
    if (!item) return
    reportShortage({ itemId, name: item.name, severity, note, by })
    toast.success('Shortage reported to the owner')
    setNote(''); onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title="Report ingredient shortage" footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={submit}>Send report</button></>}>
      <div className="space-y-3">
        <SelectField label="Ingredient" value={itemId} onChange={(e) => setItemId(e.target.value)} options={inventory.map((i) => ({ value: i.id, label: `${i.name} (${i.stock} ${i.unit} left)` }))} />
        <SelectField label="Severity" value={severity} onChange={(e) => setSeverity(e.target.value)} options={['Low', 'Medium', 'High', 'Critical']} />
        <TextAreaField label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="How much is left, which dishes are affected…" />
      </div>
    </Modal>
  )
}

// Kitchen Display. Only verified orders (kitchen !== 'none') appear — Chef never verifies orders.
export default function KDS({ only }) {
  const { orders, setKitchen, settings } = useStore()
  const now = useNow(15000)
  const cols = only ? columns.filter((c) => only.includes(c.key)) : columns
  const kitchen = orders.filter((o) => o.kitchen !== 'none' && o.kitchen !== 'completed' && o.status !== 'cancelled')
  return (
    <div className={cx('grid gap-4 md:grid-cols-2', cols.length >= 4 && 'xl:grid-cols-4')}>
      {cols.map((col) => {
        const list = kitchen.filter((o) => o.kitchen === col.key).sort((a, b) => (a.verifiedAt || a.createdAt) - (b.verifiedAt || b.createdAt))
        return (
          <section key={col.key} aria-label={col.title} className="rounded-xl2 bg-ink-100 p-3">
            <h2 className="mb-3 flex items-center justify-between px-1 text-sm font-extrabold uppercase tracking-wide text-ink-700">
              {col.title}<span className="rounded-full bg-white px-2 py-0.5 text-xs">{list.length}</span>
            </h2>
            <div className="space-y-3">
              {list.map((o) => {
                const late = isDelayed(o, now, settings.order.delayMin)
                return (
                  <article key={o.id} className={cx('rounded-xl bg-white p-4 shadow-soft', late && 'ring-2 ring-red-500')} data-delayed={late || undefined}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-4xl font-black leading-none">{o.table}</p>
                        <p className="mt-1 text-xs text-ink-500">{o.id} · {fmtTime(o.createdAt)}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge tone="gray">{o.source.replace('-', ' ')}</Badge>
                        <span className={cx('text-sm font-bold', late ? 'text-red-600' : 'text-ink-700')}>{late ? '⏰ Delayed · ' : '⏱ '}{minutesAgo(o.verifiedAt || o.createdAt, now)} min</span>
                      </div>
                    </div>
                    <ul className="mt-3 space-y-3">
                      {o.items.map((it, i) => (
                        <li key={i}>
                          <p className="flex items-baseline gap-2"><span className="rounded bg-ink-900 px-2 py-0.5 text-xl font-black text-white">{it.qty}×</span><span className="text-lg font-bold leading-tight">{it.name}</span></p>
                          {it.opts.length > 0 && <p className="mt-1.5 flex flex-wrap gap-1">{it.opts.map((x) => <span key={x} className={cx('rounded-full px-2 py-0.5 text-xs font-semibold', chipClass(x))}>{x}</span>)}</p>}
                          {it.note && <p className="mt-1.5 rounded bg-amber-50 px-2 py-1 text-sm font-medium text-amber-800">📝 {it.note}</p>}
                        </li>
                      ))}
                    </ul>
                    {col.next && <button className="btn-primary mt-4 min-h-[52px] w-full text-base" onClick={() => setKitchen(o.id, col.next)}>{col.cta}</button>}
                    {!col.next && <p className="mt-3 text-center text-xs text-ink-500">Waiting for waiter to deliver</p>}
                  </article>
                )
              })}
              {list.length === 0 && <p className="py-6 text-center text-sm text-ink-500">No orders</p>}
            </div>
          </section>
        )
      })}
    </div>
  )
}
