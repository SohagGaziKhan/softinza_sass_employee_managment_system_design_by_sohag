import { Link, Navigate, Route, Routes } from 'react-router-dom'
import DashboardLayout from './layouts/DashboardLayout.jsx'
import POS from './components/POS.jsx'
import { LeavePage, NotificationsPage, OrdersPage, ProfilePage, TablesPage } from './pages/shared.jsx'
import { BillingPage, ChefDashboard, ChefKDS, ChefPerformance, ChefStock, CompletedPage, CustomerService, KitchenList, TipsPage, WaiterDashboard, WaiterKitchen } from './pages/staff.jsx'
import { AutomationPage, DeliveryPage, OwnerDashboard, OwnerKitchen, SupportPage } from './pages/owner/Dashboard.jsx'
import { MenuPage, OwnerProductDetail } from './pages/owner/Menu.jsx'
import { AuditPage, BookingsPage, CustomersPage, PayrollPage, RolesPage, StaffPage } from './pages/owner/People.jsx'
import { CampaignsPage } from './pages/owner/Campaigns.jsx'
import { InventoryPage } from './pages/owner/Inventory.jsx'
import ReportsPage from './pages/owner/Reports.jsx'
import { BranchDetail, BranchesPage } from './pages/owner/Branches.jsx'
import SettingsPage from './pages/owner/Settings.jsx'
import * as C from './pages/customer/Area.jsx'
import * as X from './pages/customer/Sections.jsx'
import { CUSTOMER_MORE, CUSTOMER_SECTIONS } from './data/customerNav.js'
import * as S from './pages/site/Site.jsx'
import QRMenu from './pages/site/QRMenu.jsx'
import { PageHeader } from './components/ui.jsx'
import { useStore } from './state/StoreContext.jsx'

const ownerNav = [
  { to: '/owner', label: 'Overview', icon: '📊', end: true }, { to: '/owner/orders', label: 'Orders', icon: '🧾' }, { to: '/owner/pos', label: 'POS', icon: '💳' },
  { to: '/owner/kitchen', label: 'Kitchen (KDS)', icon: '👨‍🍳' }, { to: '/owner/tables', label: 'Table & Floor', icon: '🪑' }, { to: '/owner/menu', label: 'Menu', icon: '🍔' },
  { to: '/owner/customers', label: 'Customers', icon: '👥' }, { to: '/owner/bookings', label: 'Bookings', icon: '📅' }, { to: '/owner/delivery', label: 'Delivery', icon: '🛵' },
  { to: '/owner/campaigns', label: 'Campaigns', icon: '📣' }, { to: '/owner/inventory', label: 'Inventory', icon: '📦' }, { to: '/owner/reports', label: 'Reports', icon: '📈' },
  { to: '/owner/branches', label: 'Branches', icon: '🏬' }, { to: '/owner/automation', label: 'Automation', icon: '⚙️' }, { to: '/owner/staff', label: 'Staff', icon: '🧑‍💼' },
  { to: '/owner/payroll', label: 'Leave & Payroll', icon: '💰' }, { to: '/owner/roles', label: 'Roles', icon: '🔐' }, { to: '/owner/audit', label: 'Audit Log', icon: '🕵️' },
  { to: '/owner/settings', label: 'Settings', icon: '🛠️' }, { to: '/owner/support', label: 'Help & Support', icon: '❓' },
]
const waiterNav = (can) => [
  { to: '/waiter', label: 'Overview', icon: '📊', end: true }, { to: '/waiter/tables', label: 'Table & Floor', icon: '🪑' }, { to: '/waiter/orders', label: 'Order Management', icon: '🧾' },
  { to: '/waiter/pos', label: 'POS Management', icon: '💳', hidden: !can('Waiter', 'pos.use') }, { to: '/waiter/kitchen', label: 'Kitchen & Ready', icon: '🍽️' }, { to: '/waiter/billing', label: 'Billing & Payment', icon: '💵' },
  { to: '/waiter/service', label: 'Customer Service', icon: '🙋' }, { to: '/waiter/completed', label: 'Completed Orders', icon: '✅' }, { to: '/waiter/tips', label: 'Tips', icon: '🪙', hidden: !can('Waiter', 'tips.view') },
  { to: '/waiter/profile', label: 'Profile', icon: '👤' }, { to: '/waiter/leave', label: 'Leave', icon: '🏖️', hidden: !can('Waiter', 'leave.request') }, { to: '/waiter/settings', label: 'Settings', icon: '🛠️' },
]
const chefNav = (can) => [
  { to: '/chef', label: 'Overview', icon: '📊', end: true }, { to: '/chef/kds', label: 'Kitchen Display', icon: '🔥' }, { to: '/chef/new', label: 'New Orders', icon: '🆕' },
  { to: '/chef/preparing', label: 'Preparing', icon: '🍳' }, { to: '/chef/ready', label: 'Ready', icon: '🛎️' }, { to: '/chef/completed', label: 'Completed', icon: '✅' },
  { to: '/chef/stock', label: 'Ingredients & Stock', icon: '📦', hidden: !can('Chef', 'inventory.view') }, { to: '/chef/performance', label: 'Performance', icon: '📈' }, { to: '/chef/tips', label: 'Tips', icon: '🪙', hidden: !can('Chef', 'tips.view') },
  { to: '/chef/profile', label: 'Profile', icon: '👤' }, { to: '/chef/leave', label: 'Leave', icon: '🏖️', hidden: !can('Chef', 'leave.request') }, { to: '/chef/settings', label: 'Settings', icon: '🛠️' },
]
const customerNav = [...CUSTOMER_SECTIONS, ...CUSTOMER_MORE, { to: '/customer/tracking', label: 'Order Tracking', icon: '📍' }].map((n) => ({ to: n.to, label: n.label, icon: n.icon, end: n.end }))

