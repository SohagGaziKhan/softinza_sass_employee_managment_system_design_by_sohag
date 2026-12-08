import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Badge, Card, DataTable, DefList, Modal, SelectField, Tabs, TextField, TextAreaField, CheckField, Empty, money, cx, useConfirm, useToast } from '../../components/ui.jsx'
import { Simple } from '../shared.jsx'
import { useStore } from '../../state/StoreContext.jsx'
import { useForm } from '../../components/useForm.js'
import { required, positive, nonNegative, url as urlRule } from '../../lib/validate.js'

// Option-group editor: sizes, variants, add-ons, extra prices.
function OptionsEditor({ value, onChange }) {
  const setGroup = (i, patch) => onChange(value.map((g, k) => (k === i ? { ...g, ...patch } : g)))
  const setItem = (i, j, patch) => setGroup(i, { items: value[i].items.map((it, k) => (k === j ? { ...it, ...patch } : it)) })
  return (
    <div className="space-y-3">
      {value.map((g, i) => (
        <div key={i} className="rounded-lg p-3 ring-1 ring-ink-100">
          <div className="mb-2 grid grid-cols-[1fr_auto_auto] items-end gap-2">
            <TextField label="Group name" value={g.name} onChange={(e) => setGroup(i, { name: e.target.value })} placeholder="e.g. Size, Extras" />
            <SelectField label="Type" value={g.type} onChange={(e) => setGroup(i, { type: e.target.value })} options={[{ value: 'single', label: 'Choose one' }, { value: 'multi', label: 'Choose any' }]} />
            <button className="btn-ghost btn-sm" aria-label="Remove group" onClick={() => onChange(value.filter((_, k) => k !== i))}>✕</button>
          </div>
          <div className="mb-2 flex flex-wrap items-end gap-3 text-sm">
            {g.type === 'single'
              ? <label className="flex min-h-[40px] items-center gap-2"><input type="checkbox" checked={!!g.required} onChange={(e) => setGroup(i, { required: e.target.checked })} /> Required</label>
              : <>
                <label className="block"><span className="label">Min picks</span><input className="input w-24" type="number" min="0" max={g.items.length} value={g.min || 0} onChange={(e) => setGroup(i, { min: Math.max(0, Number(e.target.value) || 0) })} /></label>
                <label className="block"><span className="label">Max picks (0 = any)</span><input className="input w-28" type="number" min="0" value={g.max || 0} onChange={(e) => setGroup(i, { max: Math.max(0, Number(e.target.value) || 0) })} /></label></>}
          </div>
          {g.items.map((it, j) => (
            <div key={j} className="mb-2 grid grid-cols-[1fr_6rem_auto] gap-2">
              <input className="input" aria-label="Option label" placeholder="Label" value={it.label} onChange={(e) => setItem(i, j, { label: e.target.value })} />
              <input className="input" aria-label="Extra price" type="number" min="0" placeholder="+৳" value={it.price} onChange={(e) => setItem(i, j, { price: Number(e.target.value) || 0 })} />
              <button className="btn-ghost btn-sm" aria-label="Remove option" onClick={() => setGroup(i, { items: g.items.filter((_, k) => k !== j) })}>✕</button>
            </div>
          ))}
          <button className="btn-ghost btn-sm" onClick={() => setGroup(i, { items: [...g.items, { label: '', price: 0 }] })}>+ Option</button>
        </div>
      ))}
      <button className="btn-ghost btn-sm" onClick={() => onChange([...value, { name: '', type: 'single', items: [{ label: '', price: 0 }] }])}>+ Option group</button>
    </div>
  )
}

