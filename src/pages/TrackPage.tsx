import { Link } from 'react-router-dom'
import { LABS, topicsOfUnit } from '../content'
import { UNITS, unitVar, LAB_COLOR } from '../content/units'
import { useProgress } from '../lib/hooks'
import { resetProgress } from '../lib/progress'

export function TrackPage({ track }: { track: 'theory' | 'assembly' }) {
  const p = useProgress()
  const units = UNITS.filter((u) => u.track === track)
  return (
    <div className="grid gap-8">
      <header>
        <h1 className="h-display text-3xl sm:text-5xl font-bold">{track === 'theory' ? '🧠 Theory track' : '💻 Assembly track'}</h1>
        <p className="muted mt-2 max-w-2xl">{track === 'theory'
          ? 'Units T1–T7 from the lectures: how data is stored, how the CPU runs instructions, how fast it is, and how memory and I/O keep up.'
          : 'Units A1–A6: x86 assembly with MASM and Irvine32 in Visual Studio. Every code block opens in the step debugger.'}</p>
        <div className="flex gap-2 mt-4"><Link to={`/cheatsheet/${track}`} className="btn">📄 Cheat sheet</Link><Link to="/exam" className="btn">📝 Exam mode</Link>
          <button className="btn ml-auto text-xs" onClick={() => { if (confirm('Reset all progress on this device?')) resetProgress() }}>Reset progress</button></div>
      </header>
      {units.map((u) => {
        const ts = topicsOfUnit(u.id)
        const d = ts.filter((t) => p.done[t.slug]).length
        return (
          <section key={u.id} id={u.id} className="grid gap-3 scroll-mt-20" style={{ ['--u' as string]: unitVar(u.id) }}>
            <div className="flex items-end gap-3 flex-wrap">
              <span className="h-display text-4xl text-u font-bold">{u.id}</span>
              <div><h2 className="h-display text-xl">{u.emoji} {u.title}</h2><p className="text-sm muted">{u.blurb} <span className="mono text-xs">({u.lectures})</span></p></div>
              <span className="ml-auto mono text-sm">{d}/{ts.length} done</span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ts.map((t) => {
                const q = p.quiz[t.slug]
                return (
                  <Link key={t.slug} to={`/${t.slug}`} className="glass p-4 border-u hover:-translate-y-0.5 transition" style={{ borderLeftWidth: 4 }}>
                    <div className="flex items-center gap-2"><b>{t.title}</b>{p.done[t.slug] && <span className="ml-auto" title="Done">✅</span>}</div>
                    <p className="text-sm muted mt-1 line-clamp-2">{t.oneLiner.replace(/\*\*|`/g, '')}</p>
                    {q && <p className="text-xs mono mt-2 text-u">quiz best {q.score}/{q.total}</p>}
                  </Link>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}

export function LabsIndex() {
  const p = useProgress()
  return (
    <div className="grid gap-6" style={{ ['--u' as string]: LAB_COLOR }}>
      <header>
        <span className="chip bg-u-soft text-u mono">LAB NOTEBOOK · SEPARATE FROM LECTURES</span>
        <h1 className="h-display text-3xl sm:text-5xl font-bold mt-3">🧪 Labs track</h1>
        <p className="muted mt-2 max-w-2xl">Fourteen labs from the L01 lab plan. Every MASM program uses <span className="mono">INCLUDE Irvine32.inc</span> and the flat model, assembles in Visual Studio, and runs in the step debugger here.</p>
        <Link to="/cheatsheet/labs" className="btn mt-4">📄 Labs cheat sheet</Link>
      </header>
      <div className="grid sm:grid-cols-2 gap-3">
        {LABS.map((l) => (
          <Link key={l.slug} to={`/${l.slug}`} className="p-4 rounded-xl border-2 border-dashed border-u hover:bg-u-soft transition flex gap-4" style={{ background: 'var(--panel-solid)' }}>
            <span className="mono text-3xl font-bold text-u">{String(l.num).padStart(2, '0')}</span>
            <span className="flex-1"><b>{l.title}</b><span className="block text-sm muted">{l.goal}</span>
              <span className="chip mt-2 bg-u-soft text-u mono">{l.language === 'java' ? 'JAVA' : 'MASM · IRVINE32'}</span></span>
            {p.done[l.slug] && <span>✅</span>}
          </Link>
        ))}
      </div>
    </div>
  )
}
