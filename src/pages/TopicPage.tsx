import { Suspense, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { TOPICS, topicBySlug } from '../content'
import { unitById, unitVar } from '../content/units'
import type { Section, Worked } from '../content/types'
import { MiniMap } from '../components/Machine'
import { Quiz } from '../components/Quiz'
import { ScrollStory } from '../components/ScrollStory'
import { CodeBlock } from '../components/CodeBlock'
import { WIDGETS } from '../widgets'
import { setDone } from '../lib/progress'
import { useProgress } from '../lib/hooks'

export function Rich({ text }: { text: string }) {
  // **bold** and `code` inline formatting
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/)
  return <>{parts.map((p, i) => p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith('`') ? <code key={i} className="mono text-[0.9em] px-1 rounded bg-u-soft">{p.slice(1, -1)}</code> : p)}</>
}

export function Paragraphs({ lines }: { lines: string[] }) {
  const out: React.ReactNode[] = []
  let bullets: string[] = []
  const flush = () => { if (bullets.length) { out.push(<ul key={out.length} className="list-disc pl-5 grid gap-1">{bullets.map((b, i) => <li key={i}><Rich text={b} /></li>)}</ul>); bullets = [] } }
  lines.forEach((l) => { if (l.startsWith('• ')) bullets.push(l.slice(2)); else { flush(); out.push(<p key={out.length}><Rich text={l} /></p>) } })
  flush()
  return <div className="grid gap-2 leading-relaxed">{out}</div>
}

export function Widget({ k, props }: { k: string; props?: Record<string, unknown> }) {
  const W = WIDGETS[k]
  if (!W) return <div className="muted">Widget “{k}” not found</div>
  return <Suspense fallback={<div className="glass h-48 grid place-items-center muted">Loading interactive…</div>}><W {...(props ?? {})} /></Suspense>
}

export function SectionView({ s }: { s: Section }) {
  return (
    <section className="grid gap-3">
      <h3 className="h-display text-lg">{s.heading}</h3>
      {s.body && <Paragraphs lines={s.body} />}
      {s.table && (
        <div className="glass overflow-x-auto scrollbar-thin p-2"><table className="t mono">
          <thead><tr>{s.table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{s.table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}><Rich text={c} /></td>)}</tr>)}</tbody>
        </table></div>
      )}
      {s.code && <CodeBlock code={s.code.code} title={s.code.title} input={s.code.input} lang={s.code.title.endsWith('.java') ? 'java' : 'masm'} runnable={!s.code.title.endsWith('.java')} />}
      {s.widget && <Widget k={s.widget} props={s.widgetProps} />}
    </section>
  )
}

export function WorkedExample({ w }: { w: Worked }) {
  const [show, setShow] = useState(false)
  return (
    <div className="glass p-5 grid gap-4">
      <div><span className="chip bg-u-soft text-u">WORKED EXAMPLE · from the slides</span><h3 className="h-display text-lg mt-2">{w.title}</h3>
        <p className="mt-2 whitespace-pre-line"><Rich text={w.question} /></p></div>
      <div><h4 className="font-bold mb-1">🧭 How to attempt it</h4><ol className="list-decimal pl-5 grid gap-1">{w.approach.map((a, i) => <li key={i}><Rich text={a} /></li>)}</ol></div>
      <div><h4 className="font-bold mb-2">✍️ Full solution</h4>
        <ol className="grid gap-2">{w.steps.map((st, i) => (
          <li key={i} className="flex gap-3"><span className="mono text-u font-bold w-6 flex-none">{i + 1}</span><span className="whitespace-pre-line mono text-[0.86rem] leading-relaxed"><Rich text={st} /></span></li>
        ))}</ol></div>
      <div className="rounded-xl p-4 border border-dashed border-u">
        <h4 className="font-bold">🎯 Your turn</h4>
        <p className="mt-1 whitespace-pre-line"><Rich text={w.practice.q} /></p>
        <button className="btn mt-3" onClick={() => setShow((v) => !v)}>{show ? 'Hide answer' : 'Show answer'}</button>
        {show && <p className="mt-3 mono text-sm whitespace-pre-line bg-u-soft rounded-lg p-3"><Rich text={w.practice.a} /></p>}
      </div>
    </div>
  )
}

