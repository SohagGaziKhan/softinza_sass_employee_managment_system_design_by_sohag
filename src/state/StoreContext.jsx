import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import * as M from '../data/mock.js'
import { checkPayment, computeTotals, enrichOrder, needsPaymentBeforeKitchen } from '../lib/billing.js'
import { addDays, daysBetween, iso, today, uid } from '../lib/util.js'

// ---------------------------------------------------------------------------------------------
// UI-only shared demo state. Every role reads/writes the same db so workflows can be demonstrated
// end-to-end. When wiring to a real backend, replace the action bodies with your existing Services.
// ---------------------------------------------------------------------------------------------
const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

const DB_KEY = 'tableos-demo-db-v2'
const SESSION_KEY = 'tableos-demo-session-v2'
const THEME_KEY = 'tableos-demo-theme'
const MODE_KEY = 'tableos-demo-mode'

const read = (key, fallback) => {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback } catch { return fallback }
}
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage unavailable */ } }

function freshDb() {
  return {
    settings: M.defaultSettings, permissions: M.defaultPermissions, categories: M.initialCategories, products: M.initialProducts,
    branches: M.initialBranches, tables: M.initialTables, customers: M.initialCustomers, staff: M.initialStaff,
    inventory: M.initialInventory, movements: M.initialMovements, shortages: [], campaigns: M.initialCampaigns,
    submissions: M.initialSubmissions, leaves: M.initialLeaves, bookings: M.initialBookings, tickets: M.initialTickets,
    reviews: M.initialReviews, floors: M.initialFloors, subscriptions: M.initialSubscriptions, tips: M.initialTips, feed: M.initialFeed, notifications: M.initialNotifications(), orders: M.initialLiveOrders(), seq: 1043,
  }
}
function loadDb() {
  const saved = read(DB_KEY, null)
  const db = saved && saved.v === 2 ? { ...freshDb(), ...saved.db } : freshDb()
  // history is regenerated (relative to today) rather than stored
  return { ...db, orders: [...db.orders.filter((o) => !o.id.startsWith('H-')), ...M.buildHistory(db.settings)] }
}

const ok = (extra = {}) => ({ ok: true, ...extra })
const fail = (error) => ({ ok: false, error })

