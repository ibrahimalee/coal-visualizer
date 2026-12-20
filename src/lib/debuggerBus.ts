// Hands a program from any code block to the /debugger page.
export interface PendingProgram { code: string; title?: string; input?: string[] }
const KEY = 'itm-debugger-program'
let pending: PendingProgram | null = null
export function openInDebugger(code: string, title?: string, input?: string[]) {
  pending = { code, title, input }
  try { sessionStorage.setItem(KEY, JSON.stringify(pending)) } catch { /* ignore */ }
}
export function takeProgram(): PendingProgram | null {
  if (pending) return pending
  try {
    const raw = sessionStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as PendingProgram
  } catch { /* ignore */ }
  return null
}