export function TopicPage() {
  const params = useParams()
  const slug = `${params.unit}/${params.topic}`
  const t = topicBySlug(slug)
  const progress = useProgress()
  if (!t) return <div className="glass p-8">Topic not found. <Link to="/" className="underline">Go home</Link></div>
  const u = unitById(t.unit)
  const idx = TOPICS.indexOf(t)
  const prev = TOPICS[idx - 1], next = TOPICS[idx + 1]
  const done = !!progress.done[slug]
  const track = u.track === 'theory' ? 'Theory' : 'Assembly'
  return (
    <article style={{ ['--u' as string]: unitVar(t.unit) }} className="grid gap-8">
      <header className="grid gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Link to={`/${u.track}`} className="muted hover:underline">{track}</Link><span className="muted">›</span>
          <span className="chip bg-u-soft text-u">{u.emoji} {u.id} · {u.title}</span>
          <span className="muted text-xs">{u.lectures}</span>
        </div>
        <h1 className="h-display text-3xl sm:text-5xl font-bold leading-tight"><span className="text-u">{t.title}</span></h1>
        <div className="glass p-4 flex items-start gap-3 glow-u">
          <span className="text-2xl">💡</span>
          <div className="flex-1"><div className="text-xs uppercase tracking-widest text-u font-bold">In one sentence</div><p className="text-lg mt-1"><Rich text={t.oneLiner} /></p></div>
          <button className={`btn ${done ? 'btn-u' : ''}`} onClick={() => setDone(slug, !done)} aria-pressed={done}>{done ? '✅ Done' : 'Mark done'}</button>
        </div>
      </header>

      <div className="grid lg:grid-cols-[1fr_300px] gap-8 items-start">
        <div className="grid gap-10 min-w-0">
          {t.story && <section className="grid gap-3"><h2 className="h-display text-xl">🎬 Watch it happen</h2><ScrollStory {...t.story} /></section>}
          {t.widgets.map((w, i) => (
            <section key={i} className="grid gap-3">
              <h2 className="h-display text-xl">{w.title ?? (i === 0 ? '🕹️ Play with it' : '🕹️ More to explore')}</h2>
              <Widget k={w.key} props={w.props} />
            </section>
          ))}
          {t.sections?.map((s, i) => <SectionView key={i} s={s} />)}
          <section className="grid gap-3"><h2 className="h-display text-xl">📝 Worked example</h2><WorkedExample w={t.worked} /></section>
          <section className="grid gap-3">
            <h2 className="h-display text-xl">⚠️ Common mistakes</h2>
            <ul className="grid gap-2">{t.mistakes.map((m, i) => <li key={i} className="glass p-3 flex gap-3" style={{ borderColor: 'color-mix(in oklab,#ff5470 40%,transparent)' }}><span>⚠️</span><span><Rich text={m} /></span></li>)}</ul>
          </section>
          <section className="grid gap-3"><h2 className="h-display text-xl">🧪 Quick quiz</h2><Quiz slug={slug} questions={t.quiz} /></section>
          <nav className="grid sm:grid-cols-2 gap-3">
            {prev ? <Link to={`/${prev.slug}`} className="glass p-4 hover:glow-u" style={{ ['--u' as string]: unitVar(prev.unit) }}><span className="muted text-xs">← Previous</span><div className="font-semibold text-u">{prev.title}</div></Link> : <span />}
            {next && <Link to={`/${next.slug}`} className="glass p-4 text-right" style={{ ['--u' as string]: unitVar(next.unit) }}><span className="muted text-xs">Next →</span><div className="font-semibold text-u">{next.title}</div></Link>}
          </nav>
        </div>
        <aside className="grid gap-4 lg:sticky lg:top-20">
          <div className="glass p-4"><div className="text-xs uppercase tracking-widest font-bold muted mb-2">📍 Where am I?</div><MiniMap loc={t.loc} color={unitVar(t.unit)} /></div>
          <div className="glass p-4">
            <div className="text-xs uppercase tracking-widest font-bold muted mb-2">🔑 Key points</div>
            <ul className="grid gap-2 text-sm">{t.keyPoints.map((k, i) => <li key={i} className="flex gap-2"><span className="text-u">◆</span><span><Rich text={k} /></span></li>)}</ul>
          </div>
          {t.formula && <div className="formula text-sm grid gap-1">{t.formula.map((f, i) => <div key={i}>{f}</div>)}</div>}
        </aside>
      </div>
    </article>
  )
}
