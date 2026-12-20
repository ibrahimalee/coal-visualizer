import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LABS, TOPICS } from '../content'
import { UNITS, unitVar, LAB_COLOR } from '../content/units'
import { getPref, setPref } from '../lib/progress'

function useTheme() {
  const [theme, setTheme] = useState(() => getPref('theme', 'dark'))
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    setPref('theme', theme)
  }, [theme])
  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))] as const
}

interface Hit { to: string; title: string; sub: string; color: string; text: string }
function buildIndex(): Hit[] {
  const hits: Hit[] = TOPICS.map((t) => ({
    to: `/${t.slug}`, title: t.title, sub: `${t.unit} · ${UNITS.find((u) => u.id === t.unit)?.title}`, color: unitVar(t.unit),
    text: [t.title, t.oneLiner, ...t.keyPoints, ...(t.tags ?? []), ...(t.sections ?? []).map((s) => s.heading + ' ' + (s.body ?? []).join(' ')), t.worked.question, ...t.mistakes].join(' ').toLowerCase(),
  }))
  LABS.forEach((l) => hits.push({ to: `/${l.slug}`, title: `Lab ${String(l.num).padStart(2, '0')}: ${l.title}`, sub: 'Labs', color: LAB_COLOR, text: [l.title, l.goal, ...l.concepts].join(' ').toLowerCase() }))
  ;[['/debugger', 'x86 Step Debugger', 'Tool'], ['/cheatsheet/theory', 'Theory cheat sheet', 'Cheat sheet'], ['/cheatsheet/assembly', 'Assembly cheat sheet', 'Cheat sheet'], ['/cheatsheet/labs', 'Labs cheat sheet', 'Cheat sheet'], ['/exam', 'Exam mode', 'Tool'], ['/cache-sim', 'Cache simulator', 'Tool']].forEach(([to, title, sub]) =>
    hits.push({ to, title, sub, color: 'var(--u-T6)', text: title.toLowerCase() }))
  return hits
}

function Search({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const nav = useNavigate()
  const index = useMemo(buildIndex, [])
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  const results = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length) return index.slice(0, 8)
    return index
      .map((h) => ({ h, s: words.reduce((acc, w) => acc + (h.title.toLowerCase().includes(w) ? 5 : 0) + (h.text.includes(w) ? 1 : -100), 0) }))
      .filter((r) => r.s > 0).sort((a, b) => b.s - a.s).slice(0, 12).map((r) => r.h)
  }, [q, index])
  const go = (h: Hit) => { nav(h.to); onClose() }
  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-start justify-center p-4 pt-[10vh]" onClick={onClose}>
      <div className="glass w-full max-w-xl p-3" style={{ background: 'var(--panel-solid)' }} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Search">
        <input ref={ref} className="input w-full !font-sans text-base" placeholder="Search topics, labs, instructions (e.g. LRU, MOVSX, EAT)…" value={q}
          onChange={(e) => { setQ(e.target.value); setSel(0) }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onClose()
            if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(results.length - 1, s + 1)) }
            if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)) }
            if (e.key === 'Enter' && results[sel]) go(results[sel])
          }} aria-label="Search query" />
        <ul className="mt-2 max-h-[60vh] overflow-y-auto scrollbar-thin">
          {results.map((h, i) => (
            <li key={h.to}>
              <button className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-3 ${i === sel ? 'bg-u-soft' : ''}`} style={{ ['--u' as string]: h.color }} onMouseEnter={() => setSel(i)} onClick={() => go(h)}>
                <span className="w-2 h-2 rounded-full bg-u flex-none" />
                <span className="flex-1"><span className="font-semibold">{h.title}</span><span className="block text-xs muted">{h.sub}</span></span>
              </button>
            </li>
          ))}
          {!results.length && <li className="muted p-3 text-sm">No matches.</li>}
        </ul>
      </div>
    </div>
  )
}

export function Layout() {
  const [theme, toggle] = useTheme()
  const [search, setSearch] = useState(false)
  const [menu, setMenu] = useState(false)
  const loc = useLocation()
  const isLab = loc.pathname.startsWith('/labs')
  useEffect(() => { window.scrollTo(0, 0); setMenu(false) }, [loc.pathname])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(true) }
      if (e.key === '/' && !(e.target as HTMLElement).closest('input,textarea,select')) { e.preventDefault(); setSearch(true) }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  const links = [
    { to: '/theory', label: '🧠 Theory', color: 'var(--u-T6)' },
    { to: '/assembly', label: '💻 Assembly', color: 'var(--u-A1)' },
    { to: '/labs', label: '🧪 Labs', color: LAB_COLOR },
    { to: '/debugger', label: '🐞 Debugger', color: 'var(--u-A2)' },
    { to: '/exam', label: '📝 Exam', color: 'var(--u-A4)' },
    { to: '/cheatsheet/theory', label: '📄 Cheat sheets', color: 'var(--u-T1)' },
  ]
  return (
    <div className={`min-h-screen ${isLab ? 'lab-bg' : 'circuit-bg'}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-2">Skip to content</a>
      <header className="sticky top-0 z-40 border-b line" style={{ background: 'color-mix(in oklab, var(--bg) 78%, transparent)', backdropFilter: 'blur(14px)' }}>
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2 font-bold" aria-label="Inside the Machine home">
            <img src="/chip.svg" alt="" className="w-7 h-7" />
            <span className="h-display text-sm sm:text-base">Inside the Machine</span>
          </Link>
          <nav className="hidden lg:flex items-center gap-1 ml-4">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} style={{ ['--u' as string]: l.color }}
                className={({ isActive }) => `px-3 py-1.5 rounded-lg text-sm font-semibold transition ${isActive || (l.to.startsWith('/cheatsheet') && loc.pathname.startsWith('/cheatsheet')) ? 'bg-u-soft text-u' : 'muted hover:text-[var(--text)]'}`}>{l.label}</NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <button className="btn !min-h-0 !py-1.5 text-xs" onClick={() => setSearch(true)} aria-label="Search (Ctrl+K)">🔍 <span className="hidden sm:inline muted">Search</span> <kbd className="hidden sm:inline mono muted text-[10px]">Ctrl K</kbd></button>
            <button className="btn !min-h-0 !py-1.5 text-xs" onClick={toggle} aria-label="Toggle light/dark theme">{theme === 'dark' ? '☀️' : '🌙'}</button>
            <button className="btn !min-h-0 !py-1.5 text-xs lg:hidden" onClick={() => setMenu((m) => !m)} aria-label="Menu" aria-expanded={menu}>☰</button>
          </div>
        </div>
        {menu && (
          <nav className="lg:hidden border-t line px-4 py-2 grid grid-cols-2 gap-1">
            {links.map((l) => <NavLink key={l.to} to={l.to} className="px-3 py-2 rounded-lg text-sm font-semibold" style={{ color: l.color }}>{l.label}</NavLink>)}
          </nav>
        )}
      </header>
      <main id="main" className="max-w-7xl mx-auto px-4 py-6 sm:py-10"><Outlet /></main>
      <footer className="border-t line py-6 text-center text-xs muted">
        Inside the Machine · CSC325 COAL (COMSATS) · built from the course slides, Irvine 7e and Stallings 8e · <Link to="/cache-sim" className="underline">cache simulator</Link> · <Link to="/debugger" className="underline">debugger</Link>
      </footer>
      {search && <Search onClose={() => setSearch(false)} />}
    </div>
  )
}
