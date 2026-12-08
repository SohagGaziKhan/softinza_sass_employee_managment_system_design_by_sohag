import { useState } from 'react'
import { validate } from '../lib/validate.js'

// Minimal form state with rule-based validation. rules: { field: [validatorFn, ...] }
export function useForm(initial, rules = {}) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const set = (field) => (e) => {
    const v = e && e.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e
    setValues((s) => ({ ...s, [field]: v }))
    if (errors[field]) setErrors((s) => ({ ...s, [field]: '' }))
  }
  const check = () => {
    const r = validate(rules, values)
    setErrors(r.errors)
    return r.ok
  }
  const reset = (next = initial) => { setValues(next); setErrors({}) }
  return { values, errors, set, setValues, setErrors, check, reset }
}
