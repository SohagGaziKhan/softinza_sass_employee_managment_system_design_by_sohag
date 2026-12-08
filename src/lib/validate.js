// Tiny validators. Each returns an error string or '' (valid).
export const required = (v, label = 'This field') => (String(v ?? '').trim() ? '' : `${label} is required`)
export const minLen = (v, n, label = 'This field') => (String(v ?? '').trim().length >= n ? '' : `${label} must be at least ${n} characters`)
export const email = (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v ?? '').trim()) ? '' : 'Enter a valid email address')
export const phone = (v) => (/^[+\d][\d\s-]{6,17}$/.test(String(v ?? '').trim()) ? '' : 'Enter a valid phone number')
export const url = (v) => (/^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(String(v ?? '').trim()) ? '' : 'Enter a valid link starting with http:// or https://')
export const positive = (v, label = 'Value') => (Number(v) > 0 ? '' : `${label} must be greater than 0`)
export const nonNegative = (v, label = 'Value') => (v !== '' && v !== null && Number(v) >= 0 ? '' : `${label} cannot be negative`)
export const integer = (v, label = 'Value') => (Number.isInteger(Number(v)) ? '' : `${label} must be a whole number`)

// run({ field: [fn, fn] ... }, values) → { errors, ok }
export function validate(rules, values) {
  const errors = {}
  for (const [field, fns] of Object.entries(rules)) {
    for (const fn of fns) {
      const msg = fn(values[field], values)
      if (msg) { errors[field] = msg; break }
    }
  }
  return { errors, ok: Object.keys(errors).length === 0 }
}
