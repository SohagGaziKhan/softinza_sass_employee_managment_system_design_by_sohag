import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Card, DataTable, DefList, Empty, SelectField, Stat, Tabs, TextAreaField, TextField, money, cx, useConfirm, useToast } from '../../components/ui.jsx'
import { useStore } from '../../state/StoreContext.jsx'
import { useForm } from '../../components/useForm.js'
import { useTabParam } from '../../components/hooks.js'
import { ProductGrid } from '../site/Site.jsx'
import { Simple } from '../shared.jsx'
import { CustomerCampaigns, CustomerPosts } from './Area.jsx'
import { Avatar } from '../../layouts/CustomerChrome.jsx'
import { CUSTOMER_SECTIONS } from '../../data/customerNav.js'
import { fmtDateTime, minutesAgo } from '../../lib/util.js'

const tabsOf = (key) => CUSTOMER_SECTIONS.find((s) => s.key === key).tabs.map(([value, label]) => ({ value, label }))
const origin = () => (typeof window !== 'undefined' ? window.location.origin : '')
async function copy(text, toast, msg = 'Copied to clipboard') {
  try { await navigator.clipboard.writeText(text); toast.success(msg) } catch { toast.error('Copy is blocked in this browser — select and copy the text manually') }
}

/* ---------------- Digital Menu ---------------- */
export function CustomerMenu() {
  const { products, categories, orders, myOrders } = useStore()
  const tabs = tabsOf('menu')
  const [tab, setTab] = useTabParam(tabs.map((t) => t.value), 'all')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [sort, setSort] = useState('default')
  const counts = useMemo(() => { const c = {}; orders.filter((o) => o.status !== 'cancelled').forEach((o) => o.items.forEach((i) => { c[i.productId] = (c[i.productId] || 0) + i.qty })); return c }, [orders])
  const myCats = useMemo(() => new Set(myOrders.flatMap((o) => o.items.map((i) => products.find((p) => p.id === i.productId)?.category)).filter(Boolean)), [myOrders, products])
  const myIds = useMemo(() => new Set(myOrders.flatMap((o) => o.items.map((i) => i.productId))), [myOrders])
  const popularIds = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id]) => id)
  const recIds = products.filter((p) => p.available && myCats.has(p.category) && !myIds.has(p.id)).map((p) => p.id)
  const inTab = (p) => (tab === 'popular' ? popularIds.includes(p.id) : tab === 'recommended' ? recIds.includes(p.id) : true)
  const rank = tab === 'popular' ? (a, b) => (counts[b.id] || 0) - (counts[a.id] || 0) : null
  return (
    <Simple title="Digital Menu" subtitle="Browse, customise and add to your cart">
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'recommended' && <p className="mb-3 text-sm text-ink-500">{recIds.length ? 'Dishes from categories you have ordered before, that you have not tried yet.' : 'Order a few dishes and we will suggest similar ones. Nothing to recommend yet.'}</p>}
      {tab === 'popular' && <p className="mb-3 text-sm text-ink-500">Most-ordered dishes across the restaurant.</p>}
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_11rem_12rem_auto]">
        <input className="input" type="search" aria-label="Search food" placeholder="Search food…" value={q} onChange={(e) => setQ(e.target.value)} />
        <SelectField aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)} options={['All', ...categories.map((c) => c.name)]} />
        <SelectField aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} options={[{ value: 'default', label: 'Sort: Featured' }, { value: 'low', label: 'Price: low to high' }, { value: 'high', label: 'Price: high to low' }, { value: 'name', label: 'Name A–Z' }]} />
        {(q || cat !== 'All' || sort !== 'default') && <button className="btn-ghost" onClick={() => { setQ(''); setCat('All'); setSort('default') }}>Clear</button>}
      </div>
      <ProductGrid sort={sort === 'default' && rank ? rank : sort} filter={(p) => inTab(p) && (cat === 'All' || p.category === cat) && (!q || `${p.name} ${p.desc}`.toLowerCase().includes(q.toLowerCase()))} />
    </Simple>
  )
}

