import { THEMES } from '../lib/themes.js'
import { useStore } from '../state/StoreContext.jsx'
import { cx } from './ui.jsx'

export function ThemeSelect({ className }) {
  const { theme, setTheme } = useStore()
  return (
    <select aria-label="Theme" className={cx('input w-auto py-1.5', className)} value={theme} onChange={(e) => setTheme(e.target.value)}>
      {THEMES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
    </select>
  )
}

export function ThemePicker() {
  const { theme, setTheme } = useStore()
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {THEMES.map((t) => (
        <button key={t.id} type="button" onClick={() => setTheme(t.id)} aria-pressed={theme === t.id}
          className={cx('flex items-center gap-3 rounded-xl p-3 text-left ring-1', theme === t.id ? 'bg-brand-50 ring-2 ring-brand-600' : 'bg-white ring-ink-300 hover:bg-ink-100')}>
          <span className={cx('h-10 w-10 shrink-0 rounded-lg', t.dot)} />
          <span><span className="block font-semibold">{t.name}</span><span className="block text-xs text-ink-500">{t.note}</span></span>
        </button>
      ))}
    </div>
  )
}

export function ModeToggle({ className }) {
  const { mode, setMode } = useStore()
  const dark = mode === 'dark'
  return <button type="button" className={cx('btn-ghost btn-sm', className)} aria-pressed={dark} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={() => setMode(dark ? 'light' : 'dark')}>{dark ? '☀️' : '🌙'}</button>
}
