import { useState } from 'react'
import type { QuizQ } from '../content/types'
import { recordQuiz } from '../lib/progress'

export function normalize(s: string) {
  return s.trim().toLowerCase().replace(/[\s,_]/g, '').replace(/^0x/, '').replace(/^\+/, '')
}
export function checkAnswer(q: QuizQ, given: number | string): boolean {
  if (q.options) return given === q.answer
  const accepted = Array.isArray(q.answer) ? q.answer : [String(q.answer)]
  const g = normalize(String(given))
  return accepted.some((a) => {
    const n = normalize(a)
    if (n === g) return true
    const an = Number(n), gn = Number(g)
    return !isNaN(an) && !isNaN(gn) && g !== '' && Math.abs(an - gn) < 1e-6 * Math.max(1, Math.abs(an))
  })
}

export function QuizCard({ q, index, onAnswer, reveal }: { q: QuizQ; index: number; onAnswer?: (ok: boolean) => void; reveal?: boolean }) {
  const [choice, setChoice] = useState<number | null>(null)
  const [typed, setTyped] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const ok = submitted && checkAnswer(q, q.options ? (choice ?? -1) : typed)
  const submit = (v?: number) => {
    if (submitted) return
    setSubmitted(true)
    onAnswer?.(checkAnswer(q, q.options ? (v ?? choice ?? -1) : typed))
  }
  return (
    <div className="glass p-4 border-u" style={{ borderLeftWidth: 4 }}>
      <p className="font-semibold mb-3"><span className="text-u mono mr-2">Q{index + 1}</span><span className="whitespace-pre-line">{q.q}</span></p>
      {q.options ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {q.options.map((o, i) => {
            const state = submitted ? (i === q.answer ? 'right' : i === choice ? 'wrong' : '') : ''
            return (
              <button key={i} disabled={submitted}
                onClick={() => { setChoice(i); submit(i) }}
                className="btn !justify-start text-left !font-normal mono !text-[0.82rem] !h-auto !py-2"
                style={state === 'right' ? { borderColor: '#3ddc84', background: 'color-mix(in oklab,#3ddc84 18%,var(--panel-solid))' } : state === 'wrong' ? { borderColor: '#ff5470', background: 'color-mix(in oklab,#ff5470 18%,var(--panel-solid))' } : undefined}>
                <span className="muted mr-1">{String.fromCharCode(65 + i)}.</span> {o}
              </button>
            )
          })}
        </div>
      ) : (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); submit() }}>
          <input className="input flex-1" value={typed} onChange={(e) => setTyped(e.target.value)} disabled={submitted} placeholder="Type your answer" aria-label="Your answer" />
          <button className="btn btn-u" disabled={submitted || !typed.trim()}>Check</button>
        </form>
      )}
      {(submitted || reveal) && (
        <div className="mt-3 text-sm rounded-lg p-3" style={{ background: ok ? 'color-mix(in oklab,#3ddc84 12%,transparent)' : 'color-mix(in oklab,#ff5470 12%,transparent)' }}>
          <b>{ok ? '✅ Correct.' : '❌ Not quite.'}</b>{' '}
          {!q.options && <span>Answer: <span className="mono">{Array.isArray(q.answer) ? q.answer[0] : q.answer}</span>. </span>}
          {q.options && !ok && <span>Answer: <b>{String.fromCharCode(65 + (q.answer as number))}</b>. </span>}
          <span className="muted">{q.explain}</span>
        </div>
      )}
    </div>
  )
}

export function Quiz({ slug, questions }: { slug: string; questions: QuizQ[] }) {
  const [answers, setAnswers] = useState<Record<number, boolean>>({})
  const [round, setRound] = useState(0)
  const n = Object.keys(answers).length
  const score = Object.values(answers).filter(Boolean).length
  const onAnswer = (i: number, ok: boolean) => {
    setAnswers((a) => {
      const next = { ...a, [i]: ok }
      if (Object.keys(next).length === questions.length) recordQuiz(slug, Object.values(next).filter(Boolean).length, questions.length)
      return next
    })
  }
  return (
    <div className="grid gap-3" key={round}>
      {questions.map((q, i) => <QuizCard key={i} q={q} index={i} onAnswer={(ok) => onAnswer(i, ok)} />)}
      <div className="flex items-center gap-3">
        <span className="mono text-sm">Score: <b className="text-u">{score}</b> / {questions.length} {n < questions.length && <span className="muted">({questions.length - n} left)</span>}</span>
        {n === questions.length && <span className="text-sm">{score === questions.length ? '🎉 Perfect! Topic marked complete.' : 'Review the explanations and try again.'}</span>}
        <button className="btn ml-auto" onClick={() => { setAnswers({}); setRound((r) => r + 1) }}>↻ Retry</button>
      </div>
    </div>
  )
}