export function ProductForm({ product, onClose }) {
  const { categories, saveProduct, branches } = useStore()
  const toast = useToast()
  const f = useForm({
    name: product?.name || '', category: product?.category || categories[0]?.name || '', price: product?.price ?? '', cost: product?.cost ?? '', img: product?.img || '', desc: product?.desc || '',
    available: product?.available ?? true, branchIds: product?.branchIds || [], payFirst: product?.payFirst ?? false, options: product?.options || [],
  }, { name: [(v) => required(v, 'Name')], category: [(v) => required(v, 'Category')], price: [(v) => positive(v, 'Price')], cost: [(v) => (v === '' ? '' : nonNegative(v, 'Cost'))],
    img: [(v) => (v ? urlRule(v) : '')], desc: [(v) => required(v, 'Description')] })
  const submit = () => {
    if (!f.check()) return
    const bad = f.values.options.find((g) => !g.name.trim() || g.items.some((i) => !i.label.trim()))
    if (bad) { f.setErrors({ options: 'Every option group and option needs a name' }); return }
    const range = f.values.options.find((g) => g.type === 'multi' && ((g.min || 0) > g.items.length || (g.max && g.max < (g.min || 0))))
    if (range) { f.setErrors({ options: `“${range.name}”: min picks must be ≤ max picks and ≤ number of options` }); return }
    const r = saveProduct({ ...product, ...f.values, name: f.values.name.trim(), price: Number(f.values.price), cost: Number(f.values.cost) || Math.round(Number(f.values.price) * 0.35), img: f.values.img || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=70' })
    if (!r.ok) { f.setErrors({ name: r.error }); return }
    toast.success(product ? 'Product updated' : 'Product added'); onClose(r.id)
  }
  return (
    <Modal open onClose={() => onClose()} wide title={product ? `Edit ${product.name}` : 'Add product'} footer={<><button className="btn-ghost" onClick={() => onClose()}>Cancel</button><button className="btn-primary" onClick={submit}>Save product</button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Name" value={f.values.name} onChange={f.set('name')} error={f.errors.name} />
        <SelectField label="Category" value={f.values.category} onChange={f.set('category')} error={f.errors.category} options={categories.map((c) => c.name)} />
        <TextField label="Price (৳)" type="number" min="0" value={f.values.price} onChange={f.set('price')} error={f.errors.price} />
        <TextField label="Cost (৳)" type="number" min="0" value={f.values.cost} onChange={f.set('cost')} error={f.errors.cost} hint="Used in profit & loss reports" />
        <TextField className="sm:col-span-2" label="Image URL" value={f.values.img} onChange={f.set('img')} error={f.errors.img} placeholder="https://…" />
        <TextAreaField className="sm:col-span-2" label="Description" value={f.values.desc} onChange={f.set('desc')} error={f.errors.desc} />
        <fieldset className="sm:col-span-2"><legend className="label">Available at branches <span className="font-normal text-ink-500">(none ticked = all branches)</span></legend>
          <div className="flex flex-wrap gap-x-4">{branches.map((b) => <CheckField key={b.id} label={b.name} checked={f.values.branchIds.includes(b.id)} onChange={(e) => f.setValues((v) => ({ ...v, branchIds: e.target.checked ? [...v.branchIds, b.id] : v.branchIds.filter((x) => x !== b.id) }))} />)}</div></fieldset>
        <CheckField label="Available for ordering" checked={f.values.available} onChange={f.set('available')} />
        <CheckField label="Pay First (payment before kitchen)" checked={f.values.payFirst} onChange={f.set('payFirst')} />
      </div>
      <h3 className="mb-2 mt-5 font-bold">Sizes, variants & add-ons</h3>
      <OptionsEditor value={f.values.options} onChange={(o) => f.setValues((v) => ({ ...v, options: o }))} />
      {f.errors.options && <p className="mt-2 text-sm font-medium text-red-600" role="alert">{f.errors.options}</p>}
    </Modal>
  )
}

function CategoryForm({ category, onClose }) {
  const { saveCategory } = useStore()
  const toast = useToast()
  const f = useForm({ name: category?.name || '' }, { name: [(v) => required(v, 'Category name')] })
  const submit = () => { if (!f.check()) return; const r = saveCategory({ id: category?.id, name: f.values.name }); if (!r.ok) { f.setErrors({ name: r.error }); return } toast.success(category ? 'Category renamed' : 'Category added'); onClose() }
  return (
    <Modal open onClose={onClose} title={category ? 'Edit category' : 'Add category'} footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={submit}>Save</button></>}>
      <TextField label="Category name" value={f.values.name} onChange={f.set('name')} error={f.errors.name} autoFocus />
    </Modal>
  )
}

export function MenuPage() {
  const { products, categories, deleteProduct, deleteCategory, branches } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const nav = useNavigate()
  const [tab, setTab] = useState('Products')
  const [cat, setCat] = useState('All')
  const [edit, setEdit] = useState(null)
  const [catEdit, setCatEdit] = useState(null)
  const del = async (p) => { if (await confirm({ title: 'Delete product?', message: `Delete “${p.name}”? Existing orders keep their history.` })) { deleteProduct(p.id); toast.success('Product deleted') } }
  return (
    <Simple title="Menu" subtitle="Categories, products, sizes and add-ons" actions={tab === 'Products' ? <button className="btn-primary" onClick={() => setEdit({})}>+ Product</button> : <button className="btn-primary" onClick={() => setCatEdit({})}>+ Category</button>}>
      <Tabs tabs={['Products', 'Categories']} value={tab} onChange={setTab} />
      {tab === 'Products' ? (
        <>
          <Tabs tabs={['All', ...categories.map((c) => c.name)]} value={cat} onChange={setCat} />
          <DataTable rows={products.filter((p) => cat === 'All' || p.category === cat)} searchKeys={['name', 'category']} initialSort={{ key: 'name', dir: 'asc' }} onRowClick={(p) => nav(`/owner/menu/${p.id}`)} empty="No products in this category."
            columns={[{ key: 'name', label: 'Product', sortable: true, render: (p) => <div className="flex items-center gap-3"><img src={p.img} alt="" loading="lazy" className="h-10 w-10 rounded-lg object-cover" />{p.name}</div> },
              { key: 'category', label: 'Category', sortable: true }, { key: 'branchIds', label: 'Branches', render: (p) => (p.branchIds?.length ? p.branchIds.map((id) => branches.find((b) => b.id === id)?.name || id).join(', ') : 'All') }, { key: 'price', label: 'Price', sortable: true, render: (p) => money(p.price) }, { key: 'options', label: 'Options', render: (p) => p.options.length, sortValue: (p) => p.options.length },
              { key: 'available', label: 'Availability', render: (p) => <Badge tone={p.available ? 'green' : 'red'}>{p.available ? 'Available' : 'Unavailable'}</Badge> },
              { key: 'act', label: '', render: (p) => <div className="flex gap-2"><button className="btn-ghost btn-sm" onClick={() => setEdit(p)}>Edit</button><button className="btn-ghost btn-sm text-red-600" onClick={() => del(p)}>Delete</button></div> }]} />
        </>
      ) : (
        <DataTable rows={categories.map((c) => ({ ...c, count: products.filter((p) => p.category === c.name).length }))} searchKeys={['name']} empty="No categories yet."
          columns={[{ key: 'name', label: 'Category', sortable: true }, { key: 'count', label: 'Products', sortable: true },
            { key: 'act', label: '', render: (c) => <div className="flex gap-2"><button className="btn-ghost btn-sm" onClick={() => setCatEdit(c)}>Edit</button>
              <button className="btn-ghost btn-sm text-red-600" onClick={async () => { if (await confirm({ title: 'Delete category?', message: `Delete “${c.name}”?` })) { const r = deleteCategory(c.id); r.ok ? toast.success('Category deleted') : toast.error(r.error) } }}>Delete</button></div> }]} />
      )}
      {edit && <ProductForm product={edit.id ? edit : null} onClose={() => setEdit(null)} />}
      {catEdit && <CategoryForm category={catEdit.id ? catEdit : null} onClose={() => setCatEdit(null)} />}
    </Simple>
  )
}

export function OwnerProductDetail() {
  const { id } = useParams()
  const { products, deleteProduct } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const [edit, setEdit] = useState(false)
  const p = products.find((x) => x.id === id)
  if (!p) return <Empty text="This product no longer exists." action="Back to menu" onAction={() => nav('/owner/menu')} />
  return (
    <Simple title={p.name} subtitle={`${p.category} · ${p.available ? 'Available' : 'Unavailable'}`} actions={<><Link to="/owner/menu" className="btn-ghost">← Menu</Link><Link to={`/site/product/${p.id}`} className="btn-ghost">View on website</Link><button className="btn-primary" onClick={() => setEdit(true)}>Edit</button>
      <button className="btn-danger" onClick={async () => { if (await confirm({ title: 'Delete product?', message: `Delete “${p.name}”?` })) { deleteProduct(p.id); toast.success('Product deleted'); nav('/owner/menu') } }}>Delete</button></>}>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-0 overflow-hidden"><img src={p.img} alt={p.name} className="h-72 w-full object-cover" /></Card>
        <Card className="space-y-4"><DefList items={[['Price', money(p.price)], ['Cost', money(p.cost)], ['Margin', `${Math.round(((p.price - p.cost) / p.price) * 100)}%`], ['Pay First', p.payFirst ? 'Yes' : 'No'], ['Description', p.desc]]} />
          <div><h2 className="mb-2 font-bold">Customization</h2>{p.options.length === 0 ? <p className="text-sm text-ink-500">No options.</p> : p.options.map((g) => (
            <p key={g.name} className="mb-1 text-sm"><b>{g.name}</b> <span className="text-ink-500">({g.type === 'single' ? 'one' : 'any'})</span>: {g.items.map((i) => `${i.label}${i.price ? ` +${money(i.price)}` : ''}`).join(', ')}</p>))}</div></Card>
      </div>
      {edit && <ProductForm product={p} onClose={() => setEdit(false)} />}
    </Simple>
  )
}
export { cx }