function RoleSelect() {
  const roles = [
    ['/owner', '🏪', 'Restaurant Owner', 'Full control: POS, kitchen, reports, staff'], ['/waiter', '🍽️', 'Waiter', 'Tables, order verification, delivery, billing'],
    ['/chef', '👨‍🍳', 'Chef', 'Kitchen display and preparation'], ['/customer', '🙋', 'Customer', 'Login required: dashboard, bookings, campaigns'],
    ['/site', '🌐', 'Restaurant Website', 'Public site with online ordering'], ['/qr?table=T2', '📱', 'QR Table Menu', 'Guest ordering — no login'],
  ]
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-14">
      <div className="mb-10 text-center"><span className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-brand-600 text-2xl font-black text-white">T</span>
        <h1 className="text-4xl font-extrabold tracking-tight">TableOS</h1><p className="mt-2 text-ink-500">Restaurant Operating System · UI demo — choose an experience</p></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {roles.map(([to, i, t, d]) => <Link key={to} to={to} className="card transition hover:-translate-y-1 hover:shadow-lg"><p className="text-3xl" aria-hidden>{i}</p><h2 className="mt-2 font-bold">{t}</h2><p className="text-sm text-ink-500">{d}</p></Link>)}
      </div>
    </main>
  )
}

const Perm = ({ role, perm, children }) => { const { can } = useStore(); return can(role, perm) ? children : <Navigate to={`/${role.toLowerCase()}`} replace /> }