/* ---------------- Rewards & Engagement ---------------- */
export function CustomerRewards() {
  const { submissions, campaigns, customers, currentCustomer: me } = useStore()
  const toast = useToast()
  const tabs = tabsOf('rewards')
  const [tab, setTab] = useTabParam(tabs.map((t) => t.value), 'overview')
  const mine = submissions.filter((s) => s.customerId === me.id).map((s) => ({ ...s, camp: campaigns.find((c) => c.id === s.campaignId) }))
  const earned = mine.filter((s) => s.status === 'Approved')
  const referred = customers.filter((c) => c.referredBy === me.id)
  const link = `${origin()}/register?ref=${me.id}`
  return (
    <Simple title="Rewards & Engagement" subtitle="Discounts you earned and people you invited">
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'overview' && (<>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Discounts earned" value={earned.length} tone="text-emerald-600" /><Stat label="Awaiting review" value={mine.filter((s) => s.status === 'Pending').length} tone="text-amber-600" /><Stat label="Referred visitors" value={referred.length} /><Stat label="Reward points" value="—" hint="No points programme is configured" /></div>
        <Card className="mt-4"><h2 className="font-bold">How you earn</h2><p className="mt-1 text-sm text-ink-500">Share the restaurant on social media from <Link className="font-semibold text-brand-700 underline" to="/customer/share">Share & Save</Link>. When the owner approves your post, the campaign discount appears under My rewards.</p></Card></>)}
      {tab === 'rewards' && (earned.length === 0 ? <Empty text="No rewards yet. Submit a post for an active campaign to earn a discount." /> :
        <div className="grid gap-3 md:grid-cols-2">{earned.map((s) => (
          <Card key={s.id} className="border-l-4 border-emerald-500"><div className="flex items-start justify-between gap-2"><div><p className="font-bold">{s.camp?.name || 'Campaign'}</p><p className="text-xs text-ink-500">{s.platform} · approved</p></div><Badge tone="green">{s.camp?.discount}% off</Badge></div>
            {s.camp?.coupon && <p className="mt-3 text-sm">Coupon: <b className="rounded bg-ink-100 px-2 py-0.5 font-mono">{s.camp.coupon}</b></p>}
            <Link to="/site/cart" className="btn-primary btn-sm mt-3 inline-flex">Use in cart</Link></Card>))}</div>)}
      {tab === 'referral' && (
        <Card className="max-w-xl space-y-3"><h2 className="font-bold">Your referral link</h2>
          <p className="text-sm text-ink-500">Friends who register through this link are listed under Referred visitors.</p>
          <input className="input font-mono text-xs" readOnly aria-label="Referral link" value={link} onFocus={(e) => e.target.select()} />
          <div className="flex flex-wrap gap-2"><button className="btn-primary" onClick={() => copy(link, toast, 'Referral link copied')}>Copy link</button>
            <a className="btn-ghost" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`Join me at our favourite restaurant: ${link}`)}`}>Share on WhatsApp</a></div>
          <p className="text-xs text-ink-500">Referral reward amounts are not configured in this demo, so none are promised or shown.</p></Card>)}
      {tab === 'referred' && <DataTable rows={referred} empty="Nobody has registered through your link yet." searchKeys={['name']} columns={[{ key: 'name', label: 'Visitor', sortable: true }, { key: 'joined', label: 'Joined', sortable: true }, { key: 'status', label: 'Status', render: (c) => <Badge tone="green">{c.status}</Badge> }]} />}
      {tab === 'history' && <DataTable rows={[...mine.map((s) => ({ id: s.id, at: s.at, what: `Post for “${s.camp?.name || 'campaign'}” (${s.platform})`, result: s.status })), ...referred.map((c) => ({ id: c.id, at: new Date(c.joined).getTime(), what: `${c.name} registered with your link`, result: 'Joined' }))]} empty="No rewards activity yet." initialSort={{ key: 'at', dir: 'desc' }}
        columns={[{ key: 'at', label: 'Date', sortable: true, render: (r) => fmtDateTime(r.at) }, { key: 'what', label: 'Activity' }, { key: 'result', label: 'Result', render: (r) => <Badge>{r.result}</Badge> }]} />}
    </Simple>
  )
}

/* ---------------- Social Feed ---------------- */
function PostCard({ p, me, onDelete }) {
  const { toggleLike, addComment } = useStore()
  const toast = useToast()
  const [text, setText] = useState('')
  const [showC, setShowC] = useState(false)
  const liked = p.likes.includes(me.id)
  const share = async () => {
    const url = `${origin()}/site/gallery`
    if (navigator.share) { try { await navigator.share({ title: 'Spice Garden', text: p.caption, url }); return } catch { /* cancelled */ } }
    copy(`${p.caption} ${url}`, toast, 'Post link copied')
  }
  return (
    <Card className="overflow-hidden p-0">
      <div className="flex items-center gap-3 p-3"><Avatar me={{ name: p.author, avatar: p.customerId === me.id ? me.avatar : undefined }} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{p.author}</p><p className="text-xs text-ink-500">{minutesAgo(p.at) < 60 * 24 ? `${Math.max(1, Math.round(minutesAgo(p.at) / 60))}h ago` : fmtDateTime(p.at)}</p></div>
        {onDelete && <button className="btn-ghost btn-sm text-red-600" onClick={onDelete}>Delete</button>}</div>
      <img src={p.img} alt={p.caption} loading="lazy" className="max-h-[420px] w-full object-cover" />
      <div className="space-y-2 p-3"><p className="text-sm">{p.caption}</p>
        <div className="flex items-center gap-2"><button className={cx('btn-ghost btn-sm min-h-[40px]', liked && 'ring-2 ring-red-300')} aria-pressed={liked} onClick={() => toggleLike(p.id, me.id)}>{liked ? '❤️' : '🤍'} {p.likes.length}</button>
          <button className="btn-ghost btn-sm min-h-[40px]" aria-expanded={showC} onClick={() => setShowC(!showC)}>💬 {p.comments.length}</button><button className="btn-ghost btn-sm min-h-[40px]" onClick={share}>↗ Share</button></div>
        {showC && <div className="space-y-2 border-t border-ink-100 pt-2">{p.comments.map((c) => <p key={c.id} className="text-sm"><b>{c.author}</b> {c.text}</p>)}
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const r = addComment(p.id, { customerId: me.id, author: me.name, text }); r.ok ? setText('') : toast.error(r.error) }}><input className="input" aria-label="Write a comment" placeholder="Write a comment…" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn-primary btn-sm">Post</button></form></div>}
      </div>
    </Card>
  )
}

function CreatePost({ me, onDone }) {
  const { addPost } = useStore()
  const toast = useToast()
  const [img, setImg] = useState('')
  const [err, setErr] = useState('')
  const [caption, setCaption] = useState('')
  const pick = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return setErr('Choose an image file')
    if (file.size > 250000) return setErr('Image must be under 250 KB')
    const r = new FileReader(); r.onload = () => { setErr(''); setImg(r.result) }; r.readAsDataURL(file)
  }
  const publish = () => { const r = addPost({ customerId: me.id, author: me.name, img, caption }); if (!r.ok) return toast.error(r.error); toast.success('Post published'); setImg(''); setCaption(''); onDone() }
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 [&>*]:min-w-0">
      <Card className="space-y-3"><h2 className="font-bold">Create a post</h2>
        <div><label className="label" htmlFor="post-img">Photo</label><input id="post-img" type="file" accept="image/*" className="w-full max-w-full text-sm" onChange={pick} />{err && <p className="text-xs font-medium text-red-600" role="alert">{err}</p>}</div>
        <TextAreaField label="Caption" rows={3} value={caption} onChange={(e) => setCaption(e.target.value)} />
        <button className="btn-primary w-full" disabled={!img || caption.trim().length < 3} onClick={publish}>Publish</button>
        <p className="text-xs text-ink-500">Demo: posts are stored in this browser only.</p></Card>
      <div><p className="label mb-1">Preview</p>{img || caption ? <PostCard p={{ id: 'preview', customerId: me.id, author: me.name, img: img || 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', caption: caption || 'Your caption…', at: Date.now(), likes: [], comments: [] }} me={me} /> : <Empty text="Add a photo and caption to see a preview." />}</div>
    </div>
  )
}

export function CustomerFeed() {
  const { feed, deletePost, currentCustomer: me } = useStore()
  const confirm = useConfirm()
  const toast = useToast()
  const tabs = tabsOf('feed')
  const [tab, setTab] = useTabParam(tabs.map((t) => t.value), 'explore')
  const del = async (p) => { if (await confirm({ title: 'Delete this post?', message: 'This removes it from the feed.' })) { deletePost(p.id); toast.success('Post deleted') } }
  const list = tab === 'mine' ? feed.filter((p) => p.customerId === me.id) : feed
  return (
    <Simple title="Social Feed" subtitle="Share your restaurant moments">
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'create' ? <CreatePost me={me} onDone={() => setTab('mine')} /> : list.length === 0 ? <Empty text={tab === 'mine' ? 'You have not posted yet.' : 'No posts yet. Be the first to share one!'} /> : (
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-4 md:grid-cols-2">{list.map((p) => <PostCard key={p.id} p={p} me={me} onDelete={p.customerId === me.id ? () => del(p) : undefined} />)}</div>)}
    </Simple>
  )
}

/* ---------------- Share & Save ---------------- */
export function CustomerShare() {
  const { campaigns, settings, submissions, currentCustomer: me } = useStore()
  const toast = useToast()
  const tabs = tabsOf('share')
  const [tab, setTab] = useTabParam(tabs.map((t) => t.value), 'share')
  const link = `${origin()}/`
  const caption = `Loving the food at ${settings.name}! ${link}`
  const active = campaigns.filter((c) => c.status === 'Active')
  const mine = submissions.filter((s) => s.customerId === me.id)
  return (
    <Simple title="Share & Save" subtitle="Post about us, submit your link, get the owner’s discount">
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'share' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="space-y-3"><h2 className="font-bold">Share the restaurant</h2>
            <input className="input font-mono text-xs" readOnly aria-label="Restaurant link" value={link} onFocus={(e) => e.target.select()} />
            <div className="grid grid-cols-2 gap-2"><button className="btn-primary" onClick={() => copy(link, toast, 'Restaurant link copied')}>Copy link</button><button className="btn-ghost" onClick={() => copy(caption, toast, 'Caption copied')}>Copy caption</button></div>
            <p className="label">Share on</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3"><a className="btn-ghost justify-center" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(caption)}`}>WhatsApp</a>
              <a className="btn-ghost justify-center" target="_blank" rel="noreferrer" href="https://www.instagram.com/" onClick={() => copy(caption, toast, 'Caption copied — paste it into your Instagram post')}>Instagram</a>
              <a className="btn-ghost justify-center" target="_blank" rel="noreferrer" href="https://www.tiktok.com/" onClick={() => copy(caption, toast, 'Caption copied — paste it into your TikTok post')}>TikTok</a></div>
            <p className="text-xs text-ink-500">Instagram and TikTok cannot be pre-filled from a web page, so we copy the caption for you to paste.</p></Card>
          <Card><h2 className="mb-2 font-bold">Discount rules</h2>{active.length === 0 ? <Empty text="No campaign is running right now." /> : <ul className="space-y-3 text-sm">{active.map((c) => <li key={c.id} className="rounded-lg bg-brand-50 p-3"><b>{c.name}</b> — {c.discount}% off<p className="text-xs text-ink-500">Platforms: {c.platforms.join(', ')}{settings.publicity?.minViews ? ` · at least ${settings.publicity.minViews} views` : ''}{settings.publicity?.requirePublic ? ' · post must be public' : ''} · valid {c.start} to {c.end}</p></li>)}</ul>}
            <p className="mt-3 text-xs text-ink-500">Set by the restaurant owner. Discounts apply only after your post is approved.</p></Card>
        </div>)}
      {tab === 'offers' && <CustomerCampaigns embedded />}
      {tab === 'history' && <><div className="mb-3 text-sm text-ink-500">{mine.length} submission{mine.length === 1 ? '' : 's'} so far.</div><CustomerPosts embedded /></>}
    </Simple>
  )
}

