import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MachineZoom } from '../components/Machine'
import { LABS, TOPICS } from '../content'
import { UNITS, unitVar, LAB_COLOR } from '../content/units'
import { useProgress } from '../lib/hooks'

export function Home() {
  const p = useProgress()
  const doneT = (track: string) => TOPICS.filter((t) => UNITS.find((u) => u.id === t.unit)?.track === track)
  const pct = (list: { slug: string }[]) => list.length ? Math.round((list.filter((x) => p.done[x.slug]).length / list.length) * 100) : 0
  const tracks = [
    { to: '/theory', emoji: '🧠', name: 'Theory track', sub: 'Units T1–T7', desc: 'Numbers, MARS, addressing, performance, Flynn, cache and interrupts.', color: 'var(--u-T6)', units: UNITS.filter((u) => u.track === 'theory'), pct: pct(doneT('theory')) },
    { to: '/assembly', emoji: '💻', name: 'Assembly track', sub: 'Units A1–A6', desc: 'x86 with MASM + Irvine32: MOV to recursion, with a live step debugger.', color: 'var(--u-A1)', units: UNITS.filter((u) => u.track === 'assembly'), pct: pct(doneT('assembly')) },
    { to: '/labs', emoji: '🧪', name: 'Labs track', sub: 'Labs 01–14', desc: 'Runnable programs, tasks with hidden solutions and viva questions.', color: LAB_COLOR, units: [], pct: pct(LABS) },
  ]
  return (
    <div className="grid gap-10">
      <section className="grid lg:grid-cols-[1fr_1.4fr] gap-8 items-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <span className="chip bg-u-soft text-u" style={{ ['--u' as string]: 'var(--u-T6)' }}>CSC325 · COMPUTER ORGANIZATION & ASSEMBLY LANGUAGE</span>
          <h1 className="h-display text-4xl sm:text-6xl font-bold mt-4 leading-[1.05]">
            Inside the <span style={{ background: 'linear-gradient(90deg,var(--u-T6),var(--u-A1),var(--u-A4))', WebkitBackgroundClip: 'text', color: 'transparent' }}>Machine</span>
          </h1>
          <p className="text-lg muted mt-4 max-w-xl">Zoom into a computer, level by level. Watch bytes fly along the buses, registers flash, flags light up and caches fill. Every concept is something you can see happen and play with.</p>
          <div className="flex flex-wrap gap-3 mt-6">
            <Link to="/t1/number-systems" className="btn btn-u" style={{ ['--u' as string]: 'var(--u-T1)' }}>Start with T1 →</Link>
            <Link to="/debugger" className="btn" style={{ ['--u' as string]: 'var(--u-A2)' }}>🐞 Open the x86 debugger</Link>
            <Link to="/cache-sim" className="btn" style={{ ['--u' as string]: 'var(--u-T6)' }}>⚡ Cache simulator</Link>
          </div>
          <p className="text-xs muted mt-4">Tip: press <kbd className="mono">Ctrl K</kbd> to search, and <kbd className="mono">← → space</kbd> to drive any animation.</p>
        </motion.div>
        <MachineZoom />
      </section>

      <section className="grid md:grid-cols-3 gap-4">
        {tracks.map((t, i) => (
          <motion.div key={t.to} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }}>
            <Link to={t.to} className="glass p-5 block h-full glow-u hover:-translate-y-1 transition" style={{ ['--u' as string]: t.color }}>
              <div className="flex items-center gap-3"><span className="text-3xl">{t.emoji}</span><div><div className="h-display text-xl text-u">{t.name}</div><div className="text-xs muted">{t.sub}</div></div>
                <span className="ml-auto mono text-sm">{t.pct}%</span></div>
              <p className="mt-3 text-sm muted">{t.desc}</p>
              <div className="h-1.5 rounded-full mt-4 overflow-hidden" style={{ background: 'var(--line)' }}><div className="h-full bg-u" style={{ width: `${t.pct}%` }} /></div>
              {t.units.length > 0 && <div className="flex flex-wrap gap-1.5 mt-4">{t.units.map((u) => <span key={u.id} className="chip" style={{ background: `color-mix(in oklab, ${unitVar(u.id)} 18%, transparent)`, color: unitVar(u.id) }}>{u.id} {u.short}</span>)}</div>}
            </Link>
          </motion.div>
        ))}
      </section>

      <section className="glass p-5">
        <h2 className="h-display text-lg mb-3">🎨 Colour = unit</h2>
        <p className="muted text-sm mb-3">Each unit keeps the same colour in the nav, the machine map, diagrams and quiz cards, so you can remember by colour.</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {UNITS.map((u) => (
            <Link key={u.id} to={`/${u.track}#${u.id}`} className="rounded-xl p-3 border line hover:glow-u transition" style={{ ['--u' as string]: unitVar(u.id), background: `color-mix(in oklab, ${unitVar(u.id)} 10%, transparent)` }}>
              <div className="mono text-u font-bold">{u.id}</div><div className="text-xs">{u.emoji} {u.title}</div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
