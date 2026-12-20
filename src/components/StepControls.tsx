import type { Stepper } from '../lib/hooks'

/** Play / pause / step / replay / speed bar shared by every animation. */
export function StepControls({ s, label }: { s: Stepper; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm" onPointerDown={s.claim} onFocus={s.claim}>
      <button className="btn" onClick={s.reset} aria-label="Replay from start" title="Replay">⟲</button>
      <button className="btn" onClick={s.prev} disabled={s.step === 0} aria-label="Step back (←)" title="Back (←)">◀</button>
      <button className="btn btn-u min-w-[5.5rem] justify-center" onClick={s.toggle} aria-label="Play or pause (space)" title="Play/Pause (space)">
        {s.playing ? '❚❚ Pause' : '▶ Play'}
      </button>
      <button className="btn" onClick={s.next} disabled={s.step >= s.last} aria-label="Step forward (→)" title="Forward (→)">▶</button>
      <label className="flex items-center gap-2 muted ml-1">
        <span className="text-xs">Speed</span>
        <select className="input !py-1 !min-h-0 text-xs" value={s.speed} onChange={(e) => s.setSpeed(Number(e.target.value))} aria-label="Animation speed">
          {[0.25, 0.5, 0.75, 1, 1.5, 2].map((v) => <option key={v} value={v}>{v}×</option>)}
        </select>
      </label>
      <span className="mono text-xs muted ml-auto">{label ?? 'step'} {Math.min(s.step + 1, s.count)}/{s.count}</span>
      <div className="w-full h-1 rounded-full overflow-hidden" style={{ background: 'var(--line)' }}>
        <div className="h-full bg-u transition-all duration-500" style={{ width: `${s.count <= 1 ? 100 : (s.step / s.last) * 100}%` }} />
      </div>
    </div>
  )
}
