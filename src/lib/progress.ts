// Progress is stored in localStorage. Every access is wrapped in try/catch so
// private mode / blocked storage never breaks the page.
const KEY = 'itm-progress-v1'
type Store = { done: Record<string, number>; quiz: Record<string, { score: number; total: number }> }

function read(): Store {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Store
  } catch { /* ignore */ }
  return { done: {}, quiz: {} }
}
function write(s: Store) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ }
  listeners.forEach((l) => l())
}
const listeners = new Set<() => void>()
export function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn) } }

export function isDone(slug: string) { return !!read().done[slug] }
export function setDone(slug: string, v: boolean) {
  const s = read()
  if (v) s.done[slug] = Date.now(); else delete s.done[slug]
  write(s)
}
export function recordQuiz(slug: string, score: number, total: number) {
  const s = read()
  const prev = s.quiz[slug]
  if (!prev || score >= prev.score) s.quiz[slug] = { score, total }
  if (score === total) s.done[slug] = s.done[slug] ?? Date.now()
  write(s)
}
export function quizResult(slug: string) { return read().quiz[slug] }
export function allProgress() { return read() }
export function resetProgress() { write({ done: {}, quiz: {} }) }

export function getPref(key: string, fallback: string) {
  try { return localStorage.getItem('itm-' + key) ?? fallback } catch { return fallback }
}
export function setPref(key: string, v: string) {
  try { localStorage.setItem('itm-' + key, v) } catch { /* ignore */ }
}
