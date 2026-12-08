import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react'
import { cx, money } from '../lib/util.js'

export { cx, money }

/* ---------------- badges / cards / headers ---------------- */
const tones = {
  gray: 'bg-ink-100 text-ink-700', green: 'bg-emerald-100 text-emerald-700', amber: 'bg-amber-100 text-amber-800',
  red: 'bg-red-100 text-red-700', blue: 'bg-sky-100 text-sky-700', brand: 'bg-brand-100 text-brand-800',
}
const statusTone = {
  new: 'blue', none: 'gray', verified: 'brand', accepted: 'amber', preparing: 'amber', ready: 'green', completed: 'gray',
  delivered: 'green', paid: 'green', unpaid: 'red', partial: 'amber', cancelled: 'red', available: 'green', occupied: 'red',
  reserved: 'blue', cleaning: 'amber', pending: 'amber', confirmed: 'green', approved: 'green', rejected: 'red', active: 'green',
  ended: 'gray', paused: 'amber', draft: 'gray', 'on shift': 'green', off: 'gray', registered: 'brand', guest: 'gray', open: 'red',
  resolved: 'green', high: 'red', medium: 'amber', low: 'gray', critical: 'red', inactive: 'gray', 'coming soon': 'blue', disabled: 'red', running: 'green',
}
export function Badge({ children, tone }) {
  const t = tone || statusTone[String(children).toLowerCase()] || 'gray'
  return <span className={cx('inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize', tones[t])}>{children}</span>
}

export const Card = ({ className, ...p }) => <div className={cx('card', className)} {...p} />

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-ink-500">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}

export function Stat({ label, value, hint, tone = 'text-ink-900' }) {
  return (
    <Card>
      <p className="text-xs font-medium uppercase tracking-wide text-ink-500">{label}</p>
      <p className={cx('mt-1 text-2xl font-bold', tone)}>{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
    </Card>
  )
}

/* ---------------- loading / error / empty ---------------- */
export const Spinner = ({ label = 'Loading…' }) => (
  <div className="flex items-center justify-center gap-3 p-8 text-sm text-ink-500" role="status">
    <span className="h-5 w-5 animate-spin rounded-full border-2 border-ink-300 border-t-brand-600" />{label}
  </div>
)
export const Skeleton = ({ className }) => <div className={cx('animate-pulse rounded-md bg-ink-100', className)} aria-hidden />
export function SkeletonRows({ rows = 5 }) {
  return (
    <div className="space-y-3 p-4" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}
    </div>
  )
}
export function SkeletonCards({ count = 4 }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => <Skeleton key={i} className="h-24 w-full" />)}
    </div>
  )
}
export function ErrorState({ message = 'Something went wrong.', onRetry }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center" role="alert">
      <p className="text-3xl" aria-hidden>⚠️</p>
      <p className="mt-2 font-semibold text-red-800">{message}</p>
      {onRetry && <button className="btn-danger mt-4" onClick={onRetry}>Retry</button>}
    </div>
  )
}
export function Empty({ text = 'Nothing here yet.', action, onAction }) {
  return (
    <div className="rounded-xl border border-dashed border-ink-300 p-10 text-center text-sm text-ink-500">
      <p>{text}</p>
      {action && <button className="btn-primary mt-4" onClick={onAction}>{action}</button>}
    </div>
  )
}

