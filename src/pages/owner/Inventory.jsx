import { useState } from 'react'
import { Badge, Card, DataTable, Modal, SelectField, Tabs, TextField, TextAreaField, Stat, money, useToast } from '../../components/ui.jsx'
import { Simple } from '../shared.jsx'
import { useStore } from '../../state/StoreContext.jsx'
import { useForm } from '../../components/useForm.js'
import { required, positive, nonNegative } from '../../lib/validate.js'
import { addDays, fmtDateTime, today } from '../../lib/util.js'

function StockModal({ mode, item, onClose }) {
  const { inventory, stockIn, adjustStock, stockOut } = useStore()
  const toast = useToast()
  const titles = { in: 'Stock in / purchase', adjust: 'Update stock quantity', out: 'Stock out / wastage' }
  const f = useForm({ itemId: item?.id || inventory[0]?.id, qty: '', note: '', price: '', reason: 'used' }, {
    itemId: [(v) => required(v, 'Ingredient')],
    qty: [(v) => (mode === 'adjust' ? nonNegative(v, 'Quantity') : positive(v, 'Quantity'))], note: mode === 'adjust' ? [(v) => required(v, 'A reason')] : [],
  })
  const current = inventory.find((i) => i.id === f.values.itemId)
  const submit = () => {
    if (!f.check()) return
    const r = mode === 'in' ? stockIn(f.values) : mode === 'out' ? stockOut(f.values) : adjustStock({ itemId: f.values.itemId, newQty: f.values.qty, note: f.values.note })
    if (!r.ok) { f.setErrors({ qty: r.error }); return }
    toast.success(`${titles[mode]} saved`); onClose()
  }
  return (
    <Modal open onClose={onClose} title={titles[mode]} footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={submit}>Save</button></>}>
      <div className="grid gap-3">
        <SelectField label="Ingredient" value={f.values.itemId} onChange={f.set('itemId')} options={inventory.map((i) => ({ value: i.id, label: `${i.name} (${i.stock} ${i.unit})` }))} />
        <TextField label={mode === 'adjust' ? `New quantity (${current?.unit})` : `Quantity (${current?.unit})`} type="number" min="0" value={f.values.qty} onChange={f.set('qty')} error={f.errors.qty} />
        {mode === 'in' && <TextField label="Unit price (optional, purchase record)" type="number" min="0" value={f.values.price} onChange={f.set('price')} />}
        {mode === 'out' && <SelectField label="Reason" value={f.values.reason} onChange={f.set('reason')} options={[{ value: 'used', label: 'Used / consumed' }, { value: 'waste', label: 'Wastage (spoiled, dropped, expired)' }]} />}
        <TextAreaField label={mode === 'adjust' ? 'Reason' : 'Note (optional)'} value={f.values.note} onChange={f.set('note')} error={f.errors.note} />
      </div>
    </Modal>
  )
}

function IngredientModal({ item, onClose }) {
  const { saveIngredient } = useStore()
  const toast = useToast()
  const f = useForm({ id: item?.id, name: item?.name || '', unit: item?.unit || 'kg', stock: item?.stock ?? 0, min: item?.min ?? 0, supplier: item?.supplier || '', price: item?.price ?? '', expiry: item?.expiry || '' }, { name: [(v) => required(v, 'Name')], stock: [(v) => nonNegative(v, 'Stock')], min: [(v) => nonNegative(v, 'Minimum')] })
  return (
    <Modal open onClose={onClose} title={item ? `Edit ${item.name}` : 'Add ingredient'} footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={() => { if (!f.check()) return; const r = saveIngredient(f.values); if (!r.ok) { f.setErrors({ name: r.error }); return } toast.success(item ? 'Ingredient updated' : 'Ingredient added'); onClose() }}>Save</button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField className="sm:col-span-2" label="Name" value={f.values.name} onChange={f.set('name')} error={f.errors.name} />
        <SelectField label="Unit" value={f.values.unit} onChange={f.set('unit')} options={['kg', 'g', 'l', 'pcs']} />
        <TextField label="Supplier" value={f.values.supplier} onChange={f.set('supplier')} />
        <TextField label="Opening stock" type="number" min="0" value={f.values.stock} onChange={f.set('stock')} error={f.errors.stock} />
        <TextField label="Minimum level" type="number" min="0" value={f.values.min} onChange={f.set('min')} error={f.errors.min} />
        <TextField label="Purchase price per unit" type="number" min="0" value={f.values.price} onChange={f.set('price')} />
        <TextField label="Expiry date (optional)" type="date" value={f.values.expiry} onChange={f.set('expiry')} />
      </div>
    </Modal>
  )
}

