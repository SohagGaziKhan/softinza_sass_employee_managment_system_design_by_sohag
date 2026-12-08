import { useState } from 'react'
import { Card, Tabs, TextField, TextAreaField, SelectField, CheckField, Modal, PageHeader, money, useConfirm, useToast } from '../../components/ui.jsx'
import { ThemePicker } from '../../components/ThemeSwitcher.jsx'
import { useStore } from '../../state/StoreContext.jsx'
import { useForm } from '../../components/useForm.js'
import { required, phone as phoneRule, email as emailRule, url as urlRule, nonNegative, positive, integer } from '../../lib/validate.js'

const SECTIONS = ['Restaurant', 'Hours', 'Payment', 'Tax & service', 'Orders', 'Tables & QR', 'Website', 'Social', 'Appearance']
const optUrl = (v) => (v ? urlRule(v) : '')

function SaveBar({ onSave, onReset, dirty }) {
  return <div className="mt-4 flex gap-2"><button className="btn-primary" onClick={onSave}>Save changes</button><button className="btn-ghost" disabled={!dirty} onClick={onReset}>Reset</button></div>
}

export default function SettingsPage() {
  const { settings, saveSettings, resetDemo } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const [tab, setTab] = useState('Restaurant')
  const f = useForm({
    name: settings.name, tagline: settings.tagline, phone: settings.phone, email: settings.email, address: settings.address, about: settings.about,
    open: settings.hours.open, close: settings.hours.close, closedDays: settings.hours.closedDays,
    payMode: settings.payMode, cash: settings.payMethods.cash, card: settings.payMethods.card, bkash: settings.payMethods.bkash,
    taxRate: settings.taxRate, serviceRate: settings.serviceRate,
    delayMin: settings.order.delayMin, autoAccept: settings.order.autoAccept, allowGuestOrdering: settings.order.allowGuestOrdering,
    defaultSeats: settings.table.defaultSeats, cleaningRequired: settings.table.cleaningRequired,
    baseUrl: settings.qr.baseUrl, showWifi: settings.qr.showWifi, wifiName: settings.qr.wifiName,
    heroTitle: settings.website.heroTitle, showGallery: settings.website.showGallery, showBranches: settings.website.showBranches,
    facebook: settings.social.facebook, instagram: settings.social.instagram, tiktok: settings.social.tiktok,
    pFacebook: settings.publicity.platforms.Facebook, pInstagram: settings.publicity.platforms.Instagram, pTikTok: settings.publicity.platforms.TikTok, minViews: settings.publicity.minViews, requirePublic: settings.publicity.requirePublic,
  }, {
    name: [(v) => required(v, 'Restaurant name')], phone: [phoneRule], email: [emailRule], address: [(v) => required(v, 'Address')],
    open: [(v) => required(v, 'Opening time')], close: [(v) => required(v, 'Closing time')],
    taxRate: [(v) => nonNegative(v, 'Tax'), (v) => (Number(v) > 50 ? 'Tax cannot exceed 50%' : '')], serviceRate: [(v) => nonNegative(v, 'Service charge'), (v) => (Number(v) > 30 ? 'Service charge cannot exceed 30%' : '')],
    delayMin: [(v) => positive(v, 'Delay threshold'), (v) => integer(v, 'Delay threshold')], defaultSeats: [(v) => positive(v, 'Seats'), (v) => integer(v, 'Seats')],
    baseUrl: [(v) => urlRule(v)], facebook: [optUrl], instagram: [optUrl], tiktok: [optUrl], minViews: [(v) => nonNegative(v, 'Minimum views')],
  })
  const v = f.values
  const save = () => {
    if (!f.check()) { toast.error('Please fix the highlighted fields'); return }
    if (!(v.cash || v.card || v.bkash)) { toast.error('Enable at least one payment method'); setTab('Payment'); return }
    saveSettings({
      ...settings, name: v.name.trim(), tagline: v.tagline, phone: v.phone, email: v.email, address: v.address, about: v.about,
      hours: { open: v.open, close: v.close, closedDays: v.closedDays }, payMode: v.payMode, payMethods: { cash: v.cash, card: v.card, bkash: v.bkash },
      taxRate: Number(v.taxRate), serviceRate: Number(v.serviceRate),
      order: { delayMin: Number(v.delayMin), autoAccept: v.autoAccept, allowGuestOrdering: v.allowGuestOrdering }, table: { defaultSeats: Number(v.defaultSeats), cleaningRequired: v.cleaningRequired },
      qr: { baseUrl: v.baseUrl.replace(/\/$/, ''), showWifi: v.showWifi, wifiName: v.wifiName }, website: { heroTitle: v.heroTitle, showGallery: v.showGallery, showBranches: v.showBranches },
      social: { facebook: v.facebook, instagram: v.instagram, tiktok: v.tiktok }, publicity: { platforms: { Facebook: v.pFacebook, Instagram: v.pInstagram, TikTok: v.pTikTok }, minViews: Number(v.minViews), requirePublic: v.requirePublic },
    })
    toast.success('Settings saved')
  }
  const reset = () => f.reset()
  const bar = <SaveBar onSave={save} onReset={reset} dirty />
  const T = (label, key, extra = {}) => <TextField label={label} value={v[key]} onChange={f.set(key)} error={f.errors[key]} {...extra} />
  const C = (label, key) => <CheckField label={label} checked={v[key]} onChange={f.set(key)} />

  return (
    <>
      <PageHeader title="Restaurant Settings" subtitle="Changes apply across the owner, waiter, chef and customer experiences" />
      <Tabs tabs={SECTIONS} value={tab} onChange={setTab} />
      <Card className="max-w-3xl">
        {tab === 'Restaurant' && <div className="grid gap-3 sm:grid-cols-2">{T('Restaurant name', 'name')}{T('Tagline', 'tagline')}{T('Phone', 'phone')}{T('Email', 'email', { type: 'email' })}<TextField className="sm:col-span-2" label="Address" value={v.address} onChange={f.set('address')} error={f.errors.address} /><TextAreaField className="sm:col-span-2" label="About" value={v.about} onChange={f.set('about')} /></div>}
        {tab === 'Hours' && <div className="grid gap-3 sm:grid-cols-2">{T('Opens', 'open', { type: 'time' })}{T('Closes', 'close', { type: 'time' })}{T('Closed days', 'closedDays')}</div>}
        {tab === 'Payment' && <div className="space-y-3"><SelectField label="Payment mode (restaurant-wide)" value={v.payMode} onChange={f.set('payMode')} options={[{ value: 'later', label: 'Pay Later — order first, pay after the meal' }, { value: 'first', label: 'Pay First — payment before kitchen' }]} hint="Individual products can also be set to Pay First in Menu." />
          <fieldset><legend className="label mb-1">Accepted methods</legend><div className="flex flex-wrap gap-4">{C('Cash', 'cash')}{C('Card', 'card')}{C('bKash', 'bkash')}</div></fieldset></div>}
        {tab === 'Tax & service' && <div className="grid gap-3 sm:grid-cols-2">{T('Tax (%)', 'taxRate', { type: 'number', min: 0 })}{T('Service charge (%)', 'serviceRate', { type: 'number', min: 0 })}<p className="text-sm text-ink-500 sm:col-span-2">Example: a {money(1000)} bill → tax {money(1000 * (Number(v.taxRate) || 0) / 100)}, service {money(1000 * (Number(v.serviceRate) || 0) / 100)}.</p></div>}
        {tab === 'Orders' && <div className="space-y-3">{T('Mark orders delayed after (minutes)', 'delayMin', { type: 'number', min: 1 })}{C('Allow guest QR ordering without login', 'allowGuestOrdering')}{C('Auto-accept orders in kitchen', 'autoAccept')}</div>}
        {tab === 'Tables & QR' && <div className="grid gap-3 sm:grid-cols-2">{T('Default seats per table', 'defaultSeats', { type: 'number', min: 1 })}{T('QR base URL', 'baseUrl', { placeholder: 'https://yourrestaurant.com' })}<div className="space-y-2 sm:col-span-2">{C('Require cleaning before a table becomes available', 'cleaningRequired')}{C('Suggest Wi-Fi on the QR menu (optional for guests)', 'showWifi')}</div>{T('Wi-Fi name', 'wifiName')}</div>}
        {tab === 'Website' && <div className="space-y-3">{T('Homepage headline', 'heroTitle')}{C('Show gallery page', 'showGallery')}{C('Show branches page', 'showBranches')}</div>}
        {tab === 'Social' && <div className="space-y-6"><div className="grid gap-3 sm:grid-cols-2">{T('Facebook page', 'facebook')}{T('Instagram page', 'instagram')}{T('TikTok page', 'tiktok')}</div>
          <div><h3 className="mb-2 font-bold">Social publicity rules</h3><fieldset className="mb-3"><legend className="label mb-1">Platforms customers can post on</legend><div className="flex flex-wrap gap-4">{C('Facebook', 'pFacebook')}{C('Instagram', 'pInstagram')}{C('TikTok', 'pTikTok')}</div></fieldset>
            <div className="grid gap-3 sm:grid-cols-2">{T('Minimum reactions / views', 'minViews', { type: 'number', min: 0 })}<div className="flex items-end">{C('Posts must be public', 'requirePublic')}</div></div></div></div>}
        {tab === 'Appearance' && <div><p className="mb-3 text-sm text-ink-500">Theme presets change colours, typography, corner radius and shadows everywhere. Applies instantly.</p><ThemePicker />
          <div className="mt-6 border-t border-ink-100 pt-4"><h3 className="mb-1 font-bold">Demo data</h3><p className="mb-2 text-sm text-ink-500">Everything in this demo is stored in your browser only.</p>
            <button className="btn-ghost" onClick={async () => { if (await confirm({ title: 'Reset demo data?', message: 'This restores all demo orders, menu, customers and settings.', confirmLabel: 'Reset' })) { resetDemo(); toast.success('Demo data reset') } }}>Reset demo data</button></div></div>}
        {tab !== 'Appearance' && bar}
      </Card>
    </>
  )
}
export { Modal }
