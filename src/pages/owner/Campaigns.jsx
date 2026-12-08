import { useState } from 'react'
import { Badge, Card, DataTable, Drawer, Modal, SelectField, Tabs, TextField, TextAreaField, CheckField, Empty, useConfirm, useToast } from '../../components/ui.jsx'
import { Simple } from '../shared.jsx'
import { useStore } from '../../state/StoreContext.jsx'
import { useForm } from '../../components/useForm.js'
import { required, positive, minLen } from '../../lib/validate.js'
import { fmtDateTime } from '../../lib/util.js'

const PLATFORMS = ['Facebook', 'Instagram', 'TikTok']

function CampaignForm({ campaign, onClose }) {
  const { saveCampaign, settings, campaigns } = useStore()
  const toast = useToast()
  const enabled = PLATFORMS.filter((p) => settings.publicity.platforms[p])
  const f = useForm({ name: campaign?.name || '', coupon: campaign?.coupon || '', platforms: campaign?.platforms || [], discount: campaign?.discount ?? '', start: campaign?.start || '', end: campaign?.end || '', rules: campaign?.rules || '', status: campaign?.status || 'Active' }, {
    name: [(v) => required(v, 'Campaign name')], coupon: [(v) => (v && !/^[A-Za-z0-9]{3,16}$/.test(v) ? 'Coupon: 3–16 letters or digits' : ''), (v) => (v && campaigns.some((x) => x.id !== campaign?.id && (x.coupon || '').toUpperCase() === v.toUpperCase()) ? 'This coupon code is already used' : '')], discount: [(v) => positive(v, 'Discount'), (v) => (Number(v) > 100 ? 'Discount cannot exceed 100%' : '')],
    start: [(v) => required(v, 'Start date')], end: [(v) => required(v, 'End date'), (v, all) => (v < all.start ? 'End date must be after the start date' : '')],
    platforms: [(v) => (v.length ? '' : 'Choose at least one platform')], rules: [(v) => minLen(v, 10, 'Rules')],
  })
  const toggle = (p) => f.setValues((v) => ({ ...v, platforms: v.platforms.includes(p) ? v.platforms.filter((x) => x !== p) : [...v.platforms, p] }))
  const submit = () => { if (!f.check()) return; saveCampaign({ ...campaign, ...f.values, discount: Number(f.values.discount) }); toast.success(campaign ? 'Campaign updated' : 'Campaign created'); onClose() }
  return (
    <Modal open onClose={onClose} wide title={campaign ? 'Edit campaign' : 'Create campaign'} footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={submit}>Save campaign</button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField className="sm:col-span-2" label="Name" value={f.values.name} onChange={f.set('name')} error={f.errors.name} />
        <TextField label="Coupon code (optional)" value={f.values.coupon} onChange={(e) => f.set('coupon')({ target: { value: e.target.value.toUpperCase() } })} error={f.errors.coupon} />
        <TextField label="Discount (%)" type="number" min="1" max="100" value={f.values.discount} onChange={f.set('discount')} error={f.errors.discount} />
        <SelectField label="Status" value={f.values.status} onChange={f.set('status')} options={['Active', 'Paused', 'Ended']} />
        <TextField label="Start date" type="date" value={f.values.start} onChange={f.set('start')} error={f.errors.start} />
        <TextField label="End date" type="date" value={f.values.end} onChange={f.set('end')} error={f.errors.end} />
        <fieldset className="sm:col-span-2"><legend className="label mb-1">Supported platforms</legend>
          <div className="flex flex-wrap gap-4">{enabled.map((p) => <CheckField key={p} label={p} checked={f.values.platforms.includes(p)} onChange={() => toggle(p)} />)}</div>
          {enabled.length < PLATFORMS.length && <p className="mt-1 text-xs text-ink-500">More platforms can be enabled in Settings → Social publicity.</p>}
          {f.errors.platforms && <p className="mt-1 text-xs font-medium text-red-600" role="alert">{f.errors.platforms}</p>}</fieldset>
        <TextAreaField className="sm:col-span-2" label="Rules shown to customers" value={f.values.rules} onChange={f.set('rules')} error={f.errors.rules} />
      </div>
    </Modal>
  )
}