export function StoreProvider({ children }) {
  const [db, setDb] = useState(loadDb)
  const dbRef = useRef(db)
  dbRef.current = db
  const [session, setSession] = useState(() => read(SESSION_KEY, { customerId: null, guestOrderIds: [] }))
  const [theme, setThemeState] = useState(() => read(THEME_KEY, 'ember'))
  const [mode, setMode] = useState(() => read(MODE_KEY, 'light'))
  const [lang, setLangState] = useState(() => read('tableos-demo-lang', 'en'))
  useEffect(() => { write('tableos-demo-lang', lang); document.documentElement.lang = lang }, [lang])
  useEffect(() => { write(MODE_KEY, mode); document.documentElement.dataset.mode = mode }, [mode])
  const [cart, setCart] = useState([])
  const [coupon, setCoupon] = useState(null)

  useEffect(() => {
    const live = { ...db, orders: db.orders.filter((o) => !o.id.startsWith('H-')) }
    write(DB_KEY, { v: 2, db: live })
  }, [db])
  useEffect(() => write(SESSION_KEY, session), [session])
  useEffect(() => {
    write(THEME_KEY, theme)
    document.documentElement.dataset.theme = theme
  }, [theme])

  const mutate = useCallback((fn) => setDb((prev) => fn(prev)), [])
  const withNote = (d, audience, text) => ({ ...d, notifications: [{ id: uid('n'), audience, text, read: false, at: Date.now() }, ...d.notifications] })
  const patchOrder = (d, id, patch) => ({ ...d, orders: d.orders.map((o) => (o.id === id ? { ...o, ...patch } : o)) })
  const upsert = (list, item) => (list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? { ...x, ...item } : x)) : [item, ...list])

  const orders = useMemo(
    () => db.orders.map((o) => ({ ...o, date: iso(o.createdAt), ...enrichOrder(o, db.settings) })).sort((a, b) => b.createdAt - a.createdAt),
    [db.orders, db.settings],
  )
  const orderById = (id) => orders.find((o) => o.id === id)
  const currentCustomer = db.customers.find((c) => c.id === session.customerId) || null
  const myOrders = useMemo(
    () => orders.filter((o) => (session.customerId && o.customerId === session.customerId) || session.guestOrderIds.includes(o.id)),
    [orders, session],
  )

  // ---------- orders ----------
  const actions = {
    verifyAndForward(id) {
      const o = orderById(id)
      if (!o) return fail('Order not found')
      if (needsPaymentBeforeKitchen(o)) return fail('Pay First: payment is required before this order can go to the kitchen')
      mutate((d) => {
        let n = patchOrder(d, id, { status: 'verified', kitchen: 'new', verifiedAt: Date.now() })
        n = withNote(n, 'chef', `New order ${id} for table ${o.table} sent to kitchen`)
        if (o.customerId) n = withNote(n, `customer:${o.customerId}`, `Order ${id} was confirmed by the waiter`)
        return n
      })
      return ok()
    },
    setKitchen(id, kitchen) {
      const o = orderById(id)
      mutate((d) => {
        let n = patchOrder(d, id, kitchen === 'ready' ? { kitchen, readyAt: Date.now() } : { kitchen })
        if (kitchen === 'ready') {
          n = withNote(n, 'waiter', `Order ${id} is ready for table ${o?.table}`)
          if (o?.customerId) n = withNote(n, `customer:${o.customerId}`, `Order ${id} is ready`)
        }
        return n
      })
    },
    deliver(id) {
      const o = orderById(id)
      mutate((d) => {
        let n = patchOrder(d, id, { status: 'delivered', kitchen: 'completed' })
        if (o?.customerId) n = withNote(n, `customer:${o.customerId}`, `Order ${id} was delivered. Enjoy your meal!`)
        return n
      })
    },
    assignRider(id, rider) { mutate((d) => patchOrder(d, id, { rider })) },
    cancelOrder(id) { mutate((d) => patchOrder(d, id, { status: 'cancelled', kitchen: 'none' })) },
    deleteOrder(id) { mutate((d) => ({ ...d, orders: d.orders.filter((o) => o.id !== id) })) },
    addPayment(id, { amount, method, shareLabel }) {
      const o = orderById(id)
      if (!o) return fail('Order not found')
      const err = checkPayment(o.balance, amount)
      if (err) return fail(err)
      mutate((d) => {
        let n = patchOrder(d, id, { payments: [...(d.orders.find((x) => x.id === id).payments || []), { id: uid('pm'), amount: Number(amount), method, at: Date.now(), shareLabel }] })
        const left = o.balance - Number(amount)
        if (o.customerId) n = withNote(n, `customer:${o.customerId}`, left === 0 ? `Payment confirmed for ${id}` : `Payment received for ${id}. Remaining ${left}`)
        if (left === 0) n = withNote(n, 'waiter', `Order ${id} is fully paid`)
        return n
      })
      return ok({ remaining: o.balance - Number(amount) })
    },
    placeOrder({ table = '—', source = 'qr', items, discount = 0, staffCreated = false, customerId, guestName, branchId = 'b1', collect }) {
      const id = `ORD-${dbRef.current.seq}`
      const settings = dbRef.current.settings
      const payFirst = settings.payMode === 'first' || items.some((i) => dbRef.current.products.find((p) => p.id === i.productId)?.payFirst)
      const cid = customerId === undefined ? session.customerId : customerId
      const base = { id, table, source, branchId, customerId: cid || null, createdAt: Date.now(), discount, payFirst, payments: [], items }
      const total = computeTotals(items, settings, discount).total
      if (collect) base.payments = [{ id: uid('pm'), amount: total, method: collect, at: Date.now() }]
      const paid = !!collect
      const goKitchen = staffCreated && (!payFirst || paid)
      const order = { ...base, status: goKitchen ? 'verified' : 'new', kitchen: goKitchen ? 'new' : 'none', verifiedAt: goKitchen ? Date.now() : undefined }
      mutate((d) => {
        let n = { ...d, orders: [order, ...d.orders], seq: d.seq + 1 }
        if (goKitchen) n = withNote(n, 'chef', `New order ${id} for table ${table} sent to kitchen`)
        else n = withNote(n, 'waiter', `${payFirst ? 'Pay First order' : 'New order'} ${id} (${table}) needs attention`)
        if (!staffCreated && source.startsWith('web')) n = withNote(n, 'owner', `New website order ${id}`)
        if (cid) n = withNote(n, `customer:${cid}`, `Order ${id} placed successfully`)
        if (source === 'qr' && table !== '—') n = { ...n, tables: n.tables.map((t) => (t.name === table && t.status === 'available' ? { ...t, status: 'occupied' } : t)) }
        if (guestName && !cid) n = { ...n, customers: [{ id: uid('c'), name: guestName, type: 'Guest', email: '', password: '', phone: '—', addresses: [], status: 'Active', joined: today(), notes: '' }, ...n.customers] }
        return n
      })
      if (!staffCreated) setSession((s) => ({ ...s, guestOrderIds: [id, ...s.guestOrderIds] }))
      return id
    },

    // ---------- tables ----------
    setTable(id, status) { mutate((d) => ({ ...d, tables: d.tables.map((t) => (t.id === id ? { ...t, status } : t)) })) },
    confirmLeft(id) { mutate((d) => ({ ...d, tables: d.tables.map((t) => (t.id === id ? { ...t, status: 'cleaning' } : t)) })) },
    saveTable(t) {
      if (!t.id && dbRef.current.tables.some((x) => x.name.toLowerCase() === t.name.toLowerCase() && x.branchId === t.branchId)) return fail('A table with this name already exists in the branch')
      mutate((d) => ({ ...d, tables: upsert(d.tables, { status: 'available', ...t, id: t.id || uid('t') }) }))
      return ok()
    },
    deleteTable(id) {
      const t = dbRef.current.tables.find((x) => x.id === id)
      if (['occupied', 'billing'].includes(t?.status)) return fail('This table has an active session')
      mutate((d) => ({ ...d, tables: d.tables.filter((x) => x.id !== id) }))
      return ok()
    },

    // ---------- menu ----------
    saveProduct(p) {
      const dup = dbRef.current.products.some((x) => x.id !== p.id && x.name.trim().toLowerCase() === p.name.trim().toLowerCase())
      if (dup) return fail('A product with this name already exists')
      const id = p.id || uid('p')
      mutate((d) => ({ ...d, products: upsert(d.products, { ...p, id }) }))
      return ok({ id })
    },
    deleteProduct(id) { mutate((d) => ({ ...d, products: d.products.filter((p) => p.id !== id) })) },
    saveCategory({ id, name }) {
      const nm = name.trim()
      if (dbRef.current.categories.some((c) => c.id !== id && c.name.toLowerCase() === nm.toLowerCase())) return fail('This category already exists')
      mutate((d) => {
        const old = d.categories.find((c) => c.id === id)
        return {
          ...d,
          categories: id ? d.categories.map((c) => (c.id === id ? { ...c, name: nm } : c)) : [...d.categories, { id: uid('cat'), name: nm }],
          products: old ? d.products.map((p) => (p.category === old.name ? { ...p, category: nm } : p)) : d.products,
        }
      })
      return ok()
    },
    deleteCategory(id) {
      const c = dbRef.current.categories.find((x) => x.id === id)
      if (dbRef.current.products.some((p) => p.category === c?.name)) return fail('Move or delete the products in this category first')
      mutate((d) => ({ ...d, categories: d.categories.filter((x) => x.id !== id) }))
      return ok()
    },

    // ---------- customers & auth ----------
    saveCustomer(c) {
      if (c.email && dbRef.current.customers.some((x) => x.id !== c.id && x.email.toLowerCase() === c.email.toLowerCase())) return fail('Another customer already uses this email')
      mutate((d) => ({ ...d, customers: upsert(d.customers, c) }))
      return ok()
    },
    login(email, password) {
      const c = dbRef.current.customers.find((x) => x.type === 'Registered' && x.email.toLowerCase() === email.trim().toLowerCase())
      if (!c || c.password !== password) return fail('Incorrect email or password')
      if (c.status !== 'Active') return fail('This account is disabled')
      setSession((s) => ({ ...s, customerId: c.id }))
      return ok({ customer: c })
    },
    register({ name, email, phone, password, ref }) {
      if (dbRef.current.customers.some((x) => x.email && x.email.toLowerCase() === email.trim().toLowerCase())) return fail('An account with this email already exists')
      const c = { id: uid('c'), name: name.trim(), type: 'Registered', email: email.trim(), password, phone: phone.trim(), addresses: [], status: 'Active', joined: today(), notes: '', referredBy: dbRef.current.customers.some((x) => x.id === ref) ? ref : undefined }
      mutate((d) => withNote({ ...d, customers: [c, ...d.customers] }, `customer:${c.id}`, 'Welcome to the restaurant! Browse our menu and campaigns.'))
      setSession((s) => ({ ...s, customerId: c.id }))
      return ok({ customer: c })
    },
    logout() { setSession((s) => ({ ...s, customerId: null })) },
    changePassword(id, oldPw, newPw) {
      const c = dbRef.current.customers.find((x) => x.id === id)
      if (!c || c.password !== oldPw) return fail('Current password is incorrect')
      mutate((d) => ({ ...d, customers: d.customers.map((x) => (x.id === id ? { ...x, password: newPw } : x)) }))
      return ok()
    },

    // ---------- campaigns ----------
    saveCampaign(c) {
      const id = c.id || uid('cm')
      mutate((d) => {
        let n = { ...d, campaigns: upsert(d.campaigns, { ...c, id }) }
        if (!c.id && c.status === 'Active') n = d.customers.filter((x) => x.type === 'Registered').reduce((acc, cu) => withNote(acc, `customer:${cu.id}`, `New campaign: ${c.name} — ${c.discount}% off`), n)
        return n
      })
      return ok({ id })
    },
    deleteCampaign(id) { mutate((d) => ({ ...d, campaigns: d.campaigns.filter((c) => c.id !== id), submissions: d.submissions.filter((s) => s.campaignId !== id) })) },
    setCampaignStatus(id, status) { mutate((d) => ({ ...d, campaigns: d.campaigns.map((c) => (c.id === id ? { ...c, status } : c)) })) },
    submitCampaign({ campaignId, customerId, platform, link, screenshot, isPublic }) {
      const d = dbRef.current
      const c = d.campaigns.find((x) => x.id === campaignId)
      if (!c || c.status !== 'Active') return fail('This campaign is not active')
      if (!c.platforms.includes(platform)) return fail(`${platform} is not supported for this campaign`)
      if (d.settings.publicity.requirePublic && !isPublic) return fail('Only public posts are accepted')
      const norm = (s) => s.trim().toLowerCase().replace(/\/$/, '')
      if (d.submissions.some((s) => norm(s.link) === norm(link))) return fail('This post link has already been submitted')
      mutate((db2) => withNote({ ...db2, submissions: [{ id: uid('sb'), campaignId, customerId, platform, link: link.trim(), screenshot, isPublic, status: 'Pending', note: '', at: Date.now() }, ...db2.submissions] }, 'owner', `New campaign submission for ${c.name}`))
      return ok()
    },
    reviewSubmission(id, status, note = '') {
      const s = dbRef.current.submissions.find((x) => x.id === id)
      const c = dbRef.current.campaigns.find((x) => x.id === s?.campaignId)
      mutate((d) => withNote({ ...d, submissions: d.submissions.map((x) => (x.id === id ? { ...x, status, note } : x)) }, `customer:${s.customerId}`, `Your ${s.platform} post for ${c?.name} was ${status.toLowerCase()}${status === 'Approved' ? ` — ${c?.discount}% discount earned` : ''}`))
    },

    // ---------- staff / leave / permissions ----------
    saveStaff(s) {
      if (s.email && dbRef.current.staff.some((x) => x.id !== s.id && x.email.toLowerCase() === s.email.toLowerCase())) return fail('Another staff member already uses this email')
      mutate((d) => ({ ...d, staff: upsert(d.staff, { ...s, id: s.id || uid('s') }) }))
      return ok()
    },
    requestLeave(l) { mutate((d) => withNote({ ...d, leaves: [{ id: uid('l'), status: 'Pending', ...l }, ...d.leaves] }, 'owner', `${l.staff} requested leave (${l.from} → ${l.to})`)) },
    setLeaveStatus(id, status) { mutate((d) => ({ ...d, leaves: d.leaves.map((l) => (l.id === id ? { ...l, status } : l)) })) },
    savePermissions(permissions) { mutate((d) => ({ ...d, permissions })) },
    can(role, perm) { return role === 'Owner' ? true : !!dbRef.current.permissions[role]?.[perm] },

    // ---------- bookings ----------
    requestBooking({ customerId, customer, date, time, guests, note, phone, occasion, seat, table }) {
      const id = `B-${222 + dbRef.current.bookings.length}`
      mutate((d) => withNote({ ...d, bookings: [{ id, customerId, customer, date, time, guests: Number(guests), table: '', preferredTable: table || '', phone: phone || '', occasion: occasion || '', seat: seat || '', status: 'Pending', note }, ...d.bookings] }, 'owner', `Booking ${id} awaiting confirmation`))
      return id
    },
    setBookingStatus(id, status, table) {
      const b = dbRef.current.bookings.find((x) => x.id === id)
      mutate((d) => {
        let n = { ...d, bookings: d.bookings.map((x) => (x.id === id ? { ...x, status, table: table ?? x.table } : x)) }
        if (b?.customerId) n = withNote(n, `customer:${b.customerId}`, `Your booking ${id} was ${status.toLowerCase()}`)
        return n
      })
    },

    // ---------- inventory ----------
    addIngredient(i) { mutate((d) => ({ ...d, inventory: [...d.inventory, { ...i, id: uid('i'), stock: Number(i.stock) || 0, min: Number(i.min) || 0 }] })) },
    saveIngredient(i) {
      const name = (i.name || '').trim()
      if (!name) return fail('Name is required')
      if (dbRef.current.inventory.some((x) => x.id !== i.id && x.name.toLowerCase() === name.toLowerCase())) return fail('An ingredient with this name already exists')
      mutate((d) => ({ ...d, inventory: upsert(d.inventory, { ...i, name, id: i.id || uid('i'), stock: Number(i.stock) || 0, min: Number(i.min) || 0, price: i.price === '' || i.price == null ? null : Number(i.price) }) }))
      return ok()
    },
    stockIn({ itemId, qty, note, price, by = 'Owner' }) {
      const q = Number(qty)
      if (!(q > 0)) return fail('Quantity must be greater than 0')
      if (price !== undefined && price !== '' && !(Number(price) >= 0)) return fail('Unit price cannot be negative')
      mutate((d) => {
        const item = d.inventory.find((i) => i.id === itemId)
        const balance = item.stock + q
        const unit = price === undefined || price === '' ? null : Number(price)
        return { ...d, inventory: d.inventory.map((i) => (i.id === itemId ? { ...i, stock: balance, price: unit ?? i.price ?? null } : i)), movements: [{ id: uid('m'), itemId, type: 'in', qty: q, price: unit, note, by, at: Date.now(), balance }, ...d.movements] }
      })
      return ok()
    },
    adjustStock({ itemId, newQty, note, by = 'Owner' }) {
      const q = Number(newQty)
      if (!(q >= 0)) return fail('Stock cannot be negative')
      mutate((d) => {
        const item = d.inventory.find((i) => i.id === itemId)
        const diff = q - item.stock
        return { ...d, inventory: d.inventory.map((i) => (i.id === itemId ? { ...i, stock: q } : i)), movements: [{ id: uid('m'), itemId, type: diff >= 0 ? 'adjust+' : 'adjust-', qty: Math.abs(diff), note, by, at: Date.now(), balance: q }, ...d.movements] }
      })
      return ok()
    },
    stockOut({ itemId, qty, note, reason, by = 'Owner' }) {
      const item = dbRef.current.inventory.find((i) => i.id === itemId)
      const q = Number(qty)
      if (!(q > 0)) return fail('Quantity must be greater than 0')
      if (q > item.stock) return fail(`Only ${item.stock} ${item.unit} in stock`)
      mutate((d) => ({ ...d, inventory: d.inventory.map((i) => (i.id === itemId ? { ...i, stock: i.stock - q } : i)), movements: [{ id: uid('m'), itemId, type: reason === 'waste' ? 'waste' : 'out', qty: q, note, by, at: Date.now(), balance: item.stock - q }, ...d.movements] }))
      return ok()
    },
    reportShortage({ itemId, name, severity, note, by }) {
      mutate((d) => withNote({ ...d, shortages: [{ id: uid('sh'), itemId, name, severity, note, by, status: 'Open', at: Date.now() }, ...d.shortages] }, 'owner', `${by} reported a shortage: ${name} (${severity})`))
      return ok()
    },
    resolveShortage(id) { mutate((d) => ({ ...d, shortages: d.shortages.map((s) => (s.id === id ? { ...s, status: 'Resolved' } : s)) })) },

    // ---------- misc ----------
    saveSettings(settings) { mutate((d) => ({ ...d, settings })) },
    submitTicket(t) {
      const id = `SUP-${dbRef.current.tickets.length + 4}`
      mutate((d) => ({ ...d, tickets: [{ id, status: 'Pending', at: Date.now(), ...t }, ...d.tickets] }))
      return id
    },
    addPost({ customerId, author, img, caption }) {
      if (!img) return fail('Add a photo')
      if (!caption || caption.trim().length < 3) return fail('Write a short caption (3+ characters)')
      mutate((d) => ({ ...d, feed: [{ id: uid('fp'), customerId, author, img, caption: caption.trim(), at: Date.now(), likes: [], comments: [] }, ...d.feed] })); return ok()
    },
    deletePost(id) { mutate((d) => ({ ...d, feed: d.feed.filter((p) => p.id !== id) })) },
    toggleLike(id, customerId) { mutate((d) => ({ ...d, feed: d.feed.map((p) => (p.id === id ? { ...p, likes: p.likes.includes(customerId) ? p.likes.filter((x) => x !== customerId) : [...p.likes, customerId] } : p)) })) },
    addComment(id, { customerId, author, text }) {
      if (!text || !text.trim()) return fail('Write a comment first')
      mutate((d) => ({ ...d, feed: d.feed.map((p) => (p.id === id ? { ...p, comments: [...p.comments, { id: uid('cm'), customerId, author, text: text.trim(), at: Date.now() }] } : p)) })); return ok()
    },
    addTip({ customerId, staff, role, amount, method, note }) {
      const a = Number(amount)
      if (!staff) return fail('Choose who to tip')
      if (!(a >= 10)) return fail('Minimum tip is ৳10')
      if (a > 20000) return fail('Tip is too large — please contact the restaurant')
      const online = method !== 'cash'
      mutate((d) => withNote({ ...d, tips: [{ id: uid('tp'), customerId, staff, role, date: today(), source: online ? 'Online' : 'Cash', method, amount: a, note, status: online ? 'Awaiting payment confirmation' : 'Cash — hand over to staff' }, ...d.tips] }, role === 'Chef' ? 'chef' : 'waiter', `A customer wants to tip ${staff} ৳${a} (${online ? 'online' : 'cash'})`))
      return ok()
    },
    confirmTip(id) { mutate((d) => ({ ...d, tips: d.tips.map((t) => (t.id === id ? { ...t, status: 'Received' } : t)) })) },
    editReview(id, patch) { mutate((d) => ({ ...d, reviews: d.reviews.map((r) => (r.id === id ? { ...r, ...patch } : r)) })) },
    deleteReview(id) { mutate((d) => ({ ...d, reviews: d.reviews.filter((r) => r.id !== id) })) },
    deleteSubmission(id) {
      const s = dbRef.current.submissions.find((x) => x.id === id)
      if (!s || s.status !== 'Pending') return fail('Only pending posts can be deleted')
      mutate((d) => ({ ...d, submissions: d.submissions.filter((x) => x.id !== id) })); return ok()
    },
    saveFloor(f) {
      const name = (f.name || '').trim()
      if (!name) return fail('Floor name is required')
      if (dbRef.current.floors.some((x) => x.id !== f.id && x.branchId === f.branchId && x.name.toLowerCase() === name.toLowerCase())) return fail('This branch already has a floor with that name')
      const old = dbRef.current.floors.find((x) => x.id === f.id)
      mutate((d) => ({ ...d, floors: upsert(d.floors, { ...f, name, id: f.id || uid('f') }), tables: old && old.name !== name ? d.tables.map((t) => (t.floor === old.name && t.branchId === old.branchId ? { ...t, floor: name } : t)) : d.tables }))
      return ok()
    },
    deleteFloor(id) {
      const f = dbRef.current.floors.find((x) => x.id === id)
      if (dbRef.current.tables.some((t) => t.floor === f?.name && t.branchId === f?.branchId)) return fail('Move or delete this floor’s tables first')
      mutate((d) => ({ ...d, floors: d.floors.filter((x) => x.id !== id) })); return ok()
    },
    requestSubscription({ customerId, customer, planId, start, end, note }) {
      const plan = M.mealPlans.find((p) => p.id === planId)
      if (!plan) return fail('Choose a plan')
      if (!start) return fail('Choose a start date')
      if (start < today()) return fail('Start date cannot be in the past')
      if (plan.period === 'Custom' && (!end || end < start)) return fail('End date must be on or after the start date')
      const days = plan.period === 'Daily' ? 1 : plan.period === 'Weekly' ? 7 : plan.period === 'Monthly' ? 30 : daysBetween(start, end) + 1
      const endDate = plan.period === 'Custom' ? end : addDays(start, days - 1)
      const price = plan.period === 'Custom' ? plan.price * days : plan.price
      const id = `SUB-${100 + dbRef.current.subscriptions.length + 1}`
      mutate((d) => withNote({ ...d, subscriptions: [{ id, customerId, customer, planId, plan: plan.name, period: plan.period, start, end: endDate, price, note, status: 'Pending', at: Date.now() }, ...d.subscriptions] }, 'owner', `${customer} requested ${plan.name}`))
      return ok({ id })
    },
    setSubscriptionStatus(id, status) {
      const sub = dbRef.current.subscriptions.find((x) => x.id === id)
      mutate((d) => {
        let n = { ...d, subscriptions: d.subscriptions.map((x) => (x.id === id ? { ...x, status } : x)) }
        if (sub?.customerId) n = withNote(n, `customer:${sub.customerId}`, `Your subscription ${id} is now ${status.toLowerCase()}`)
        return n
      })
    },
    requestBill(orderId) {
      const o = dbRef.current.orders.find((x) => x.id === orderId)
      if (!o) return fail('Order not found')
      mutate((d) => withNote(d, 'waiter', `Table ${o.table || '—'} asked for the bill (${orderId})`))
      return ok()
    },
    addReview(r) { mutate((d) => ({ ...d, reviews: [{ id: uid('r'), at: Date.now(), ...r }, ...d.reviews] })) },
    saveBranch(b) { mutate((d) => ({ ...d, branches: upsert(d.branches, { ...b, id: b.id || uid('b') }) })); return ok() },
    notify(audience, text) { mutate((d) => withNote(d, audience, text)) },
    markRead(id) { mutate((d) => ({ ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })) },
    markAllRead(audience) { mutate((d) => ({ ...d, notifications: d.notifications.map((n) => (n.audience === audience ? { ...n, read: true } : n)) })) },
    resetDemo() { write(DB_KEY, null); setDb({ ...freshDb(), orders: [...M.initialLiveOrders(), ...M.buildHistory()] }); setSession({ customerId: null, guestOrderIds: [] }); setCart([]) },
    setTheme: setThemeState,
    setMode,
    setLang: setLangState,

    // ---------- cart ----------
    addToCart: (line) => setCart((c) => [...c, { ...line, key: uid('line') }]),
    removeFromCart: (key) => setCart((c) => c.filter((l) => l.key !== key)),
    setQty: (key, qty) => setCart((c) => c.map((l) => (l.key === key ? { ...l, qty: Math.max(1, qty) } : l))),
    updateCartLine: (key, patch) => setCart((c) => c.map((l) => (l.key === key ? { ...l, ...patch } : l))),
    clearCart: () => { setCart([]); setCoupon(null) },
    applyCoupon(code) {
      const c = (code || '').trim().toUpperCase()
      if (!c) return fail('Enter a coupon code')
      const camp = dbRef.current.campaigns.find((x) => (x.coupon || '').toUpperCase() === c)
      if (!camp) return fail('That coupon code is not valid')
      if (camp.status !== 'Active' || camp.start > today() || camp.end < today()) return fail('This coupon has expired or is not active yet')
      setCoupon({ code: c, pct: camp.discount, name: camp.name }); return ok({ pct: camp.discount })
    },
    removeCoupon: () => setCoupon(null),
  }

  const cartTotals = useMemo(() => {
    const sub = computeTotals(cart, db.settings, 0).subtotal
    return computeTotals(cart, db.settings, coupon ? Math.round((sub * coupon.pct) / 100) : 0)
  }, [cart, db.settings, coupon])
  const value = { ...db, orders, myOrders, session, currentCustomer, theme, mode, lang, cart, coupon, cartTotals, orderById, ...actions }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
