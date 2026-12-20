import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { UNITS, unitVar } from '../content/units'
import { TOPICS } from '../content'
import type { QuizQ } from '../content/types'
import { QuizCard } from '../components/Quiz'

interface ExamQ { q: QuizQ; unit: string; slug: string; title: string }

function shuffle<T>(a: T[]): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

export default function ExamPage() {
  const [units, setUnits] = useState<string[]>(UNITS.map((u) => u.id))
  const [count, setCount] = useState(20)
  const [minutes, setMinutes] = useState(20)
  const [exam, setExam] = useState<ExamQ[] | null>(null)
  const [answers, setAnswers] = useState<Record<number, boolean>>({})
  const [left, setLeft] = useState(0)
  const [finished, setFinished] = useState(false)
  const pool = useMemo(() => TOPICS.filter((t) => units.includes(t.unit)).flatMap((t) => t.quiz.map((q) => ({ q, unit: t.unit, slug: t.slug, title: t.title }))), [units])

  useEffect(() => {
    if (!exam || finished) return
    if (left <= 0) { setFinished(true); return }
    const id = setTimeout(() => setLeft((l) => l - 1), 1000)
    return () => clearTimeout(id)
  }, [exam, left, finished])

  const start = () => {
    // spread questions across units: shuffle within each unit, then interleave
    const byUnit = units.map((u) => shuffle(pool.filter((p) => p.unit === u)))
    const picked: ExamQ[] = []
    for (let i = 0; picked.length < Math.min(count, pool.length); i++) for (const list of byUnit) if (list[i] && picked.length < count) picked.push(list[i])
    setExam(shuffle(picked)); setAnswers({}); setFinished(false); setLeft(minutes * 60); window.scrollTo(0, 0)
  }

  if (!exam) return (
    <div className="grid gap-5 max-w-4xl" style={{ ['--u' as string]: 'var(--u-T3)' }}>
      <h1 className="h-display text-3xl sm:text-4xl font-bold">📝 Exam <span className="text-u">mode</span></h1>
      <p className="muted">Pick units, a number of questions and a time limit. Questions are drawn at random from the topic quizzes; at the end you get a score for each unit with links back to the topics.</p>
      <div className="glass p-4">
        <div className="flex gap-2 mb-3"><button className="btn text-xs" onClick={() => setUnits(UNITS.map((u) => u.id))}>All</button><button className="btn text-xs" onClick={() => setUnits(UNITS.filter((u) => u.track === 'theory').map((u) => u.id))}>Theory only</button><button className="btn text-xs" onClick={() => setUnits(UNITS.filter((u) => u.track === 'assembly').map((u) => u.id))}>Assembly only</button><button className="btn text-xs" onClick={() => setUnits([])}>None</button></div>
        <div className="flex flex-wrap gap-2">{UNITS.map((u) => {
          const on = units.includes(u.id)
          return <button key={u.id} onClick={() => setUnits((s) => (on ? s.filter((x) => x !== u.id) : [...s, u.id]))} className="chip text-sm px-3 py-1.5" style={{ border: `1px solid ${unitVar(u.id)}`, background: on ? `color-mix(in oklab, ${unitVar(u.id)} 30%, transparent)` : 'transparent' }} aria-pressed={on}>{u.emoji} {u.id} {u.short}</button>
        })}</div>
        <div className="grid sm:grid-cols-3 gap-3 mt-4 items-end">
          <label className="text-sm grid gap-1">Questions: <b className="mono text-u">{Math.min(count, pool.length)}</b><input type="range" min={5} max={60} value={count} onChange={(e) => setCount(Number(e.target.value))} /></label>
          <label className="text-sm grid gap-1">Time: <b className="mono text-u">{minutes} min</b><input type="range" min={5} max={90} step={5} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} /></label>
          <button className="btn btn-u" disabled={!pool.length} onClick={start}>Start exam ▶</button>
        </div>
        <p className="text-xs muted mt-2">{pool.length} questions available in the selected units.</p>
      </div>
    </div>
  )

  const answered = Object.keys(answers).length
  const score = Object.values(answers).filter(Boolean).length
  const perUnit = UNITS.filter((u) => units.includes(u.id)).map((u) => {
    const idx = exam.map((e, i) => [e, i] as const).filter(([e]) => e.unit === u.id)
    return { u, total: idx.length, right: idx.filter(([, i]) => answers[i]).length, topics: [...new Set(idx.filter(([, i]) => !answers[i]).map(([e]) => e.slug))] }
  }).filter((x) => x.total)
  const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0')

  return (
    <div className="grid gap-4 max-w-4xl" style={{ ['--u' as string]: 'var(--u-T3)' }}>
      <div className="glass p-3 sticky top-16 z-10 flex items-center gap-4 flex-wrap">
        <span className="h-display text-lg">📝 Exam</span>
        <span className="mono">{answered}/{exam.length} answered</span>
        <span className="mono font-bold" style={{ color: left < 60 && !finished ? '#ff5470' : undefined }}>⏱ {finished ? 'finished' : `${mm}:${ss}`}</span>
        <div className="flex-1 h-1.5 rounded-full bg-u-soft min-w-24"><div className="h-full rounded-full bg-u" style={{ width: `${(answered / exam.length) * 100}%` }} /></div>
        {!finished ? <button className="btn btn-u" onClick={() => setFinished(true)}>Finish</button> : <button className="btn" onClick={() => setExam(null)}>New exam</button>}
      </div>

      {finished && (
        <div className="glass p-5">
          <h2 className="h-display text-2xl">Score: <span className="text-u">{score} / {exam.length}</span> ({Math.round((score / exam.length) * 100)}%)</h2>
          <div className="grid gap-2 mt-4">{perUnit.map(({ u, total, right, topics }) => (
            <div key={u.id} className="grid sm:grid-cols-[10rem_1fr_4rem] gap-2 items-center">
              <span className="text-sm" style={{ color: unitVar(u.id) }}>{u.emoji} {u.id} {u.short}</span>
              <div className="h-3 rounded-full overflow-hidden" style={{ background: 'var(--line)' }}><div className="h-full" style={{ width: `${(right / total) * 100}%`, background: unitVar(u.id) }} /></div>
              <span className="mono text-sm">{right}/{total}</span>
              {topics.length > 0 && <div className="sm:col-span-3 text-xs muted">Review: {topics.map((s) => <Link key={s} to={`/${s}`} className="underline mr-2">{TOPICS.find((t) => t.slug === s)?.title}</Link>)}</div>}
            </div>))}</div>
          <p className="text-xs muted mt-3">Unanswered questions count as wrong. Scroll down to see every explanation.</p>
        </div>
      )}

      {exam.map((e, i) => (
        <div key={i} style={{ ['--u' as string]: unitVar(e.unit) }} className={finished && !(i in answers) ? 'opacity-60' : ''}>
          <div className="text-xs muted mb-1">{e.unit} · {e.title}</div>
          <QuizCard q={e.q} index={i} reveal={finished} onAnswer={(ok) => !finished && setAnswers((a) => (i in a ? a : { ...a, [i]: ok }))} />
        </div>
      ))}
    </div>
  )
}
