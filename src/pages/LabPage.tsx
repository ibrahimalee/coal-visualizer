import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { LABS, topicBySlug } from '../content'
import { LAB_COLOR, unitVar } from '../content/units'
import { CodeBlock } from '../components/CodeBlock'
import { Rich } from './TopicPage'
import { setDone } from '../lib/progress'
import { useProgress } from '../lib/hooks'

function Reveal({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <button className="btn text-xs" onClick={() => setOpen((o) => !o)} aria-expanded={open}>{open ? 'Hide' : label}</button>
      {open && <div className="mt-2">{children}</div>}
    </div>
  )
}

export function LabPage() {
  const { num } = useParams()
  const lab = LABS.find((l) => l.slug === `labs/${num}`)
  const p = useProgress()
  const [checks, setChecks] = useState<Record<number, boolean>>({})
  if (!lab) return <div className="glass p-6">Lab not found. <Link to="/labs" className="underline">All labs</Link></div>
  const i = LABS.indexOf(lab)
  const prev = LABS[i - 1], next = LABS[i + 1]
  const done = !!p.done[lab.slug]
  return (
    <article className="grid gap-8 max-w-5xl mx-auto" style={{ ['--u' as string]: LAB_COLOR }}>
      <header className="rounded-2xl border-2 border-u p-6 relative overflow-hidden" style={{ background: 'var(--panel-solid)' }}>
        <div className="absolute right-4 top-2 mono text-[7rem] leading-none font-bold opacity-10 text-u select-none">{String(lab.num).padStart(2, '0')}</div>
        <Link to="/labs" className="muted text-sm hover:underline">🧪 Labs</Link>
        <h1 className="h-display text-3xl sm:text-4xl font-bold mt-2">Lab {String(lab.num).padStart(2, '0')} · <span className="text-u">{lab.title}</span></h1>
        <p className="mt-3 text-lg"><b className="text-u">Goal:</b> {lab.goal}</p>
        <div className="flex gap-2 mt-4 flex-wrap">
          <span className="chip bg-u-soft text-u mono">{lab.language === 'java' ? 'JAVA' : 'MASM · IRVINE32 · FLAT MODEL'}</span>
          {lab.related.map((r) => { const t = topicBySlug(r); return t ? <Link key={r} to={`/${r}`} className="chip" style={{ color: unitVar(t.unit), background: `color-mix(in oklab, ${unitVar(t.unit)} 14%, transparent)` }}>📖 {t.title}</Link> : null })}
          <button className={`btn ml-auto ${done ? 'btn-u' : ''}`} onClick={() => setDone(lab.slug, !done)}>{done ? '✅ Lab done' : 'Mark lab done'}</button>
        </div>
      </header>

      <section className="grid md:grid-cols-[1fr_1.2fr] gap-6">
        <div className="grid gap-2 content-start">
          <h2 className="h-display text-lg">📌 Concepts</h2>
          <ul className="grid gap-2">{lab.concepts.map((c, k) => <li key={k} className="flex gap-2 text-sm"><span className="text-u mono">▸</span><span><Rich text={c} /></span></li>)}</ul>
        </div>
        {lab.setup && (
          <div className="rounded-xl border border-dashed border-u p-4" style={{ background: 'var(--panel-solid)' }}>
            <h2 className="h-display text-lg">🛠️ {lab.setup.heading}</h2>
            <ol className="grid gap-2 mt-2 text-sm">{lab.setup.steps.map((s, k) => (
              <li key={k}><label className="flex gap-2 items-start cursor-pointer"><input type="checkbox" className="mt-1 accent-[var(--u-LAB)]" checked={!!checks[k]} onChange={(e) => setChecks((c) => ({ ...c, [k]: e.target.checked }))} /><span className={checks[k] ? 'line-through muted' : ''}><Rich text={s} /></span></label></li>
            ))}</ol>
            <p className="text-xs muted mt-2">{Object.values(checks).filter(Boolean).length}/{lab.setup.steps.length} checked</p>
          </div>
        )}
      </section>

      <section className="grid gap-3">
        <h2 className="h-display text-lg">💾 The program</h2>
        <CodeBlock code={lab.program.code} title={lab.program.title} lang={lab.language} input={lab.program.input} />
        {lab.language === 'masm' && <p className="text-sm muted">Press <b>▶ Open in debugger</b> to step through it here, line by line, with registers, flags, memory and the stack.</p>}
        <h3 className="font-bold mt-2">🖥️ Expected console output</h3>
        <pre className="mono text-sm p-4 rounded-xl overflow-x-auto scrollbar-thin" style={{ background: '#000', color: '#d6ffe9' }}>{lab.expected}</pre>
      </section>

      <section className="grid gap-3">
        <h2 className="h-display text-lg">🏋️ Practice tasks</h2>
        {lab.tasks.map((t, k) => (
          <div key={k} className="rounded-xl border line p-4 grid gap-2" style={{ background: 'var(--panel-solid)' }}>
            <p><b className="mono text-u mr-2">Task {k + 1}</b><Rich text={t.q} /></p>
            <Reveal label="Show solution">{t.code ? <CodeBlock code={t.solution} lang={lab.language} title={`task${k + 1}${lab.language === 'java' ? '.java' : '.asm'}`} /> : <p className="text-sm whitespace-pre-line bg-u-soft rounded-lg p-3"><Rich text={t.solution} /></p>}</Reveal>
          </div>
        ))}
      </section>

      <section className="grid gap-3">
        <h2 className="h-display text-lg">🎤 Viva questions</h2>
        <div className="grid gap-2">{lab.viva.map((v, k) => (
          <details key={k} className="rounded-xl border line p-3" style={{ background: 'var(--panel-solid)' }}>
            <summary className="font-semibold flex gap-2"><span className="text-u">Q{k + 1}.</span> <Rich text={v.q} /></summary>
            <p className="mt-2 text-sm muted"><Rich text={v.a} /></p>
          </details>
        ))}</div>
      </section>

      <nav className="grid sm:grid-cols-2 gap-3">
        {prev ? <Link to={`/${prev.slug}`} className="rounded-xl border line p-4" style={{ background: 'var(--panel-solid)' }}><span className="muted text-xs">← Lab {prev.num}</span><div className="font-semibold text-u">{prev.title}</div></Link> : <span />}
        {next && <Link to={`/${next.slug}`} className="rounded-xl border line p-4 text-right" style={{ background: 'var(--panel-solid)' }}><span className="muted text-xs">Lab {next.num} →</span><div className="font-semibold text-u">{next.title}</div></Link>}
      </nav>
    </article>
  )
}