export function InventoryPage() {
  const { inventory, movements, shortages, resolveShortage } = useStore()
  const [tab, setTab] = useState('Stock')
  const [modal, setModal] = useState(null)
  const low = inventory.filter((i) => i.stock <= i.min)
  const name = (id) => inventory.find((i) => i.id === id)?.name || '—'
  const open = shortages.filter((s) => s.status === 'Open').length
  return (
    <Simple title="Inventory" subtitle="Ingredients, stock movement and shortage reports"
      actions={<><button className="btn-ghost" onClick={() => setModal({ t: 'ing' })}>+ Ingredient</button><button className="btn-ghost" onClick={() => setModal({ t: 'out' })}>Stock out</button><button className="btn-primary" onClick={() => setModal({ t: 'in' })}>+ Stock in</button></>}>
      <div className="mb-4 grid grid-cols-3 gap-3 sm:max-w-xl"><Stat label="Ingredients" value={inventory.length} /><Stat label="Low / out" value={low.length} tone="text-red-600" /><Stat label="Open shortages" value={open} tone="text-amber-600" /></div>
      <Tabs tabs={['Stock', 'Movement history', `Shortage reports`]} value={tab} onChange={setTab} />
      {tab === 'Stock' && <DataTable rows={inventory} searchKeys={['name', 'supplier']} initialSort={{ key: 'name', dir: 'asc' }}
        columns={[{ key: 'name', label: 'Ingredient', sortable: true }, { key: 'stock', label: 'Stock', sortable: true, render: (i) => `${i.stock} ${i.unit}` }, { key: 'min', label: 'Minimum' }, { key: 'price', label: 'Price/unit', render: (i) => (i.price == null ? '—' : money(i.price)) }, { key: 'expiry', label: 'Expiry', sortable: true, render: (i) => (i.expiry ? <Badge tone={i.expiry < today() ? 'red' : i.expiry <= addDays(today(), 7) ? 'amber' : 'gray'}>{i.expiry}{i.expiry < today() ? ' · expired' : ''}</Badge> : '—') }, { key: 'supplier', label: 'Supplier' },
          { key: 's', label: 'Level', render: (i) => <Badge tone={i.stock === 0 ? 'red' : i.stock <= i.min ? 'amber' : 'green'}>{i.stock === 0 ? 'Out' : i.stock <= i.min ? 'Low' : 'OK'}</Badge> },
          { key: 'act', label: '', render: (i) => <div className="flex gap-2"><button className="btn-ghost btn-sm" onClick={() => setModal({ t: 'in', item: i })}>Stock in</button><button className="btn-ghost btn-sm" onClick={() => setModal({ t: 'adjust', item: i })}>Adjust</button><button className="btn-ghost btn-sm" onClick={() => setModal({ t: 'ing', item: i })}>Edit</button></div> }]} />}
      {tab === 'Movement history' && <DataTable rows={movements} searchKeys={['note', 'by']} initialSort={{ key: 'at', dir: 'desc' }} empty="No stock movement yet."
        columns={[{ key: 'at', label: 'Time', sortable: true, render: (m) => fmtDateTime(m.at) }, { key: 'item', label: 'Ingredient', render: (m) => name(m.itemId) },
          { key: 'type', label: 'Type', render: (m) => <Badge tone={m.type === 'in' || m.type === 'adjust+' ? 'green' : m.type === 'waste' ? 'red' : 'amber'}>{m.type === 'in' ? 'Stock in' : m.type === 'out' ? 'Stock out' : m.type === 'waste' ? 'Wastage' : 'Adjustment'}</Badge> },
          { key: 'qty', label: 'Qty', sortable: true, render: (m) => `${m.type === 'in' || m.type === 'adjust+' ? '+' : '−'}${m.qty}` }, { key: 'balance', label: 'Balance' }, { key: 'by', label: 'By' }, { key: 'note', label: 'Note' }]} />}
      {tab === 'Shortage reports' && <DataTable rows={shortages} searchKeys={['name', 'by', 'note']} empty="No shortage reports." initialSort={{ key: 'at', dir: 'desc' }}
        columns={[{ key: 'at', label: 'Reported', sortable: true, render: (s) => fmtDateTime(s.at) }, { key: 'name', label: 'Ingredient' }, { key: 'severity', label: 'Severity', render: (s) => <Badge>{s.severity}</Badge> }, { key: 'by', label: 'By' }, { key: 'note', label: 'Note' }, { key: 'status', label: 'Status', render: (s) => <Badge>{s.status}</Badge> },
          { key: 'act', label: '', render: (s) => s.status === 'Open' && <button className="btn-ghost btn-sm" onClick={() => resolveShortage(s.id)}>Resolve</button> }]} />}
      {modal?.t === 'ing' ? <IngredientModal item={modal.item} onClose={() => setModal(null)} /> : modal && <StockModal mode={modal.t} item={modal.item} onClose={() => setModal(null)} />}
    </Simple>
  )
}
export { Card }