export default function App() {
  const { can, logout, currentCustomer } = useStore()
  return (
    <Routes>
      <Route path="/" element={<RoleSelect />} />

      <Route path="/owner" element={<DashboardLayout roleLabel="Owner" user="Owner" nav={ownerNav} dark audience="owner" />}>
        <Route index element={<OwnerDashboard />} />
        <Route path="orders" element={<OrdersPage mode="owner" />} /><Route path="pos" element={<><PageHeader title="POS" subtitle="Create orders for any table" /><POS /></>} />
        <Route path="kitchen" element={<OwnerKitchen />} /><Route path="tables" element={<TablesPage manage />} />
        <Route path="menu" element={<MenuPage />} /><Route path="menu/:id" element={<OwnerProductDetail />} />
        <Route path="customers" element={<CustomersPage />} /><Route path="bookings" element={<BookingsPage />} /><Route path="delivery" element={<DeliveryPage />} />
        <Route path="campaigns" element={<CampaignsPage />} /><Route path="inventory" element={<InventoryPage />} /><Route path="reports" element={<ReportsPage />} />
        <Route path="branches" element={<BranchesPage />} /><Route path="branches/:id" element={<BranchDetail />} />
        <Route path="automation" element={<AutomationPage />} /><Route path="staff" element={<StaffPage />} /><Route path="payroll" element={<PayrollPage />} />
        <Route path="roles" element={<RolesPage />} /><Route path="audit" element={<AuditPage />} /><Route path="settings" element={<SettingsPage />} /><Route path="notifications" element={<NotificationsPage audience="owner" />} /><Route path="support" element={<SupportPage />} />
      </Route>

      <Route path="/waiter" element={<DashboardLayout roleLabel="Waiter" user="Rafi Ahmed" nav={waiterNav(can)} audience="waiter" />}>
        <Route index element={<WaiterDashboard waiterName="Rafi Ahmed" />} /><Route path="tables" element={<TablesPage waiterName="Rafi Ahmed" />} /><Route path="orders" element={<OrdersPage mode="waiter" waiterName="Rafi Ahmed" />} />
        <Route path="pos" element={<Perm role="Waiter" perm="pos.use"><PageHeader title="POS Management" /><POS waiterName="Rafi Ahmed" /></Perm>} /><Route path="kitchen" element={<WaiterKitchen />} /><Route path="billing" element={<BillingPage />} />
        <Route path="service" element={<CustomerService />} /><Route path="completed" element={<CompletedPage />} /><Route path="notifications" element={<NotificationsPage audience="waiter" />} /><Route path="tips" element={<Perm role="Waiter" perm="tips.view"><TipsPage staffName="Rafi Ahmed" /></Perm>} />
        <Route path="profile" element={<ProfilePage name="Rafi Ahmed" role="Waiter" />} /><Route path="settings" element={<ProfilePage name="Rafi Ahmed" role="Waiter" />} />
        <Route path="leave" element={<Perm role="Waiter" perm="leave.request"><LeavePage staffName="Rafi Ahmed" /></Perm>} />
      </Route>

      <Route path="/chef" element={<DashboardLayout roleLabel="Chef" user="Chef Karim" nav={chefNav(can)} dark audience="chef" />}>
        <Route index element={<ChefDashboard />} /><Route path="kds" element={<ChefKDS by="Chef Karim" />} />
        <Route path="new" element={<KitchenList title="New Orders" only={['new']} />} /><Route path="preparing" element={<KitchenList title="Preparing Orders" only={['accepted', 'preparing']} />} />
        <Route path="ready" element={<KitchenList title="Ready Orders" only={['ready']} />} /><Route path="completed" element={<CompletedPage kitchen />} />
        <Route path="stock" element={<Perm role="Chef" perm="inventory.view"><ChefStock by="Chef Karim" /></Perm>} /><Route path="performance" element={<ChefPerformance />} />
        <Route path="notifications" element={<NotificationsPage audience="chef" />} /><Route path="tips" element={<Perm role="Chef" perm="tips.view"><TipsPage staffName="Chef Karim" /></Perm>} />
        <Route path="profile" element={<ProfilePage name="Chef Karim" role="Chef" />} /><Route path="settings" element={<ProfilePage name="Chef Karim" role="Chef" />} />
        <Route path="leave" element={<Perm role="Chef" perm="leave.request"><LeavePage staffName="Chef Karim" /></Perm>} />
      </Route>

      <Route path="/customer" element={<C.CustomerGuard><DashboardLayout customerShell roleLabel="Customer" user={currentCustomer?.name || 'Customer'} nav={customerNav} audience={`customer:${currentCustomer?.id}`} onLogout={logout} /></C.CustomerGuard>}>
        <Route index element={<C.CustomerDashboard />} /><Route path="orders" element={<C.CustomerOrders />} /><Route path="billing" element={<C.CustomerBilling />} />
        <Route path="bookings" element={<C.CustomerBookings />} /><Route path="tracking" element={<><PageHeader title="Order Tracking" /><S.TrackOrders embedded /></>} />
        <Route path="campaigns" element={<C.CustomerCampaigns />} /><Route path="posts" element={<C.CustomerPosts />} /><Route path="notifications" element={<C.CustomerNotifications />} />
        <Route path="reviews" element={<C.CustomerReviews />} /><Route path="subscriptions" element={<C.CustomerSubscriptions />} /><Route path="menu" element={<X.CustomerMenu />} /><Route path="rewards" element={<X.CustomerRewards />} /><Route path="feed" element={<X.CustomerFeed />} /><Route path="share" element={<X.CustomerShare />} /><Route path="tips" element={<X.CustomerTips />} /><Route path="profile" element={<C.CustomerProfile />} /><Route path="settings" element={<C.CustomerSettings />} />
      </Route>

      <Route element={<S.SiteLayout />}>
        <Route path="/login" element={<S.LoginPage />} /><Route path="/register" element={<S.RegisterPage />} />
      </Route>
      <Route path="/site" element={<S.SiteLayout />}>
        <Route index element={<S.SiteHome />} /><Route path="menu" element={<S.SiteMenu />} /><Route path="product/:id" element={<S.ProductDetailPage />} />
        <Route path="cart" element={<S.SiteCart />} /><Route path="checkout" element={<S.SiteCheckout />} /><Route path="track" element={<S.TrackOrders />} />
        <Route path="offers" element={<S.SiteOffers />} /><Route path="gallery" element={<S.SiteGallery />} /><Route path="branches" element={<S.SiteBranches />} />
        <Route path="booking" element={<S.SiteBooking />} /><Route path="about" element={<S.SiteAbout />} /><Route path="contact" element={<S.SiteContact />} />
        <Route path="faq" element={<S.SiteFaq />} /><Route path="privacy" element={<S.SitePrivacy />} /><Route path="terms" element={<S.SiteTerms />} />
        <Route path="login" element={<Navigate to="/login" replace />} /><Route path="register" element={<Navigate to="/register" replace />} />
      </Route>
      <Route path="/qr" element={<QRMenu />} />
      <Route path="*" element={<main className="grid min-h-screen place-items-center px-4 text-center"><div><p className="text-6xl font-black text-brand-600">404</p><p className="mt-2 text-ink-500">This page does not exist.</p><Link to="/" className="btn-primary mt-4">Go home</Link></div></main>} />
    </Routes>
  )
}