export function CampaignsPage() {
  const { campaigns, submissions, customers, deleteCampaign, setCampaignStatus, reviewSubmission } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const [tab, setTab] = useState('Campaigns')
  const [edit, setEdit] = useState(null)
  const [viewId, setViewId] = useState('')
  const [subStatus, setSubStatus] = useState('Pending')
  const cname = (id) => campaigns.find((c) => c.id === id)?.name || 'Deleted campaign'
  const pname = (id) => customers.find((c) => c.id === id)?.name || 'Customer'
  const view = campaigns.find((c) => c.id === viewId)
  const pending = submissions.filter((s) => s.status === 'Pending').length
  return (
    <Simple title="Campaigns" subtitle="Offers and social publicity" actions={<button className="btn-primary" onClick={() => setEdit({})}>+ Campaign</button>}>
      <Tabs tabs={[{ value: 'Campaigns', label: 'Campaigns' }, { value: 'Submissions', label: `Submissions${pending ? ` (${pending} pending)` : ''}` }]} value={tab} onChange={setTab} />
      {tab === 'Campaigns' ? (
        campaigns.length === 0 ? <Empty text="No campaigns yet." action="Create campaign" onAction={() => setEdit({})} /> :
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {campaigns.map((c) => {
            const subs = submissions.filter((s) => s.campaignId === c.id)
            return (
              <Card key={c.id}><div className="flex justify-between gap-2"><h2 className="font-bold">{c.name}</h2><Badge>{c.status}</Badge></div>
                <p className="mt-2 text-sm text-ink-500">{c.platforms.join(', ')} · {c.discount}% off · {c.start} → {c.end}</p>
                <p className="mt-3 text-sm"><b>{subs.length}</b> participants · <b>{subs.filter((s) => s.status === 'Approved').length}</b> approved</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className="btn-ghost btn-sm" onClick={() => setEdit(c)}>Edit</button><button className="btn-ghost btn-sm" onClick={() => setViewId(c.id)}>Participants</button>
                  <select className="input w-auto py-1 text-xs" aria-label={`Status of ${c.name}`} value={c.status} onChange={(e) => { setCampaignStatus(c.id, e.target.value); toast.success(`Campaign ${e.target.value.toLowerCase()}`) }}>{['Active', 'Paused', 'Ended'].map((s) => <option key={s}>{s}</option>)}</select>
                  <button className="btn-ghost btn-sm text-red-600" onClick={async () => { if (await confirm({ title: 'Delete campaign?', message: `Delete “${c.name}” and its submissions?` })) { deleteCampaign(c.id); toast.success('Campaign deleted') } }}>Delete</button>
                </div></Card>)
          })}
        </div>
      ) : (
        <>
          <Tabs tabs={['Pending', 'Approved', 'Rejected', 'All']} value={subStatus} onChange={setSubStatus} />
          <DataTable rows={submissions.filter((s) => subStatus === 'All' || s.status === subStatus)} searchKeys={['link', 'platform']} empty="No submissions in this view." initialSort={{ key: 'at', dir: 'desc' }}
            columns={[{ key: 'at', label: 'Submitted', sortable: true, render: (s) => fmtDateTime(s.at) }, { key: 'customer', label: 'Customer', render: (s) => pname(s.customerId) }, { key: 'campaign', label: 'Campaign', render: (s) => cname(s.campaignId) }, { key: 'platform', label: 'Platform' },
              { key: 'link', label: 'Post link', render: (s) => <a className="text-brand-700 underline" href={s.link} target="_blank" rel="noreferrer">{s.link.replace(/^https?:\/\//, '').slice(0, 28)}…</a> }, { key: 'screenshot', label: 'Screenshot' },
              { key: 'status', label: 'Status', render: (s) => <Badge>{s.status}</Badge> },
              { key: 'act', label: '', render: (s) => s.status === 'Pending' && <div className="flex gap-2"><button className="btn-primary btn-sm" onClick={() => { reviewSubmission(s.id, 'Approved'); toast.success('Submission approved') }}>Approve</button><button className="btn-ghost btn-sm" onClick={() => { reviewSubmission(s.id, 'Rejected', 'Does not meet the campaign rules'); toast.info('Submission rejected') }}>Reject</button></div> }]} />
        </>
      )}
      <Drawer open={!!view} onClose={() => setViewId('')} title={view ? `${view.name} · participants` : ''}>
        {view && (submissions.filter((s) => s.campaignId === view.id).length === 0 ? <p className="text-sm text-ink-500">No participants yet.</p> :
          <ul className="divide-y divide-ink-100 text-sm">{submissions.filter((s) => s.campaignId === view.id).map((s) => <li key={s.id} className="flex items-center justify-between py-2"><span>{pname(s.customerId)} · {s.platform}</span><Badge>{s.status}</Badge></li>)}</ul>)}
      </Drawer>
      {edit && <CampaignForm campaign={edit.id ? edit : null} onClose={() => setEdit(null)} />}
    </Simple>
  )
}
