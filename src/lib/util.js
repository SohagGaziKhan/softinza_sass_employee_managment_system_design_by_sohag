// Small pure helpers shared by UI and tests.
export const cx = (...a) => a.filter(Boolean).join(' ')
export const money = (n) => `৳${Math.round(Number(n) || 0).toLocaleString('en-US')}`
let counter = 0
export const uid = (p = 'id') => `${p}-${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`

const pad = (n) => String(n).padStart(2, '0')
export const iso = (d) => {
  const x = new Date(d)
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`
}
export const today = () => iso(Date.now())
export const addDays = (isoDate, n) => {
  const [y, m, d] = isoDate.split('-').map(Number)
  return iso(new Date(y, m - 1, d + n))
}
export const fmtTime = (ms) => {
  const x = new Date(ms)
  return `${pad(x.getHours())}:${pad(x.getMinutes())}`
}
export const fmtDateTime = (ms) => `${iso(ms)} ${fmtTime(ms)}`
export const minutesAgo = (ms, now = Date.now()) => Math.max(0, Math.floor((now - ms) / 60000))
export const daysBetween = (a, b) => {
  const [y1, m1, d1] = a.split('-').map(Number)
  const [y2, m2, d2] = b.split('-').map(Number)
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000)
}
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
