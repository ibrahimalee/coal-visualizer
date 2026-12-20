import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { subscribe, allProgress } from './progress'

export function useReducedMotion() {
  const [r, setR] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!m) return
    const fn = () => setR(m.matches)
    m.addEventListener('change', fn)
    return () => m.removeEventListener('change', fn)
  }, [])
  return r
}

let snap = JSON.stringify(allProgress())
export function useProgress() {
  return JSON.parse(useSyncExternalStore(
    (cb) => subscribe(() => { snap = JSON.stringify(allProgress()); cb() }),
    () => snap,
  )) as ReturnType<typeof allProgress>
}

/**
 * Generic step controller used by every animation: play / pause / step / replay / speed.
 * Keyboard (when `keys` is true and this stepper is the "active" one): ← → and space.
 */
let activeStepper: symbol | null = null
export function useStepper(count: number, opts: { keys?: boolean; baseMs?: number; autoplay?: boolean } = {}) {
  const { keys = true, baseMs = 1100 } = opts
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(!!opts.autoplay)
  const [speed, setSpeed] = useState(1)
  const id = useRef(Symbol('stepper'))
  const last = Math.max(0, count - 1)

  useEffect(() => { if (step > last) setStep(last) }, [last, step])
  useEffect(() => {
    if (!playing) return
    if (step >= last) { setPlaying(false); return }
    // Paced slower than the raw value so each change can finish animating and be read.
    const ms = baseMs < 400 ? baseMs * 1.5 : Math.max(1200, baseMs * 1.5)
    const t = setTimeout(() => setStep((s) => Math.min(last, s + 1)), ms / speed)
    return () => clearTimeout(t)
  }, [playing, step, last, speed, baseMs])

  const next = useCallback(() => setStep((s) => Math.min(last, s + 1)), [last])
  const prev = useCallback(() => setStep((s) => Math.max(0, s - 1)), [])
  const reset = useCallback(() => { setStep(0); setPlaying(false) }, [])
  const toggle = useCallback(() => {
    setPlaying((p) => {
      if (!p && step >= last) setStep(0)
      return !p
    })
  }, [step, last])
  const claim = useCallback(() => { activeStepper = id.current }, [])

  useEffect(() => {
    if (!keys) return
    if (activeStepper === null) activeStepper = id.current
    const onKey = (e: KeyboardEvent) => {
      if (activeStepper !== id.current) return
      const t = e.target as HTMLElement
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return
      if (e.key === 'ArrowRight') { e.preventDefault(); next() }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prev() }
      else if (e.key === ' ') { e.preventDefault(); toggle() }
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); if (activeStepper === id.current) activeStepper = null }
  }, [keys, next, prev, toggle])

  return { step, setStep, next, prev, reset, toggle, playing, setPlaying, speed, setSpeed, count, last, claim }
}
export type Stepper = ReturnType<typeof useStepper>
