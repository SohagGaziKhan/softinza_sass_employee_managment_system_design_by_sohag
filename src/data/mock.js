// UI-only demo data. Everything here is isolated demo state, not production data.
import { addDays, iso, today } from '../lib/util.js'
import { computeTotals } from '../lib/billing.js'

const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=600&q=70`

export const defaultSettings = {
  name: 'Saffron & Co.', tagline: 'Modern flavours. Served with care.', phone: '+880 1700-000000', email: 'hello@saffronco.example',
  address: 'House 12, Road 5, Gulshan, Dhaka', about: 'Saffron & Co. brings modern flavours and warm hospitality to Dhaka. Fresh ingredients, honest cooking, and a table waiting for you.',
  hours: { open: '11:00', close: '23:00', closedDays: 'None' },
  taxRate: 5, serviceRate: 10,
  payMode: 'later', // 'later' | 'first' (restaurant-wide)
  payMethods: { cash: true, card: true, bkash: true },
  order: { delayMin: 20, autoAccept: false, allowGuestOrdering: true },
  table: { defaultSeats: 4, cleaningRequired: true },
  qr: { baseUrl: 'https://saffronco.example', showWifi: true, wifiName: 'Saffron-Guest' },
  website: { heroTitle: 'Modern flavours. Served with care.', showGallery: true, showBranches: true },
  social: { facebook: 'https://facebook.com/saffronco', instagram: 'https://instagram.com/saffronco', tiktok: '' },
  publicity: { platforms: { Facebook: true, Instagram: true, TikTok: false }, minViews: 50, requirePublic: true },
}

export const initialCategories = ['Burgers', 'Pizza', 'Mains', 'Drinks', 'Desserts'].map((name, i) => ({ id: `cat${i + 1}`, name }))

export const initialProducts = [
  { id: 'p1', veg: true, name: 'Smash Burger', category: 'Burgers', price: 350, cost: 130, available: true, payFirst: false, img: img('photo-1568901346375-23c9450c58cd'), desc: 'Double beef patty, cheddar, pickles, house sauce.',
    options: [
      { name: 'Size', type: 'single', items: [{ label: 'Regular', price: 0 }, { label: 'Large', price: 80 }] },
      { name: 'Extras', type: 'multi', max: 2, items: [{ label: 'Extra Cheese', price: 40 }, { label: 'Extra Egg', price: 30 }, { label: 'Extra Chicken', price: 90 }] },
      { name: 'Remove', type: 'multi', items: [{ label: 'No Pickles', price: 0 }, { label: 'No Onion', price: 0 }] },
    ] },
  { id: 'p2', veg: false, name: 'Margherita Pizza', category: 'Pizza', price: 550, cost: 190, available: true, payFirst: false, img: img('photo-1574071318508-1cdbab80d002'), desc: 'San Marzano tomato, mozzarella, basil.',
    options: [
      { name: 'Size', type: 'single', items: [{ label: '8"', price: 0 }, { label: '12"', price: 200 }] },
      { name: 'Crust', type: 'single', items: [{ label: 'Thin', price: 0 }, { label: 'Cheese Burst', price: 120 }] },
      { name: 'Toppings', type: 'multi', items: [{ label: 'Olives', price: 40 }, { label: 'Mushroom', price: 50 }] },
    ] },
  { id: 'p3', veg: true, name: 'Spicy Chicken Pizza', category: 'Pizza', price: 650, cost: 240, available: true, payFirst: false, img: img('photo-1513104890138-7c749659a591'), desc: 'Grilled chicken, jalapeño, chilli oil.',
    options: [
      { name: 'Size', type: 'single', items: [{ label: '8"', price: 0 }, { label: '12"', price: 200 }] },
      { name: 'Spice Level', type: 'single', items: [{ label: 'Mild', price: 0 }, { label: 'Hot', price: 0 }, { label: 'Extra Hot', price: 0 }] },
    ] },
  { id: 'p4', veg: false, name: 'Butter Chicken', category: 'Mains', price: 480, cost: 170, available: true, payFirst: false, img: img('photo-1603894584373-5ac82b2ae398'), desc: 'Slow-cooked in tomato-butter gravy with naan.',
    options: [{ name: 'Spice Level', type: 'single', items: [{ label: 'Mild', price: 0 }, { label: 'Medium', price: 0 }, { label: 'Hot', price: 0 }] }] },
  { id: 'p5', veg: false, name: 'Grilled Salmon', category: 'Mains', price: 890, cost: 400, available: false, payFirst: true, img: img('photo-1467003909585-2f8a72700288'), desc: 'Lemon-herb salmon, seasonal vegetables.', options: [] },
  { id: 'p6', veg: true, name: 'Iced Latte', category: 'Drinks', price: 220, cost: 60, available: true, payFirst: false, img: img('photo-1461023058943-07fcbe16d735'), desc: 'Double espresso over milk and ice.',
    options: [{ name: 'Syrup', type: 'single', items: [{ label: 'None', price: 0 }, { label: 'Caramel', price: 25 }, { label: 'Hazelnut', price: 25 }] }] },
  { id: 'p7', veg: true, name: 'Fresh Lime Soda', category: 'Drinks', price: 120, cost: 30, available: true, payFirst: false, img: img('photo-1513558161293-cdaf765ed2fd'), desc: 'Sweet, salty or mixed.', options: [] },
  { id: 'p8', veg: true, name: 'Chocolate Lava Cake', category: 'Desserts', price: 320, cost: 100, available: true, payFirst: false, img: img('photo-1624353365286-3f8d62daad51'), desc: 'Warm centre, vanilla ice cream.', options: [] },
]

export const initialBranches = [
  { id: 'b1', name: 'Gulshan (Main)', address: 'House 12, Road 5, Gulshan, Dhaka', phone: '+880 1700-000000', email: 'gulshan@saffronco.example', manager: 'Imran Hossain', status: 'Active', hours: '11:00 – 23:00' },
  { id: 'b2', name: 'Dhanmondi', address: 'Road 8A, Dhanmondi, Dhaka', phone: '+880 1700-000111', email: 'dhanmondi@saffronco.example', manager: 'Sumaiya Khan', status: 'Active', hours: '12:00 – 23:00' },
  { id: 'b3', name: 'Uttara', address: 'Sector 7, Uttara, Dhaka', phone: '+880 1700-000222', email: 'uttara@saffronco.example', manager: 'To be assigned', status: 'Coming soon', hours: '—' },
]

export const initialTables = [
  { id: 't1', name: 'T1', floor: 'Ground', seats: 2, status: 'available', waiter: 'Rafi Ahmed', branchId: 'b1' },
  { id: 't2', name: 'T2', floor: 'Ground', seats: 4, status: 'occupied', waiter: 'Rafi Ahmed', branchId: 'b1' },
  { id: 't3', name: 'T3', floor: 'Ground', seats: 4, status: 'occupied', waiter: 'Nila Sultana', branchId: 'b1' },
  { id: 't4', name: 'T4', floor: 'Ground', seats: 6, status: 'reserved', waiter: 'Nila Sultana', branchId: 'b1' },
  { id: 't5', name: 'T5', floor: 'Rooftop', seats: 2, status: 'cleaning', waiter: 'Rafi Ahmed', branchId: 'b1' },
  { id: 't6', name: 'T6', floor: 'Rooftop', seats: 4, status: 'available', waiter: 'Nila Sultana', branchId: 'b1' },
  { id: 't7', name: 'T7', floor: 'Rooftop', seats: 8, status: 'available', waiter: 'Rafi Ahmed', branchId: 'b1' },
  { id: 't8', name: 'D1', floor: 'Main', seats: 4, status: 'available', waiter: 'Nila Sultana', branchId: 'b2' },
  { id: 't9', name: 'D2', floor: 'Main', seats: 4, status: 'available', waiter: 'Nila Sultana', branchId: 'b2' },
]

export const initialCustomers = [
  { id: 'c1', name: 'Ayesha Rahman', type: 'Registered', email: 'ayesha@example.com', password: 'demo123', phone: '01711-000111', addresses: ['Flat 4B, Road 11, Banani, Dhaka'], status: 'Active', joined: addDays(today(), -120), notes: '' },
  { id: 'c2', name: 'Tanvir Hasan', type: 'Registered', email: 'tanvir@example.com', password: 'demo123', phone: '01811-000222', addresses: [], status: 'Active', joined: addDays(today(), -80), notes: '' },
  { id: 'c3', name: 'Guest (walk-in)', type: 'Guest', email: '', password: '', phone: '—', addresses: [], status: 'Active', joined: addDays(today(), -10), notes: '' },
  { id: 'c4', name: 'Mehnaz Akter', type: 'Registered', email: 'mehnaz@example.com', password: 'demo123', phone: '01911-000333', addresses: [], status: 'Active', joined: addDays(today(), -200), notes: 'Prefers rooftop seating' },
]

export const initialStaff = [
  { id: 's1', name: 'Rafi Ahmed', role: 'Waiter', status: 'On shift', phone: '01712-345678', email: 'rafi@saffronco.example', branchId: 'b1' },
  { id: 's2', name: 'Nila Sultana', role: 'Waiter', status: 'On shift', phone: '01812-345678', email: 'nila@saffronco.example', branchId: 'b1' },
  { id: 's3', name: 'Chef Karim', role: 'Chef', status: 'On shift', phone: '01912-345678', email: 'karim@saffronco.example', branchId: 'b1' },
  { id: 's4', name: 'Chef Sadia', role: 'Chef', status: 'Off', phone: '01612-345678', email: 'sadia@saffronco.example', branchId: 'b2' },
]

export const initialInventory = [
  { id: 'i1', name: 'Mozzarella', price: 780, unit: 'kg', stock: 4, min: 5, supplier: 'DairyFresh' },
  { id: 'i2', name: 'Chicken Breast', price: 420, unit: 'kg', stock: 18, min: 8, supplier: 'Poultry Hub' },
  { id: 'i3', name: 'Burger Buns', price: 9, unit: 'pcs', stock: 24, min: 40, supplier: 'City Bakery' },
  { id: 'i4', name: 'Espresso Beans', price: 1900, unit: 'kg', stock: 9, min: 3, supplier: 'Roast Lab' },
  { id: 'i5', name: 'Salmon Fillet', unit: 'kg', stock: 0, min: 2, supplier: 'Ocean Direct' },
]
export const initialMovements = [
  { id: 'm1', itemId: 'i2', type: 'in', qty: 20, note: 'Weekly delivery', by: 'Owner', at: Date.now() - 2 * 86400000, balance: 20 },
  { id: 'm2', itemId: 'i1', type: 'out', qty: 3, note: 'Used in kitchen', by: 'Chef Karim', at: Date.now() - 86400000, balance: 4 },
]

export const initialCampaigns = [
  { id: 'cm1', coupon: 'SHARE15', name: 'Share & Save 15%', platforms: ['Facebook', 'Instagram'], discount: 15, start: addDays(today(), -20), end: addDays(today(), 25), rules: 'Post a public photo of your meal and tag us. Screenshot and link required.', status: 'Active' },
  { id: 'cm2', coupon: 'DESSERT10', name: 'Winter Dessert Week', platforms: ['Instagram'], discount: 10, start: addDays(today(), -5), end: addDays(today(), 10), rules: 'Share your dessert story. Public posts only.', status: 'Active' },
  { id: 'cm3', coupon: 'EID20', name: 'Eid Special', platforms: ['Facebook'], discount: 20, start: '2026-06-01', end: '2026-06-30', rules: 'Ended campaign.', status: 'Ended' },
]
export const initialSubmissions = [
  { id: 'sb1', campaignId: 'cm1', customerId: 'c1', platform: 'Facebook', link: 'https://facebook.com/ayesha/posts/101', screenshot: 'meal.png', isPublic: true, status: 'Approved', note: '', at: Date.now() - 6 * 86400000 },
  { id: 'sb2', campaignId: 'cm2', customerId: 'c1', platform: 'Instagram', link: 'https://instagram.com/p/dessert101', screenshot: 'cake.jpg', isPublic: true, status: 'Pending', note: '', at: Date.now() - 86400000 },
  { id: 'sb3', campaignId: 'cm1', customerId: 'c2', platform: 'Instagram', link: 'https://instagram.com/p/tanvir22', screenshot: 'burger.png', isPublic: true, status: 'Pending', note: '', at: Date.now() - 3600000 },
]

export const initialLeaves = [
  { id: 'l1', staff: 'Rafi Ahmed', from: addDays(today(), 5), to: addDays(today(), 7), reason: 'Family event', status: 'Pending' },
  { id: 'l2', staff: 'Chef Sadia', from: addDays(today(), -4), to: addDays(today(), -3), reason: 'Sick leave', status: 'Approved' },
]
export const initialBookings = [
  { id: 'B-221', customerId: 'c1', customer: 'Ayesha Rahman', date: addDays(today(), 1), time: '20:00', guests: 4, table: 'T4', status: 'Pending', note: '' },
  { id: 'B-220', customerId: 'c2', customer: 'Tanvir Hasan', date: addDays(today(), 2), time: '19:30', guests: 2, table: 'T1', status: 'Confirmed', note: '' },
  { id: 'B-219', customerId: 'c4', customer: 'Mehnaz Akter', date: addDays(today(), -3), time: '21:00', guests: 6, table: 'T7', status: 'Rejected', note: '' },
]
export const initialTickets = [
  { id: 'SUP-3', subject: 'Printer not connecting', message: 'Receipt printer offline since morning.', priority: 'High', status: 'Pending', at: Date.now() - 86400000 },
  { id: 'SUP-2', subject: 'QR style change', message: 'Can we add our logo to table QR?', priority: 'Low', status: 'Resolved', at: Date.now() - 5 * 86400000 },
]
export const initialReviews = [
  { id: 'r1', customerId: 'c1', rating: 5, text: 'Loved the smash burger and the rooftop view.', at: Date.now() - 9 * 86400000 },
]
export const initialFloors = [
  { id: 'f1', name: 'Ground', description: 'Main dining hall', status: 'Active', branchId: 'b1' },
  { id: 'f2', name: 'Rooftop', description: 'Open-air seating', status: 'Active', branchId: 'b1' },
  { id: 'f3', name: 'Main', description: 'Dhanmondi dining floor', status: 'Active', branchId: 'b2' },
]
export const riders = ['Sohel (Rider)', 'Mamun (Rider)', 'Jewel (Rider)']
export const mealPlans = [
  { id: 'mp1', name: 'Daily Lunch Box', type: 'Lunch', period: 'Daily', price: 220, note: 'One main + one side, delivered at 1 PM' },
  { id: 'mp2', name: 'Weekly Dinner Pack', type: 'Dinner', period: 'Weekly', price: 1400, note: '6 dinners, rotating menu' },
  { id: 'mp3', name: 'Monthly All-Day Plan', type: 'Lunch + Dinner', period: 'Monthly', price: 5600, note: 'Lunch and dinner every day' },
  { id: 'mp4', name: 'Custom Duration', type: 'Custom', period: 'Custom', price: 200, note: 'Price per day — choose your own start and end dates' },
]
export const initialSubscriptions = []
export const initialFeed = [
  { id: 'fp1', customerId: 'c2', author: 'Tanvir Hasan', img: img('photo-1568901346375-23c9450c58cd'), caption: 'Sunday lunch with the family — the smash burger never misses.', at: Date.now() - 2 * 86400000, likes: [], comments: [] },
  { id: 'fp2', customerId: 'c2', author: 'Tanvir Hasan', img: img('photo-1574071318508-1cdbab80d002'), caption: 'Wood-fired Margherita, extra basil please 🍕', at: Date.now() - 86400000, likes: [], comments: [] },
]
export const initialTips = [
  { id: 'tp1', staff: 'Rafi Ahmed', date: today(), source: 'Online', amount: 150 },
  { id: 'tp2', staff: 'Rafi Ahmed', date: today(), source: 'Cash', amount: 100 },
  { id: 'tp3', staff: 'Chef Karim', date: addDays(today(), -1), source: 'Online', amount: 220 },
]

export const defaultPermissions = {
  Waiter: { 'pos.use': true, 'orders.verify': true, 'orders.deliver': true, 'payments.record': true, 'tables.update': true, 'tips.view': true, 'leave.request': true },
  Chef: { 'kitchen.update': true, 'inventory.view': true, 'inventory.report': true, 'tips.view': true, 'leave.request': true },
}
export const permissionLabels = {
  'pos.use': 'Use POS', 'orders.verify': 'Verify orders & forward to kitchen', 'orders.deliver': 'Deliver ready food', 'payments.record': 'Record payments',
  'tables.update': 'Update table status', 'kitchen.update': 'Update kitchen status', 'inventory.view': 'View ingredients & stock',
  'inventory.report': 'Report shortages', 'tips.view': 'View tips', 'leave.request': 'Submit leave requests',
}

// ---------- orders ----------
const MIN = 60000
const lineOf = (pid, qty, opts = [], note = '') => {
  const p = initialProducts.find((x) => x.id === pid)
  return { productId: pid, name: p.name, qty, unit: p.price, cost: p.cost, opts, note }
}
export const initialLiveOrders = () => {
  const now = Date.now()
  return [
    { id: 'ORD-1041', table: 'T2', source: 'qr', status: 'new', kitchen: 'none', branchId: 'b1', customerId: 'c1', createdAt: now - 4 * MIN, discount: 0, payFirst: false, payments: [],
      items: [{ ...lineOf('p1', 2, ['Large', 'Extra Cheese']), unit: 350 + 80 + 40 }, lineOf('p7', 2)] },
    { id: 'ORD-1040', table: 'T3', source: 'qr', status: 'verified', kitchen: 'new', branchId: 'b1', customerId: null, createdAt: now - 26 * MIN, verifiedAt: now - 24 * MIN, discount: 0, payFirst: false, payments: [],
      items: [{ ...lineOf('p3', 1, ['12"', 'Extra Hot'], 'Cut in 8 slices'), unit: 850 }] },
    { id: 'ORD-1039', table: 'T3', source: 'qr', status: 'verified', kitchen: 'preparing', branchId: 'b1', customerId: null, createdAt: now - 18 * MIN, verifiedAt: now - 16 * MIN, discount: 0, payFirst: false, payments: [],
      items: [lineOf('p4', 1, ['Medium'])] },
    { id: 'ORD-1038', table: 'T2', source: 'pos', status: 'verified', kitchen: 'ready', branchId: 'b1', customerId: 'c1', createdAt: now - 14 * MIN, verifiedAt: now - 14 * MIN, discount: 0, payFirst: false,
      payments: [{ id: 'pm1', amount: 400, method: 'cash', at: now - 10 * MIN }],
      items: [{ ...lineOf('p6', 2, ['Caramel']), unit: 245 }, lineOf('p8', 1)] },
    { id: 'ORD-1037', table: '—', source: 'web-delivery', status: 'verified', kitchen: 'accepted', branchId: 'b1', customerId: 'c2', createdAt: now - 9 * MIN, verifiedAt: now - 8 * MIN, discount: 55, payFirst: true,
      payments: [{ id: 'pm2', amount: 1202, method: 'bkash', at: now - 9 * MIN }],
      items: [lineOf('p2', 2, ['8"', 'Thin'])] },
    { id: 'ORD-1042', table: 'T6', source: 'qr', status: 'new', kitchen: 'none', branchId: 'b1', customerId: null, createdAt: now - 2 * MIN, discount: 0, payFirst: true, payments: [],
      items: [lineOf('p1', 1)] },
    { id: 'ORD-1036', table: 'T6', source: 'qr', status: 'delivered', kitchen: 'completed', branchId: 'b1', customerId: 'c4', createdAt: now - 90 * MIN, verifiedAt: now - 88 * MIN, discount: 0, payFirst: false,
      payments: [{ id: 'pm3', amount: 805, method: 'card', at: now - 40 * MIN }],
      items: [lineOf('p1', 2)] },
  ]
}

// deterministic history so reports have data across the last 60 days
function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export function buildHistory(settings = defaultSettings) {
  const rnd = mulberry32(20260101)
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)]
  const sources = ['qr', 'qr', 'qr', 'qr', 'pos', 'pos', 'pos', 'web-pickup', 'web-pickup', 'web-delivery', 'web-delivery', 'web-delivery']
  const methods = ['cash', 'cash', 'card', 'bkash']
  const available = initialProducts.filter((p) => p.available)
  const out = []
  let n = 1
  for (let back = 1; back <= 60; back++) {
    const date = addDays(today(), -back)
    const dow = new Date(`${date}T12:00:00`).getDay()
    const count = Math.floor(10 + rnd() * 10 + (dow === 5 || dow === 6 ? 10 : 0))
    for (let k = 0; k < count; k++) {
      const items = Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => {
        const p = pick(available)
        return { productId: p.id, name: p.name, qty: 1 + Math.floor(rnd() * 3), unit: p.price, cost: p.cost, opts: [], note: '' }
      })
      const discount = rnd() < 0.08 ? 50 : 0
      const t = computeTotals(items, settings, discount)
      const cancelled = rnd() < 0.05
      const createdAt = new Date(`${date}T${String(11 + Math.floor(rnd() * 11)).padStart(2, '0')}:${String(Math.floor(rnd() * 60)).padStart(2, '0')}:00`).getTime()
      const branchId = rnd() < 0.7 ? 'b1' : 'b2'
      out.push({
        id: `H-${String(n++).padStart(4, '0')}`, table: '—', source: pick(sources), status: cancelled ? 'cancelled' : 'delivered', kitchen: cancelled ? 'none' : 'completed',
        branchId, customerId: rnd() < 0.3 ? pick(['c1', 'c2', 'c4']) : null, createdAt, verifiedAt: createdAt + 120000, readyAt: createdAt + 120000 + Math.round((8 + rnd() * 16) * 60000), discount, payFirst: false,
        payments: cancelled ? [] : [{ id: `hp${n}`, amount: t.total, method: pick(methods), at: createdAt + 3600000 }], items,
      })
    }
  }
  return out
}

export const initialNotifications = () => [
  { id: 'n1', audience: 'owner', text: 'Low stock: Mozzarella, Burger Buns, Salmon Fillet', read: false, at: Date.now() - 3600000 },
  { id: 'n2', audience: 'owner', text: 'Booking B-221 awaiting confirmation', read: false, at: Date.now() - 7200000 },
  { id: 'n3', audience: 'waiter', text: 'Order ORD-1041 is waiting for verification', read: false, at: Date.now() - 240000 },
  { id: 'n4', audience: 'chef', text: 'ORD-1040 is delayed in the kitchen', read: false, at: Date.now() - 300000 },
  { id: 'n5', audience: 'customer:c1', text: 'Your booking B-221 is pending confirmation', read: false, at: Date.now() - 7200000 },
  { id: 'n6', audience: 'customer:c1', text: 'New campaign: Winter Dessert Week — 10% off', read: false, at: Date.now() - 86400000 },
  { id: 'n7', audience: 'customer:c1', text: 'Your Facebook post for Share & Save was approved', read: true, at: Date.now() - 5 * 86400000 },
]

export const salesByDayFallback = [] // kept for compatibility; reports are computed from orders
export { iso }
