import { Suspense, useEffect, useRef } from 'react'
import { useStepper } from '../lib/hooks'
import { StepControls } from './StepControls'
import { SCENES } from '../widgets/scenes'

/**
 * Scroll-driven storytelling: the scene sticks while captions scroll past.
 * The caption nearest the middle of the viewport sets the step; the step bar
 * (and ← → space) drive the same step.
 */
export function ScrollStory({ scene, steps, props }: { scene: string; steps: string[]; props?: Record<string, unknown> }) {
  const s = useStepper(steps.length, { baseMs: 1800 })
  const refs = useRef<(HTMLDivElement | null)[]>([])
  const Scene = SCENES[scene]
  const fromScroll = useRef(false)
  useEffect(() => {
    const obs = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting)
      if (!vis.length) return
      const i = Number((vis[0].target as HTMLElement).dataset.i)
      fromScroll.current = true
      s.setStep(i)
    }, { rootMargin: '-45% 0px -45% 0px' })
    refs.current.forEach((r) => r && obs.observe(r))
    return () => obs.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps.length])

  return (
    <div className="grid lg:grid-cols-[1.35fr_1fr] gap-4">
      <div className="lg:sticky lg:top-20 self-start glass p-3 sm:p-4 sticky top-16 z-10" style={{ background: 'var(--panel-solid)' }}>
        <Suspense fallback={<div className="h-64 grid place-items-center muted">Loading scene…</div>}>
          {Scene ? <Scene step={s.step} {...props} /> : <div className="muted">Missing scene {scene}</div>}
        </Suspense>
        <p className="mt-3 text-sm min-h-[2.6rem]"><b className="text-u mono mr-2">{s.step + 1}.</b>{steps[s.step]}</p>
        <div className="mt-2"><StepControls s={s} /></div>
      </div>
      <div className="grid gap-3 lg:py-[30vh]">
        {steps.map((c, i) => (
          <div key={i} data-i={i} ref={(el) => { refs.current[i] = el }}
            onClick={() => s.setStep(i)}
            className={`glass p-4 cursor-pointer transition ${s.step === i ? 'glow-u' : 'opacity-60'}`}>
            <span className="mono text-u text-xs">STEP {i + 1}</span>
            <p className="mt-1">{c}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
