// Single source of truth for the Customer Dashboard menu: desktop sidebar, mobile profile drawer and page tabs.
export const CUSTOMER_SECTIONS = [
  { key: 'overview', to: '/customer', icon: '🏠', end: true, label: 'Overview', bn: 'ওভারভিউ' },
  { key: 'orders', to: '/customer/orders', icon: '🧾', label: 'Orders', bn: 'অর্ডার', tabs: [['all', 'All orders'], ['active', 'Active'], ['pending', 'Pending'], ['preparing', 'Preparing'], ['ready', 'Ready'], ['completed', 'Completed'], ['cancelled', 'Cancelled']], extra: [['/customer/tracking', 'Order tracking']] },
  { key: 'bookings', to: '/customer/bookings', icon: '📅', label: 'Book a Table', bn: 'টেবিল বুকিং', tabs: [['book', 'Book a table'], ['upcoming', 'Upcoming'], ['history', 'History']] },
  { key: 'menu', to: '/customer/menu', icon: '🍔', label: 'Digital Menu', bn: 'ডিজিটাল মেনু', tabs: [['all', 'All items'], ['popular', 'Popular'], ['recommended', 'Recommended']] },
  { key: 'cart', to: '/site/cart', icon: '🛒', label: 'Cart & Checkout', bn: 'কার্ট ও চেকআউট' },
  { key: 'billing', to: '/customer/billing', icon: '💵', label: 'Payments', bn: 'পেমেন্ট', tabs: [['all', 'All payments'], ['online', 'Online'], ['cash', 'Cash'], ['bills', 'Bills to pay']] },
  { key: 'rewards', to: '/customer/rewards', icon: '🎁', label: 'Rewards', bn: 'রিওয়ার্ড', tabs: [['overview', 'Overview'], ['rewards', 'My rewards'], ['referral', 'Referral'], ['referred', 'Referred visitors'], ['history', 'Rewards history']] },
  { key: 'feed', to: '/customer/feed', icon: '📸', label: 'Social Feed', bn: 'সোশ্যাল ফিড', tabs: [['explore', 'Explore'], ['create', 'Create post'], ['mine', 'My posts']] },
  { key: 'share', to: '/customer/share', icon: '📣', label: 'Share & Save', bn: 'শেয়ার ও সেভ', tabs: [['share', 'Share restaurant'], ['offers', 'Eligible offers'], ['history', 'Shared post history']] },
  { key: 'subscriptions', to: '/customer/subscriptions', icon: '🥡', label: 'Subscriptions', bn: 'সাবস্ক্রিপশন', tabs: [['packages', 'Packages'], ['requests', 'My requests'], ['history', 'History']] },
  { key: 'tips', to: '/customer/tips', icon: '💝', label: 'Tip Staff', bn: 'টিপ দিন', tabs: [['give', 'Give a tip'], ['history', 'Tip history']] },
]
export const CUSTOMER_MORE = [
  { to: '/customer/notifications', icon: '🔔', label: 'Notifications', bn: 'নোটিফিকেশন' },
  { to: '/customer/reviews', icon: '⭐', label: 'Reviews & Feedback', bn: 'রিভিউ' },
  { to: '/customer/profile', icon: '👤', label: 'My Profile', bn: 'আমার প্রোফাইল' },
  { to: '/customer/settings', icon: '⚙️', label: 'Settings', bn: 'সেটিংস' },
]
export const BOTTOM_NAV = [
  { to: '/customer', icon: '🏠', label: 'Dashboard', bn: 'ড্যাশবোর্ড', end: true },
  { to: '/customer/orders', icon: '🧾', label: 'Orders', bn: 'অর্ডার' },
  { to: '/customer/bookings', icon: '📅', label: 'Book Table', bn: 'বুকিং' },
  { to: '/customer/menu', icon: '🍔', label: 'Menu', bn: 'মেনু' },
  { to: '/', icon: '🏡', label: 'Home', bn: 'হোম', end: true },
]
export const T = (lang, item) => (lang === 'bn' && item.bn ? item.bn : item.label)