/* ---------------- Tip Staff ---------------- */
export function CustomerTips() {
  const { staff, tips, settings, addTip, currentCustomer: me } = useStore()
  const toast = useToast()
  const tabs = tabsOf('tips')
  const [tab, setTab] = useTabParam(tabs.map((t) => t.value), 'give')
  const online = Object.entries(settings.payMethods).filter(([k, on]) => on && k !== 'cash').map(([k]) => k)
  const f = useForm({ role: 'Waiter', staff: '', amount: '', method: 'cash', note: '' }, { staff: [(v) => (v ? '' : 'Choose who to tip')], amount: [(v) => (Number(v) >= 10 ? '' : 'Minimum tip is ৳10')] })
  const pool = staff.filter((s) => s.role === f.values.role && s.status !== 'Inactive')
  const mine = tips.filter((t) => t.customerId === me.id)
  const submit = () => { if (!f.check()) return; const r = addTip({ customerId: me.id, ...f.values }); if (!r.ok) return toast.error(r.error); toast.success(f.values.method === 'cash' ? 'Tip recorded — please hand the cash to your staff member' : 'Tip request recorded — it stays unconfirmed until payment is received'); f.reset(); setTab('history') }
  return (
    <Simple title="Tip Staff" subtitle="Say thanks to your waiter or chef">
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'give' ? (
        <Card className="max-w-xl space-y-3">
          <SelectField label="Tip a" value={f.values.role} onChange={(e) => { f.set('role')(e); f.set('staff')({ target: { value: '' } }) }} options={['Waiter', 'Chef']} />
          <SelectField label={`Select ${f.values.role.toLowerCase()}`} value={f.values.staff} onChange={f.set('staff')} error={f.errors.staff} options={[{ value: '', label: `Choose a ${f.values.role.toLowerCase()}…` }, ...pool.map((s) => ({ value: s.name, label: s.name }))]} />
          <div><p className="label mb-1">Amount</p><div className="mb-2 flex flex-wrap gap-2">{[50, 100, 200, 500].map((a) => <button key={a} type="button" className={cx('btn-ghost min-h-[44px]', Number(f.values.amount) === a && 'ring-2 ring-brand-500')} onClick={() => f.set('amount')({ target: { value: String(a) } })}>{money(a)}</button>)}</div>
            <TextField label="Or enter an amount" type="number" min="10" value={f.values.amount} onChange={f.set('amount')} error={f.errors.amount} /></div>
          <SelectField label="Payment method" value={f.values.method} onChange={f.set('method')} options={[{ value: 'cash', label: 'Cash (hand to staff)' }, ...online.map((m) => ({ value: m, label: `${m[0].toUpperCase()}${m.slice(1)} (online)` }))]} />
          <TextField label="Message (optional)" value={f.values.note} onChange={f.set('note')} />
          <button className="btn-primary w-full" onClick={submit}>Send tip</button>
          <p className="text-xs text-ink-500">There is no payment gateway in this demo: online tips are saved as “awaiting payment confirmation” and are only counted once the restaurant confirms receipt. Cash tips are counted when the staff member marks them received.</p>
        </Card>) : (
        <DataTable rows={mine} empty="You have not tipped anyone yet." searchKeys={['staff', 'status']} initialSort={{ key: 'date', dir: 'desc' }}
          columns={[{ key: 'date', label: 'Date', sortable: true }, { key: 'staff', label: 'Staff', sortable: true }, { key: 'role', label: 'Role' }, { key: 'amount', label: 'Amount', sortable: true, render: (t) => money(t.amount) }, { key: 'source', label: 'Method', render: (t) => `${t.method || t.source}` }, { key: 'status', label: 'Status', render: (t) => <Badge tone={t.status === 'Received' ? 'green' : 'amber'}>{t.status}</Badge> }]} />)}
    </Simple>
  )
}
