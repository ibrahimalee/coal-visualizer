import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CPU, FLAG_NAMES, hex, toSigned, STACK_TOP, type FlagName } from '../engines/x86/cpu'
import { DATA_BASE } from '../engines/x86/parse'
import { CodeBlock } from '../components/CodeBlock'

const SHOW_FLAGS: FlagName[] = ['CF', 'ZF', 'SF', 'OF', 'PF', 'AF', 'IF']
const FLAG_LONG: Record<string, string> = { CF: 'Carry', ZF: 'Zero', SF: 'Sign', OF: 'Overflow', PF: 'Parity', AF: 'Aux carry (AC)', IF: 'Interrupt' }
const REGS = ['eax', 'ebx', 'ecx', 'edx', 'esi', 'edi', 'ebp', 'esp']

export interface DebuggerProps {
  code: string
  title?: string
  input?: string[]
  /** compact embedded layout */
  compact?: boolean
  /** panels to show in compact mode */
  show?: ('regs' | 'flags' | 'stack' | 'mem' | 'console')[]
  editable?: boolean
}

function make(code: string, input: string[]) {
  try { return { cpu: new CPU(code, input), error: '' } } catch (e) { return { cpu: null, error: (e as Error).message } }
}

export default function Debugger({ code: initial, title, input: initialInput = [], compact, show, editable = true }: DebuggerProps) {
  const [code, setCode] = useState(initial)
  const [editing, setEditing] = useState(false)
  const [inputText, setInputText] = useState(initialInput.join('\n'))
  const [, setTick] = useState(0)
  const [running, setRunning] = useState(false)
  const [speed, setSpeed] = useState(2)
  const ref = useRef(make(initial, initialInput))
  const rerender = () => setTick((t) => t + 1)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => { setCode(initial); ref.current = make(initial, initialInput); rerender() }, [initial]) // eslint-disable-line react-hooks/exhaustive-deps

  const reset = useCallback((src = code) => { setRunning(false); ref.current = make(src, inputText.split('\n').filter((l) => l !== '')); rerender() }, [code, inputText])
  const cpu = ref.current.cpu
  const step = useCallback(() => {
    const c = ref.current.cpu; if (!c) return
    c.input = inputText.split('\n').filter((l) => l !== '')
    c.breakHit = false
    c.step(); rerender()
  }, [inputText])
  const back = () => { cpu?.stepBack(); rerender() }

  useEffect(() => {
    if (!running) return
    const c = ref.current.cpu
    if (!c || c.done) { setRunning(false); return }
    const t = setTimeout(() => { step(); if (c.breakHit || c.done) setRunning(false) }, 1300 / speed)
    return () => clearTimeout(t)
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input,textarea,select')) return
      if (!root.current) return
      const r = root.current.getBoundingClientRect()
      if (r.bottom < 0 || r.top > window.innerHeight) return
      if (document.querySelectorAll('[data-debugger]').length > 1 && !root.current.matches(':hover') && !root.current.contains(document.activeElement)) return
      if (e.key === 'ArrowRight') { e.preventDefault(); step() }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); back() }
      else if (e.key === ' ') { e.preventDefault(); setRunning((x) => !x) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const info = cpu?.last
  const cur = cpu?.current
  const activeLine = cpu && !cpu.done ? cur?.line : info?.line
  const panels = new Set(show ?? ['regs', 'flags', 'stack', 'mem', 'console'])

  const memRows = useMemo(() => {
    if (!cpu) return []
    const end = Math.max(cpu.prog.dataEnd, DATA_BASE + 16)
    const rows: number[] = []
    for (let a = DATA_BASE; a < Math.min(end, DATA_BASE + 256); a += 16) rows.push(a)
    return rows
  }, [cpu])
  const written = new Set<number>()
  info?.mem.forEach((m) => { for (let i = 0; i < m.size; i++) written.add(m.addr + i) })
  const symAt = (a: number) => cpu ? [...cpu.prog.dataSyms.values()].find((s) => s.addr === a)?.name : undefined

  const Controls = (
    <div className="flex flex-wrap items-center gap-2">
      <button className="btn" onClick={() => reset()} title="Reset">⟲ Reset</button>
      <button className="btn" onClick={back} disabled={!cpu?.canUndo()} title="Step back (←)">◀ Back</button>
      <button className="btn btn-u" onClick={step} disabled={!cpu || cpu.done} title="Step (→)">Step ▶</button>
      <button className="btn" onClick={() => setRunning((r) => !r)} disabled={!cpu || cpu.done} title="Run / pause (space)">{running ? '❚❚ Pause' : '▶▶ Run'}</button>
      <button className="btn" onClick={() => { cpu?.run(); setRunning(false); rerender() }} disabled={!cpu || cpu.done} title="Run to end">⏭ To end</button>
      <label className="flex items-center gap-1 text-xs muted">Speed<input type="range" min={1} max={20} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="Run speed" /></label>
      {editable && <button className="btn ml-auto" onClick={() => { if (editing) reset(code); setEditing((e) => !e) }}>{editing ? '✔ Assemble' : '✎ Edit code'}</button>}
    </div>
  )

  return (
    <div ref={root} data-debugger className="grid gap-3" style={{ ['--u' as string]: 'var(--u-A2)' }} tabIndex={-1}>
      {Controls}
      {ref.current.error && <div className="glass p-3 text-sm" style={{ borderColor: '#ff5470' }}>⛔ Assembly error: {ref.current.error}</div>}
      <div className={`grid gap-3 ${compact ? 'lg:grid-cols-[1.1fr_1fr]' : 'xl:grid-cols-[1.15fr_1fr_0.85fr]'}`}>
        <div className="grid gap-3 content-start min-w-0">
          {editing ? (
            <textarea className="input w-full min-h-[24rem] text-sm leading-relaxed" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} aria-label="Assembly source" />
          ) : (
            <div className="max-h-[30rem] overflow-y-auto scrollbar-thin rounded-[18px]"><CodeBlock code={code} title={title ?? 'program.asm'} activeLine={activeLine} runnable={false} /></div>
          )}
          <div className="glass p-3 text-sm">
            <div className="text-xs muted mb-1">{cpu?.done ? 'Finished' : `Next: line ${(cur?.line ?? 0) + 1}`}{cur?.synthetic && !cpu?.done && <span className="chip bg-u-soft text-u ml-2">generated by {cur.synthetic}: {cur.text}</span>}</div>
            {info ? <p><b className="mono">{info.text}</b> — {info.note}</p> : <p className="muted">Press <b>Step ▶</b> (or →) to run the first instruction.</p>}
            {cpu?.halted && <p className="mt-1 text-u">🏁 {cpu.haltReason}</p>}
          </div>
        </div>

        <div className="grid gap-3 content-start min-w-0">
          {panels.has('regs') && cpu && (
            <div className="glass p-3">
              <div className="text-xs uppercase tracking-widest muted font-bold mb-2">Registers</div>
              <div className="grid gap-1 mono text-[0.8rem]">
                {REGS.map((r) => {
                  const v = cpu.getReg(r)
                  const ch = info?.regs.includes(r)
                  return (
                    <div key={r + (ch ? cpu.steps : '')} className={`flex items-center gap-2 rounded px-1 ${ch ? 'flash' : ''}`}>
                      <span className="w-9 text-u font-bold">{r.toUpperCase()}</span>
                      <span className="tracking-wider">{hex(v)}</span>
                      {['eax', 'ebx', 'ecx', 'edx'].includes(r) ? (
                        <span className="muted text-[0.7rem] ml-auto">{r[1].toUpperCase()}H={hex((v >> 8) & 0xff, 2)} {r[1].toUpperCase()}L={hex(v & 0xff, 2)} · {toSigned(v, 4)}</span>
                      ) : <span className="muted text-[0.7rem] ml-auto">{r === 'esp' || r === 'ebp' ? '' : toSigned(v, 4)}</span>}
                    </div>
                  )
                })}
                <div className="flex gap-2 px-1"><span className="w-9 text-u font-bold">EIP</span><span>{hex(cpu.addrOf(cpu.eip))}</span><span className="muted text-[0.7rem] ml-auto">next instruction</span></div>
              </div>
            </div>
          )}
          {panels.has('flags') && cpu && (
            <div className="glass p-3">
              <div className="text-xs uppercase tracking-widest muted font-bold mb-2">Flags</div>
              <div className="flex flex-wrap gap-1.5">
                {SHOW_FLAGS.map((f) => {
                  const on = cpu.getFlag(f) === 1
                  const ch = info?.flags[f]
                  return <span key={f} title={FLAG_LONG[f]} className={`chip mono ${ch ? 'flash' : ''}`} style={{ background: on ? 'color-mix(in oklab, var(--u-A3) 35%, transparent)' : 'var(--panel-solid)', color: on ? 'var(--text)' : 'var(--muted)', border: `1px solid ${on ? 'var(--u-A3)' : 'var(--line)'}` }}>{f === 'AF' ? 'AC' : f}={on ? 1 : 0}</span>
                })}
              </div>
              {info && Object.keys(info.flags).length > 0 && (
                <ul className="mt-2 grid gap-1 text-xs">
                  {FLAG_NAMES.filter((f) => info.flags[f]).map((f) => <li key={f}><b className="mono text-u">{f === 'AF' ? 'AC' : f}={cpu.getFlag(f)}</b> <span className="muted">because {info.flags[f]}</span></li>)}
                </ul>
              )}
            </div>
          )}
          {panels.has('console') && cpu && (
            <div className="glass p-3">
              <div className="text-xs uppercase tracking-widest muted font-bold mb-2">Console</div>
              <pre className="mono text-xs p-2 rounded-lg min-h-[3rem] max-h-48 overflow-auto whitespace-pre-wrap" style={{ background: '#000', color: ['#000', '#5b8cff', '#3ddc84', '#38d6ff', '#ff5470', '#e25cff', '#d9a066', '#d6dbe8', '#8f9bb8', '#8bb0ff', '#7dffb0', '#9af0ff', '#ff8a9b', '#f0a0ff', '#ffe66b', '#ffffff'][cpu.textColor & 15] }}>{cpu.out || ' '}</pre>
              <label className="text-xs muted mt-2 block">Keyboard input (one value per line, used by ReadInt / ReadString…)</label>
              <textarea className="input w-full text-xs mt-1" rows={2} value={inputText} onChange={(e) => setInputText(e.target.value)} aria-label="Program input" />
            </div>
          )}
        </div>

        <div className="grid gap-3 content-start min-w-0">
          {panels.has('stack') && cpu && (
            <div className="glass p-3">
              <div className="text-xs uppercase tracking-widest muted font-bold mb-1 flex">Stack <span className="ml-auto normal-case tracking-normal">grows ↓ toward lower addresses</span></div>
              <div className="grid gap-1 mono text-[0.75rem] max-h-80 overflow-y-auto scrollbar-thin">
                <div className="muted text-[0.65rem]">higher addresses ↑</div>
                {cpu.stackView(1).map((s) => {
                  const live = s.addr >= cpu.esp
                  const ch = written.has(s.addr)
                  return (
                    <div key={s.addr} className={`flex items-center gap-2 rounded-md px-2 py-1 border ${ch ? 'flash' : ''}`} style={{ borderColor: s.isEsp ? 'var(--u-A5)' : 'var(--line)', background: live ? 'color-mix(in oklab, var(--u-A5) 12%, transparent)' : 'transparent', opacity: live ? 1 : 0.4 }}>
                      <span className="muted">{hex(s.addr)}</span>
                      <span className="font-bold">{live ? hex(s.value) : '········'}</span>
                      <span className="text-[0.65rem] muted truncate">{live ? s.label : ''}</span>
                      <span className="ml-auto flex gap-1">{s.isEbp && <span className="chip" style={{ background: 'var(--u-A6)', color: '#05070d' }}>EBP</span>}{s.isEsp && <span className="chip" style={{ background: 'var(--u-A5)', color: '#05070d' }}>ESP</span>}</span>
                    </div>
                  )
                })}
                {cpu.esp === STACK_TOP && <div className="muted text-xs">(empty: ESP = {hex(STACK_TOP)})</div>}
              </div>
              {cpu.esp !== STACK_TOP && cpu.getReg('ebp') <= STACK_TOP && cpu.getReg('ebp') >= cpu.esp && (
                <p className="text-[0.7rem] muted mt-2">Offsets from EBP: {cpu.stackView().filter((s) => s.addr >= cpu.esp).map((s) => { const d = s.addr - cpu.getReg('ebp'); return d === 0 ? null : `[EBP${d > 0 ? '+' : ''}${d}]` }).filter(Boolean).slice(0, 6).join(' ')}</p>
              )}
            </div>
          )}
          {panels.has('mem') && cpu && memRows.length > 0 && (
            <div className="glass p-3">
              <div className="text-xs uppercase tracking-widest muted font-bold mb-1">Memory · .data (little endian bytes)</div>
              <div className="mono text-[0.68rem] overflow-x-auto scrollbar-thin">
                {memRows.map((a) => (
                  <div key={a} className="flex gap-1 whitespace-nowrap">
                    <span className="muted w-16">{hex(a)}</span>
                    {Array.from({ length: 16 }, (_, i) => {
                      const ad = a + i
                      const inData = ad < cpu.prog.dataEnd
                      const sym = symAt(ad)
                      return <span key={i} title={sym ? `${sym} @ ${hex(ad)}` : hex(ad)} className={`px-[1px] rounded ${written.has(ad) ? 'flash' : ''}`} style={{ color: inData ? 'var(--text)' : 'var(--muted)', opacity: inData ? 1 : 0.4, borderBottom: sym ? '2px solid var(--u-A1)' : undefined }}>{hex(cpu.readByte(ad), 2)}</span>
                    })}
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-1 mt-2">{[...cpu.prog.dataSyms.values()].slice(0, 12).map((s) => <span key={s.name} className="chip mono" style={{ background: 'color-mix(in oklab, var(--u-A1) 14%, transparent)' }}>{s.name}@{hex(s.addr).slice(4)}</span>)}</div>
            </div>
          )}
        </div>
      </div>
      <p className="text-xs muted">Keys: → step · ← back · space run/pause. Addresses of instructions are estimated (real encodings vary), everything else follows x86 rules.</p>
    </div>
  )
}
