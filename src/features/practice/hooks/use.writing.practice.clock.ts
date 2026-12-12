'use client'

import { useCallback, useSyncExternalStore } from 'react'

const CLOCK_EVENT = 'writing-practice-clock'
export function parseWritingPracticeClock(raw: string | null) {
  try {
    const value = raw ? JSON.parse(raw) : null
    return { elapsed: typeof value?.elapsed === 'number' && Number.isFinite(value.elapsed) && value.elapsed >= 0 ? value.elapsed : 0,
      submitted: value?.submitted === true, confirmed: value?.submitted === true && value?.confirmed === true }
  } catch { return { elapsed: 0, submitted: false, confirmed: false } }
}

/** One clock per account, exercise, and attempt; new attempts start with a fresh clock. */
export function useWritingPracticeClock(key: string | null) {
  const subscribe = useCallback((notify: () => void) => {
    window.addEventListener(CLOCK_EVENT, notify); window.addEventListener('storage', notify)
    return () => { window.removeEventListener(CLOCK_EVENT, notify); window.removeEventListener('storage', notify) }
  }, [])
  const snapshot = useCallback(() => {
    try { return key ? localStorage.getItem(key) || '{}' : '{}' } catch { return '{}' }
  }, [key])
  const raw = useSyncExternalStore(subscribe, snapshot, () => null)
  const value = parseWritingPracticeClock(raw)
  const save = useCallback((elapsed: number, submitted: boolean, confirmed = false) => {
    if (!key) return
    try {
      const previous = parseWritingPracticeClock(localStorage.getItem(key))
      const next = JSON.stringify({ elapsed, submitted, confirmed: submitted && (confirmed || previous.confirmed) })
      if (localStorage.getItem(key) === next) return
      localStorage.setItem(key, next)
      window.dispatchEvent(new Event(CLOCK_EVENT))
    } catch { /* Keep the active timer usable when device storage is unavailable. */ }
  }, [key])
  return { ...value, ready: raw !== null, save }
}
