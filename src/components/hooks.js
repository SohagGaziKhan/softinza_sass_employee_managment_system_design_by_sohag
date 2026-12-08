import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

// re-render every `ms` so "minutes ago" / delayed highlights stay fresh
export function useNow(ms = 30000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

// Demo loading/error lifecycle. In a real build, replace with your data hook's isLoading / error.
// Add ?demoError=1 to any URL to preview the error state; the first Retry clears it.
export function useDemoLoad(delay = 350) {
  const [attempt, setAttempt] = useState(0)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    setLoading(true)
    const t = setTimeout(() => setLoading(false), delay)
    return () => clearTimeout(t)
  }, [attempt, delay])
  const wantsError = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('demoError') === '1'
  return { loading, error: !loading && wantsError && attempt === 0 ? 'Could not load data. Please check your connection.' : '', retry: () => setAttempt((a) => a + 1) }
}

export function useLocalState(key, initial) {
  const [v, setV] = useState(() => {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : initial } catch { return initial }
  })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* ignore */ } }, [key, v])
  return [v, setV]
}

// Tab state kept in the URL (?tab=) so drawer submenus, refresh and Back/Forward all work.
export function useTabParam(values, fallback) {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const v = new URLSearchParams(search).get('tab')
  const tab = values.includes(v) ? v : fallback
  return [tab, (t) => navigate(`${pathname}?tab=${t}`, { replace: true })]
}