/* ---------------- modal / drawer ---------------- */
function useEscape(open, onClose) {
  useEffect(() => {
    if (!open) return undefined
    const h = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [open, onClose])
}
export function Modal({ open, onClose, title, children, wide, footer }) {
  useEscape(open, onClose)
  const id = useId()
  if (!open) return null
  return (
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-ink-900/50 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby={id} onMouseDown={(e) => e.stopPropagation()}
        className={cx('flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-soft sm:rounded-2xl', wide ? 'max-w-2xl' : 'max-w-md')}>
        <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
          <h2 id={id} className="text-lg font-bold">{title}</h2>
          <button className="rounded p-2 text-ink-500 hover:bg-ink-100" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-ink-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}
export function Drawer({ open, onClose, title, children, footer }) {
  useEscape(open, onClose)
  const id = useId()
  if (!open) return null
  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end bg-ink-900/50" onMouseDown={onClose}>
      <aside role="dialog" aria-modal="true" aria-labelledby={id} onMouseDown={(e) => e.stopPropagation()} className="flex h-full w-full max-w-md flex-col bg-white shadow-soft">
        <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
          <h2 id={id} className="text-lg font-bold">{title}</h2>
          <button className="rounded p-2 text-ink-500 hover:bg-ink-100" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex flex-wrap gap-2 border-t border-ink-100 px-5 py-3">{footer}</div>}
      </aside>
    </div>
  )
}

/* ---------------- toast + confirm ---------------- */
const UICtx = createContext(null)
export const useUI = () => useContext(UICtx)
export const useToast = () => useContext(UICtx).toast
export const useConfirm = () => useContext(UICtx).confirm

export function UIProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const [dialog, setDialog] = useState(null)
  const seq = useRef(0)
  const push = useCallback((kind, text) => {
    const id = ++seq.current
    setToasts((t) => [...t, { id, kind, text }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000)
  }, [])
  const toast = useMemo(() => ({ success: (t) => push('success', t), error: (t) => push('error', t), info: (t) => push('info', t) }), [push])
  const confirm = useCallback((opts) => new Promise((resolve) => setDialog({ ...opts, resolve })), [])
  const close = (v) => { dialog?.resolve(v); setDialog(null) }
  const value = useMemo(() => ({ toast, confirm }), [toast, confirm])
  const kindClass = { success: 'bg-emerald-600', error: 'bg-red-600', info: 'bg-ink-800' }
  return (
    <UICtx.Provider value={value}>
      {children}
      <div className="no-print pointer-events-none fixed inset-x-0 top-4 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite" role="status">
        {toasts.map((t) => <div key={t.id} className={cx('pointer-events-auto max-w-md rounded-lg px-4 py-3 text-sm font-medium text-white shadow-soft', kindClass[t.kind])}>{t.text}</div>)}
      </div>
      <Modal open={!!dialog} onClose={() => close(false)} title={dialog?.title || 'Are you sure?'}
        footer={<><button className="btn-ghost" onClick={() => close(false)}>Cancel</button>
          <button className={dialog?.danger === false ? 'btn-primary' : 'btn-danger'} onClick={() => close(true)}>{dialog?.confirmLabel || 'Delete'}</button></>}>
        <p className="text-sm text-ink-700">{dialog?.message || 'This action cannot be undone.'}</p>
      </Modal>
    </UICtx.Provider>
  )
}

/* ---------------- forms ---------------- */
export function Field({ label, error, hint, children, className }) {
  const id = useId()
  return (
    <div className={className}>
      {label && <label htmlFor={id} className="label mb-1">{label}</label>}
      {typeof children === 'function' ? children({ id, invalid: !!error }) : children}
      {hint && !error && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-red-600" role="alert">{error}</p>}
    </div>
  )
}
export function TextField({ label, error, hint, className, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {({ id, invalid }) => <input id={id} aria-invalid={invalid} className={cx('input', invalid && 'input-error')} {...props} />}
    </Field>
  )
}
export function SelectField({ label, error, hint, className, options, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {({ id, invalid }) => (
        <select id={id} aria-invalid={invalid} className={cx('input', invalid && 'input-error')} {...props}>
          {options.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
        </select>
      )}
    </Field>
  )
}
export function TextAreaField({ label, error, hint, className, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {({ id, invalid }) => <textarea id={id} aria-invalid={invalid} rows={3} className={cx('input', invalid && 'input-error')} {...props} />}
    </Field>
  )
}
export function CheckField({ label, ...props }) {
  return <label className="flex min-h-[40px] items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-4 w-4 accent-brand-600" {...props} />{label}</label>
}

/* ---------------- tabs / pagination ---------------- */
export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="mb-4 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap" role="tablist">
      {tabs.map((t) => {
        const label = typeof t === 'string' ? t : t.label
        const val = typeof t === 'string' ? t : t.value
        return <button key={val} role="tab" aria-selected={value === val} onClick={() => onChange(val)}
          className={cx('min-h-[38px] shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold', value === val ? 'bg-brand-600 text-white' : 'bg-white text-ink-700 ring-1 ring-ink-300 hover:bg-ink-100')}>{label}</button>
      })}
    </div>
  )
}
export function Pagination({ page, pages, total, pageSize, onPage }) {
  if (pages <= 1) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink-100 px-4 py-3 text-sm">
      <span className="text-ink-500">{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}</span>
      <div className="flex items-center gap-2">
        <button className="btn-ghost btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <span className="font-semibold">Page {page} / {pages}</span>
        <button className="btn-ghost btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  )
}

/* ---------------- data table ---------------- */
// columns: [{key,label,render?,sortable?,sortValue?}]. Search, sort and pagination are built in.
export function DataTable({ columns, rows, searchKeys, empty, pageSize: pageSizeProp = 10, loading, error, onRetry, toolbar, initialSort, onRowClick, rowClass, initialQuery = '', searchPlaceholder = 'Search…' }) {
  const [q, setQ] = useState(initialQuery)
  const [sort, setSort] = useState(initialSort || null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(pageSizeProp)
  const keys = searchKeys || columns.map((c) => c.key)
  const filtered = useMemo(() => {
    let r = q ? rows.filter((row) => keys.some((k) => String(row[k] ?? '').toLowerCase().includes(q.toLowerCase()))) : rows
    if (sort) {
      const col = columns.find((c) => c.key === sort.key)
      const val = (row) => (col?.sortValue ? col.sortValue(row) : row[sort.key])
      r = [...r].sort((a, b) => {
        const x = val(a); const y = val(b)
        const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''))
        return sort.dir === 'asc' ? c : -c
      })
    }
    return r
  }, [rows, q, sort, columns, keys])
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const cur = Math.min(page, pages)
  const view = filtered.slice((cur - 1) * pageSize, cur * pageSize)
  const toggle = (key) => { setPage(1); setSort((s) => (s?.key === key ? (s.dir === 'asc' ? { key, dir: 'desc' } : null) : { key, dir: 'asc' })) }

  return (
    <Card className="p-0">
      <div className="flex flex-wrap items-center gap-3 border-b border-ink-100 p-4">
        <input className="input max-w-xs" placeholder={searchPlaceholder} value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} aria-label="Search" />
        {toolbar}
        {q && <button className="btn-ghost btn-sm" onClick={() => { setQ(''); setPage(1) }}>Clear search</button>}
        <label className="ml-auto flex items-center gap-2 text-xs text-ink-500">Rows
          <select className="input w-auto py-1" aria-label="Rows per page" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1) }}>{[5, 10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
      </div>
      {loading ? <SkeletonRows /> : error ? <div className="p-4"><ErrorState message={error} onRetry={onRetry} /></div> : filtered.length === 0 ? (
        <div className="p-4"><Empty text={q ? `No results for “${q}”.` : empty || 'Nothing here yet.'} /></div>
      ) : (
        <>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-ink-100/60 text-xs uppercase tracking-wide text-ink-500">
                <tr>{columns.map((c) => (
                  <th key={c.key} className="px-4 py-3 font-semibold" aria-sort={sort?.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                    {c.sortable ? <button className="inline-flex items-center gap-1 uppercase" onClick={() => toggle(c.key)}>{c.label}<span aria-hidden>{sort?.key === c.key ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}</span></button> : c.label}
                  </th>))}</tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {view.map((r, i) => (
                  <tr key={r.id || i} className={cx('hover:bg-ink-100/40', onRowClick && 'cursor-pointer', rowClass && rowClass(r))} onClick={onRowClick ? () => onRowClick(r) : undefined}>
                    {columns.map((c) => <td key={c.key} className="px-4 py-3 align-middle" onClick={c.key === 'act' ? (e) => e.stopPropagation() : undefined}>{c.render ? c.render(r) : r[c.key]}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="divide-y divide-ink-100 sm:hidden" aria-label="Results">
            {view.map((r, i) => {
              const act = columns.find((c) => c.key === 'act')
              const [first, ...rest] = columns.filter((c) => c.key !== 'act')
              const cell = (c) => (c.render ? c.render(r) : r[c.key])
              return (
                <li key={r.id || i} className={cx('space-y-2 p-4', onRowClick && 'cursor-pointer', rowClass && rowClass(r))} onClick={onRowClick ? () => onRowClick(r) : undefined}>
                  <div className="font-semibold">{cell(first)}</div>
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">{rest.map((c) => (
                    <div key={c.key} className="min-w-0"><dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">{c.label}</dt><dd className="break-words">{cell(c) ?? '—'}</dd></div>))}</dl>
                  {act && <div className="flex flex-wrap gap-2 pt-1" onClick={(e) => e.stopPropagation()}>{cell(act)}</div>}
                </li>)
            })}
          </ul>
          <Pagination page={cur} pages={pages} total={filtered.length} pageSize={pageSize} onPage={setPage} />
        </>
      )}
    </Card>
  )
}

/* ---------------- charts (SVG, no inline styles) ---------------- */
// series: [{key,label,tone}] when each datum has several values; otherwise data=[{label,value}]
export function BarChart({ data, series, height = 180 }) {
  const keys = series || [{ key: 'value', label: 'Value', tone: 'bar' }]
  const max = Math.max(1, ...data.flatMap((d) => keys.map((k) => Math.max(0, d[k.key] || 0))))
  const W = 100; const H = 100
  const group = W / Math.max(1, data.length)
  const bw = Math.min(group * 0.7, 14) / keys.length
  const fills = ['fill-brand-500', 'fill-ink-800', 'fill-emerald-500']
  const every = Math.ceil(data.length / 10)
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-44 w-full" role="img" aria-label="Bar chart">
        {[25, 50, 75].map((y) => <line key={y} x1="0" x2={W} y1={y} y2={y} className="stroke-ink-100" strokeWidth="0.3" />)}
        {data.map((d, i) => keys.map((k, j) => {
          const v = Math.max(0, d[k.key] || 0)
          const h = (v / max) * (H - 4)
          return <rect key={`${i}-${k.key}`} x={i * group + (group - bw * keys.length) / 2 + j * bw} y={H - h} width={bw * 0.9} height={h} rx="0.6" className={fills[j % fills.length]}><title>{`${d.label}: ${money(v)}`}</title></rect>
        }))}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-ink-500" aria-hidden>
        {data.map((d, i) => <span key={i} className="min-w-0 flex-1 truncate text-center">{i % every === 0 ? d.label : ''}</span>)}
      </div>
      {series && <div className="mt-2 flex flex-wrap gap-3 text-xs">{keys.map((k, j) => <span key={k.key} className="inline-flex items-center gap-1"><span className={cx('h-2.5 w-2.5 rounded-sm', ['bg-brand-500', 'bg-ink-800', 'bg-emerald-500'][j % 3])} />{k.label}</span>)}</div>}
      <span className="sr-only">{data.map((d) => `${d.label}: ${keys.map((k) => d[k.key]).join(', ')}`).join('; ')}</span>
    </div>
  )
}

export function DefList({ items }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
      {items.map(([k, v]) => (<div key={k} className="contents"><dt className="text-ink-500">{k}</dt><dd className="min-w-0 break-words font-medium">{v || '—'}</dd></div>))}
    </dl>
  )
}
