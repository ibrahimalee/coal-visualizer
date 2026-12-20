import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useStepper } from '../lib/hooks'
import { StepControls } from '../components/StepControls'
import { CycleScene } from './scenes'

const Panel = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => <div className={`glass p-4 ${className}`}>{children}</div>
const h = (v: number, d = 4) => (v & 0xffff).toString(16).toUpperCase().padStart(d, '0')

/* ================= MARS ================= */
export const MARS_OPS: Record<number, string> = { 1: 'Load', 2: 'Store', 3: 'Add', 4: 'Subt', 5: 'Input', 6: 'Output', 7: 'Halt', 8: 'Skipcond', 9: 'Jump' }
interface MState { PC: number; MAR: number; MBR: number; IR: number; AC: number; mem: Record<number, number>; rtl: string; phase: string; bus?: 'addr' | 'data' | 'alu' | null; hl: string[] }
const PROGRAM: Record<number, number> = { 0x100: 0x1104, 0x101: 0x3105, 0x102: 0x2106, 0x103: 0x7000, 0x104: 0x0023, 0x105: 0xffe9, 0x106: 0x0000 }

export function marsTrace(prog: Record<number, number> = PROGRAM, start = 0x100) {
  const frames: MState[] = []
  const s: MState = { PC: start, MAR: 0, MBR: 0, IR: 0, AC: 0, mem: { ...prog }, rtl: 'Ready: PC = ' + h(start, 3), phase: 'start', hl: [] }
  const push = (rtl: string, phase: string, hl: string[], bus: MState['bus'] = null) => frames.push({ ...s, mem: { ...s.mem }, rtl, phase, hl, bus })
  push(s.rtl, 'start', ['PC'])
  for (let guard = 0; guard < 40; guard++) {
    s.MAR = s.PC; push('MAR ← PC', 'fetch', ['MAR', 'PC'], 'addr')
    s.IR = s.mem[s.MAR] ?? 0; s.MBR = s.IR; push('IR ← M[MAR]', 'fetch', ['IR'], 'data')
    s.PC = (s.PC + 1) & 0xfff; push('PC ← PC + 1', 'fetch', ['PC'])
    const op = s.IR >> 12, X = s.IR & 0xfff
    s.MAR = X; push(`Decode: opcode ${op} = ${MARS_OPS[op] ?? '?'}, MAR ← IR[11-0] = ${h(X, 3)}`, 'decode', ['IR', 'MAR'])
    if (op === 1) { s.MBR = s.mem[s.MAR] ?? 0; push('MBR ← M[MAR]', 'execute', ['MBR'], 'data'); s.AC = s.MBR; push('AC ← MBR', 'execute', ['AC']) }
    else if (op === 3 || op === 4) { s.MBR = s.mem[s.MAR] ?? 0; push('MBR ← M[MAR]', 'execute', ['MBR'], 'data'); s.AC = (op === 3 ? s.AC + s.MBR : s.AC - s.MBR) & 0xffff; push(`AC ← AC ${op === 3 ? '+' : '−'} MBR`, 'execute', ['AC'], 'alu') }
    else if (op === 2) { s.MBR = s.AC; push('MBR ← AC', 'execute', ['MBR']); s.mem[s.MAR] = s.MBR; push('M[MAR] ← MBR', 'execute', ['mem'], 'data') }
    else if (op === 9) { s.PC = X; push('PC ← IR[11-0]', 'execute', ['PC']) }
    else if (op === 8) {
      const c = (s.IR >> 10) & 3, ac = s.AC & 0x8000 ? s.AC - 0x10000 : s.AC
      const skip = (c === 0 && ac < 0) || (c === 1 && ac === 0) || (c === 2 && ac > 0)
      if (skip) s.PC = (s.PC + 1) & 0xfff
      push(`IR[11-10] = ${c.toString(2).padStart(2, '0')}: ${skip ? 'condition true → PC ← PC + 1 (skip)' : 'condition false, no skip'}`, 'execute', ['PC'])
    }
    else if (op === 7) { push('Halt: the program terminates', 'halt', []); break }
    else { push('(Input/Output not used in this program)', 'execute', []) }
  }
  return frames
}

export function MarsSim() {
  const frames = useMemo(() => marsTrace(), [])
  const s = useStepper(frames.length, { baseMs: 1100 })
  const f = frames[s.step]
  const Reg = ({ n, v, bits, d = 4 }: { n: string; v: number; bits: number; d?: number }) => (
    <motion.div key={n + (f.hl.includes(n) ? s.step : '')} initial={f.hl.includes(n) ? { scale: 1.12 } : false} animate={{ scale: 1 }}
      className={`rounded-xl p-2 border text-center ${f.hl.includes(n) ? 'border-u glow-u' : 'line'}`} style={{ background: 'var(--panel-solid)' }}>
      <div className="text-xs muted">{n} <span className="opacity-60">({bits}-bit)</span></div><div className="mono font-bold text-lg">{h(v, d)}</div>
    </motion.div>
  )
  const signed = (v: number) => (v & 0x8000 ? v - 0x10000 : v)
  return (
    <Panel>
      <div className="grid md:grid-cols-[1fr_auto_1fr] gap-4 items-start">
        <div className="grid gap-2">
          <div className="text-xs uppercase tracking-widest muted font-bold">CPU</div>
          <div className="grid grid-cols-2 gap-2"><Reg n="PC" v={f.PC} bits={12} d={3} /><Reg n="IR" v={f.IR} bits={16} /><Reg n="MAR" v={f.MAR} bits={12} d={3} /><Reg n="MBR" v={f.MBR} bits={16} /></div>
          <Reg n="AC" v={f.AC} bits={16} />
          <div className="text-xs muted">AC as signed decimal: {signed(f.AC)}</div>
        </div>
        <svg viewBox="0 0 80 200" className="w-20 hidden md:block" aria-hidden>
          <path d="M0 60 H80" stroke={f.bus === 'addr' ? 'var(--u-T6)' : 'var(--line)'} strokeWidth="6" className={f.bus === 'addr' ? 'dash-flow' : ''} />
          <path d="M0 120 H80" stroke={f.bus === 'data' ? 'var(--u-T1)' : 'var(--line)'} strokeWidth="6" className={f.bus === 'data' ? 'dash-flow' : ''} />
          <text x="40" y="50" textAnchor="middle" fontSize="9" fill="var(--muted)">address</text><text x="40" y="140" textAnchor="middle" fontSize="9" fill="var(--muted)">data</text>
          {f.bus && <circle r="6" cy={f.bus === 'addr' ? 60 : 120} fill={f.bus === 'addr' ? 'var(--u-T6)' : 'var(--u-T1)'} className="packet"><animate attributeName="cx" from={f.bus === 'addr' ? 0 : 80} to={f.bus === 'addr' ? 80 : 0} dur="0.8s" repeatCount="indefinite" /></circle>}
        </svg>
        <div>
          <div className="text-xs uppercase tracking-widest muted font-bold mb-2">Memory (4096 × 16-bit words)</div>
          <table className="t mono"><thead><tr><th>addr</th><th>hex</th><th>meaning</th></tr></thead><tbody>
            {Object.keys(f.mem).map(Number).sort((a, b) => a - b).map((a) => {
              const v = f.mem[a]
              const isCode = a <= 0x103
              return <tr key={a} style={{ background: a === f.MAR ? 'color-mix(in oklab, var(--u) 18%, transparent)' : undefined }} className={f.hl.includes('mem') && a === f.MAR ? 'flash' : ''}>
                <td>{h(a, 3)}</td><td>{h(v)}</td><td className="font-sans text-xs">{isCode ? `${MARS_OPS[v >> 12]} ${v >> 12 === 7 ? '' : h(v & 0xfff, 3)}` : `data ${signed(v)}`}{a === f.PC && <span className="chip bg-u text-black ml-1">PC</span>}</td></tr>
            })}</tbody></table>
        </div>
      </div>
      <div className="mt-4 rounded-xl p-3 bg-u-soft">
        <span className="chip mono" style={{ background: { fetch: 'var(--u-T6)', decode: 'var(--u-T1)', execute: 'var(--u-T4)', halt: 'var(--u-A5)', start: 'var(--muted)' }[f.phase], color: '#05070d' }}>{f.phase.toUpperCase()}</span>
        <span className="mono ml-3 font-bold">{f.rtl}</span>
      </div>
      <div className="mt-3"><StepControls s={s} label="micro-op" /></div>
      <p className="text-xs muted mt-2">Result: 0023h + FFE9h = 000Ch (35 + (−23) = 12) stored at 106. Note: the slide's table prints Store 106 as 4106, but its opcode table says Store = 2, so the correct word is 2106.</p>
    </Panel>
  )
}

export function MarsDecoder() {
  const [w, setW] = useState('8800')
  const v = parseInt(w, 16) & 0xffff
  const bits = v.toString(2).padStart(16, '0')
  const op = v >> 12
  const rtl: Record<number, string[]> = {
    1: ['MAR ← X', 'MBR ← M[MAR]', 'AC ← MBR'], 2: ['MAR ← X', 'MBR ← AC', 'M[MAR] ← MBR'], 3: ['MAR ← X', 'MBR ← M[MAR]', 'AC ← AC + MBR'],
    4: ['MAR ← X', 'MBR ← M[MAR]', 'AC ← AC − MBR'], 5: ['AC ← InREG'], 6: ['OutREG ← AC'], 7: ['(stop)'],
    8: ['If IR[11-10] = 00 then if AC < 0 then PC ← PC + 1', 'else if IR[11-10] = 01 then if AC = 0 then PC ← PC + 1', 'else if IR[11-10] = 10 then if AC > 0 then PC ← PC + 1'], 9: ['PC ← X'],
  }
  return (
    <Panel>
      <div className="flex gap-2 items-end flex-wrap">
        <label className="text-sm grid gap-1">16-bit instruction (hex)<input className="input w-28" value={w} onChange={(e) => setW(e.target.value.replace(/[^0-9a-f]/gi, '').slice(0, 4))} /></label>
        {['1003', '8800', '8000', '8400', '3105', '2106', '9100'].map((x) => <button key={x} className="btn text-xs" onClick={() => setW(x)}>{x}</button>)}
      </div>
      <div className="flex gap-[3px] mt-4 flex-wrap">{[...bits].map((b, i) => <span key={i} className="mono w-7 h-9 grid place-items-center rounded font-bold" style={{ background: i < 4 ? 'color-mix(in oklab,var(--u-T2) 35%,transparent)' : op === 8 && i < 6 ? 'color-mix(in oklab,var(--u-A4) 35%,transparent)' : 'color-mix(in oklab,var(--u-T6) 18%,transparent)' }}>{b}</span>)}</div>
      <div className="flex text-xs mt-1 mono"><span className="w-[7.5rem] text-u">opcode (bits 15–12)</span><span>address X (bits 11–0)</span></div>
      <p className="mt-3"><b>{MARS_OPS[op] ?? 'undefined opcode'}</b> {op !== 7 && op !== 8 && op !== 5 && op !== 6 ? `X = ${h(v & 0xfff, 3)}h` : ''} {op === 8 && <>condition bits 11–10 = <b className="mono">{bits.slice(4, 6)}</b> → skip if AC {['< 0', '= 0', '> 0', '(unused)'][(v >> 10) & 3]}</>}</p>
      <div className="formula mt-2 text-sm grid gap-1">{(rtl[op] ?? ['—']).map((r, i) => <div key={i}>{r}</div>)}</div>
      <table className="t mono mt-4 text-xs"><thead><tr><th>bin</th><th>hex</th><th>instruction</th><th>meaning</th></tr></thead><tbody>
        {[['Load X', 'Load contents of address X into AC'], ['Store X', 'Store the contents of AC at address X'], ['Add X', 'Add the contents of address X to AC'], ['Subt X', 'Subtract the contents of address X from AC'], ['Input', 'Input a value from the keyboard into AC'], ['Output', 'Output the value in AC to the display'], ['Halt', 'Terminate program'], ['Skipcond', 'Skip next instruction on condition'], ['Jump X', 'Load the value of X into PC']].map(([i, m], k) =>
          <tr key={i} style={{ background: k + 1 === op ? 'color-mix(in oklab,var(--u) 15%,transparent)' : undefined }}><td>{(k + 1).toString(2).padStart(4, '0')}</td><td>{k + 1}</td><td>{i}</td><td className="font-sans">{m}</td></tr>)}
      </tbody></table>
    </Panel>
  )
}

export function TwoPass() {
  const src = [['', 'ORG 100', ''], ['', 'Load', 'X'], ['', 'Add', 'Y'], ['', 'Store', 'Z'], ['', 'Halt', ''], ['X,', 'DEC', '35'], ['Y,', 'DEC', '-23'], ['Z,', 'HEX', '0000']]
  const s = useStepper(src.length * 2 - 1, { baseMs: 700 })
  const pass = s.step < src.length ? 1 : 2
  const lc = (i: number) => 0x100 + i - 1
  const opc: Record<string, number> = { Load: 1, Add: 3, Store: 2, Halt: 7 }
  const sym = src.map((r, i) => ({ r, i })).filter((x) => x.r[0])
  const visibleSym = sym.filter((x) => pass === 2 || x.i <= s.step)
  const symVal = (n: string) => lc(sym.find((x) => x.r[0] === n + ',')!.i)
  const code = (r: string[], i: number) => {
    if (i === 0) return ''
    if (r[1] === 'DEC') return h(parseInt(r[2]) & 0xffff)
    if (r[1] === 'HEX') return h(parseInt(r[2], 16))
    const o = opc[r[1]].toString(16)
    if (!r[2]) return o + '000'
    const done = pass === 2 && i <= s.step - src.length + 1
    return o + (done ? h(symVal(r[2]), 3) : '???')
  }
  return (
    <Panel>
      <div className="flex gap-2 mb-3"><span className={`chip ${pass === 1 ? 'bg-u text-black' : 'bg-u-soft'}`}>PASS 1 · build the symbol table</span><span className={`chip ${pass === 2 ? 'bg-u text-black' : 'bg-u-soft'}`}>PASS 2 · fill in addresses</span></div>
      <div className="grid md:grid-cols-[1.4fr_1fr] gap-4">
        <table className="t mono"><thead><tr><th>LC</th><th>label</th><th>op</th><th>operand</th><th>machine code</th></tr></thead><tbody>
          {src.map((r, i) => <tr key={i} style={{ background: (pass === 1 ? i === s.step : i === s.step - src.length + 1) ? 'color-mix(in oklab,var(--u) 18%,transparent)' : undefined }}>
            <td>{i ? h(lc(i), 3) : ''}</td><td className="text-u">{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td><td>{(pass === 2 || i <= s.step) ? code(r, i) : ''}</td></tr>)}</tbody></table>
        <div><div className="text-xs uppercase tracking-widest muted font-bold mb-1">Symbol table</div>
          <table className="t mono"><thead><tr><th>symbol</th><th>address</th></tr></thead><tbody>{visibleSym.map((x) => <tr key={x.i}><td>{x.r[0].slice(0, -1)}</td><td>{h(lc(x.i), 3)}</td></tr>)}</tbody></table>
          <p className="text-xs muted mt-2">Pass 1 cannot finish <b>Load X</b> because X is defined later (a forward reference). That is why two passes are needed.</p></div>
      </div>
      <div className="mt-3"><StepControls s={s} label="line" /></div>
    </Panel>
  )
}

/* ================= Addressing modes ================= */
export function AddrModes() {
  const modes = [
    { k: 'Immediate', ex: 'ADD 5   (MOV CL,12H)', ea: 'Operand = A', refs: 0, pro: 'No memory reference, fast', con: 'Operand size limited to the address field' },
    { k: 'Direct', ex: 'ADD X   (MOV CL,[4321H])', ea: 'EA = A', refs: 1, pro: 'Simple, single memory reference', con: 'Limited address space' },
    { k: 'Memory indirect', ex: 'ADD [X]', ea: 'EA = (A)', refs: 2, pro: 'Large address space (2ᴺ)', con: 'Two memory references' },
    { k: 'Register', ex: 'MOV CL, DL', ea: 'EA = R', refs: 0, pro: 'No memory access, very fast, short instruction', con: 'Limited number of registers' },
    { k: 'Register indirect', ex: 'MOV CL, [BX]', ea: 'EA = (R)', refs: 1, pro: 'Large address space, one fewer reference than indirect', con: 'Extra memory reference vs register' },
    { k: 'Displacement', ex: 'MOV AL, [BX+4]', ea: 'EA = A + (R)', refs: 1, pro: 'Flexible (arrays, structures, PC-relative)', con: 'Complexity (an addition)' },
    { k: 'Stack', ex: 'PUSH X', ea: 'EA = top of stack', refs: 1, pro: 'No memory reference in the instruction', con: 'Limited applicability' },
  ]
  const [m, setM] = useState(1)
  const mem: Record<number, number> = { 0x20: 0x40, 0x40: 7, 0x24: 9, 0x30: 0x99 }
  const REG = 0x20
  const A = 0x20
  const mode = modes[m]
  let ea: number | null = null, operand = 0
  const trail: string[] = []
  if (m === 0) { operand = 5; trail.push('operand 5 is inside the instruction') }
  if (m === 1) { ea = A; operand = mem[ea]; trail.push(`EA = A = ${h(A, 2)}h`, `read M[${h(ea, 2)}h] = ${operand}`) }
  if (m === 2) { const p = mem[A]; ea = p; operand = mem[p]; trail.push(`read pointer M[${h(A, 2)}h] = ${h(p, 2)}h`, `read operand M[${h(p, 2)}h] = ${operand}`) }
  if (m === 3) { operand = 0x33; trail.push('operand is in register R (no memory)') }
  if (m === 4) { ea = REG; operand = mem[ea]; trail.push(`R holds ${h(REG, 2)}h → EA`, `read M[${h(ea, 2)}h] = ${operand}`) }
  if (m === 5) { ea = REG + 4; operand = mem[ea]; trail.push(`EA = A + (R) = 4 + ${h(REG, 2)}h = ${h(ea, 2)}h`, `read M[${h(ea, 2)}h] = ${operand}`) }
  if (m === 6) { ea = 0x30; operand = mem[0x30]; trail.push('SP points at the top of stack', `operand at top of stack M[${h(ea, 2)}h]`) }
  return (
    <Panel>
      <div className="flex flex-wrap gap-1">{modes.map((x, i) => <button key={x.k} className={`btn text-xs ${i === m ? 'btn-u' : ''}`} onClick={() => setM(i)}>{x.k}</button>)}</div>
      <div className="grid md:grid-cols-2 gap-4 mt-4">
        <div>
          <div className="mono text-lg font-bold">{mode.ex}</div>
          <div className="formula mt-2">{mode.ea}</div>
          <ol className="mt-3 grid gap-1 text-sm">{trail.map((t, i) => <motion.li key={m + '-' + i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.4 }}>➜ {t}</motion.li>)}</ol>
          <p className="mt-3 text-sm">Operand fetched: <b className="mono text-u">{operand}</b> · memory references for the operand: <b className="text-u">{mode.refs}</b></p>
          <p className="text-sm mt-2">✅ {mode.pro}<br />❌ {mode.con}</p>
        </div>
        <svg viewBox="0 0 300 220" className="w-full">
          <rect x="10" y="10" width="120" height="40" rx="8" fill="var(--panel-solid)" stroke="var(--u)" /><text x="70" y="35" textAnchor="middle" className="mono" fontSize="12" fill="var(--text)">ADD | {m === 0 ? '5' : m === 3 || m === 4 ? 'R' : m === 5 ? 'R,4' : m === 6 ? '—' : 'A=20h'}</text>
          <rect x="10" y="80" width="120" height="40" rx="8" fill="var(--panel-solid)" stroke={m >= 3 && m <= 5 ? 'var(--u)' : 'var(--line)'} /><text x="70" y="105" textAnchor="middle" className="mono" fontSize="12" fill="var(--text)">R = {m === 3 ? '33h' : '20h'}</text>
          {[0x20, 0x24, 0x30, 0x40].map((a, i) => <g key={a}><rect x="190" y={20 + i * 48} width="100" height="36" rx="6" fill={a === ea ? 'color-mix(in oklab,var(--u) 30%,var(--panel-solid))' : (m === 2 && a === A) ? 'color-mix(in oklab,var(--u-T1) 25%,var(--panel-solid))' : 'var(--panel-solid)'} stroke="var(--line)" /><text x="200" y={42 + i * 48} className="mono" fontSize="11" fill="var(--muted)">{h(a, 2)}h</text><text x="275" y={42 + i * 48} textAnchor="end" className="mono" fontSize="12" fill="var(--text)">{h(mem[a], 2)}h</text></g>)}
          {ea !== null && <motion.path key={m} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8 }} d={`M130 ${m >= 4 && m <= 5 ? 100 : 30} C 160 ${m >= 4 && m <= 5 ? 100 : 30}, 160 ${38 + [0x20, 0x24, 0x30, 0x40].indexOf(ea) * 48}, 190 ${38 + [0x20, 0x24, 0x30, 0x40].indexOf(ea) * 48}`} stroke="var(--u)" strokeWidth="3" fill="none" />}
          {m === 2 && <motion.path initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, delay: 0.4 }} d="M290 38 C 310 80, 310 150, 290 182" stroke="var(--u-T1)" strokeWidth="3" fill="none" />}
          <text x="10" y="160" fontSize="11" fill="var(--muted)">registers</text><text x="190" y="215" fontSize="11" fill="var(--muted)">memory</text>
        </svg>
      </div>
      <div className="overflow-x-auto scrollbar-thin mt-4"><table className="t text-xs"><thead><tr><th>Mode</th><th>Algorithm</th><th>refs</th><th>Advantage</th><th>Disadvantage</th></tr></thead><tbody>{modes.map((x, i) => <tr key={x.k} style={{ background: i === m ? 'color-mix(in oklab,var(--u) 12%,transparent)' : undefined }}><td>{x.k}</td><td className="mono">{x.ea}</td><td>{x.refs}</td><td>{x.pro}</td><td>{x.con}</td></tr>)}</tbody></table></div>
    </Panel>
  )
}

/* ================= Performance ================= */
export function PerfCalc() {
  const [ic, setIc] = useState(100)
  const [cpi, setCpi] = useState(3)
  const [mhz, setMhz] = useState(500)
  const time = (ic * 1e6 * cpi) / (mhz * 1e6)
  const mips = mhz / cpi
  const [mix, setMix] = useState([[5, 1], [3, 2], [2, 3]])
  const cycles = mix.reduce((a, [n, c]) => a + n * c, 0), count = mix.reduce((a, [n]) => a + n, 0)
  const [m2, setM2] = useState({ ic1: 100, cpi1: 2.5, ic2: 90, cpi2: 3, f: 500 })
  const t1 = (m2.ic1 * m2.cpi1) / m2.f, t2 = (m2.ic2 * m2.cpi2) / m2.f
  const Slider = ({ label, v, set, min, max, step = 1, unit = '' }: { label: string; v: number; set: (n: number) => void; min: number; max: number; step?: number; unit?: string }) => (
    <label className="grid gap-1 text-sm"><span>{label}: <b className="mono text-u">{v}{unit}</b></span><input type="range" min={min} max={max} step={step} value={v} onChange={(e) => set(Number(e.target.value))} /></label>
  )
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Panel>
        <h4 className="font-bold mb-3">CPU time = IC × CPI × T = IC × CPI / clock rate</h4>
        <div className="grid gap-3">
          <Slider label="Instruction count (×10⁶)" v={ic} set={setIc} min={1} max={500} />
          <Slider label="CPI" v={cpi} set={setCpi} min={0.5} max={6} step={0.1} />
          <Slider label="Clock rate (MHz)" v={mhz} set={setMhz} min={50} max={3000} step={50} />
        </div>
        <div className="formula mt-3 text-sm">T = 1 / {mhz} MHz = {(1000 / mhz).toFixed(3)} ns<br />CPU time = {ic}×10⁶ × {cpi} / {mhz}×10⁶ = <b>{time.toFixed(3)} s</b><br />MIPS = clock rate / (CPI × 10⁶) = <b>{mips.toFixed(1)}</b></div>
        <p className="text-xs muted mt-2">Example 6: 100×10⁶ instructions, CPI 3, 500 MHz → 0.6 s.</p>
      </Panel>
      <Panel>
        <h4 className="font-bold mb-3">Average CPI from an instruction mix</h4>
        <table className="t mono"><thead><tr><th>class</th><th>count</th><th>CPI</th><th>cycles</th></tr></thead><tbody>
          {mix.map(([n, c], i) => <tr key={i}><td>{'ABC'[i]}</td><td><input type="number" className="input w-16 !min-h-0 !py-0.5" value={n} onChange={(e) => setMix((m) => m.map((r, k) => (k === i ? [Number(e.target.value), r[1]] : r)))} /></td><td>{c}</td><td>{n * c}</td></tr>)}
        </tbody></table>
        <div className="formula mt-3 text-sm">CPI = Σ(CPIᵢ × countᵢ) / Σ countᵢ = {cycles} / {count} = <b>{(cycles / count).toFixed(2)}</b></div>
        <p className="text-xs muted mt-2">Example 5: 5 A, 3 B, 2 C → 17 cycles / 10 instructions = 1.7.</p>
      </Panel>
      <Panel className="md:col-span-2">
        <h4 className="font-bold mb-3">Which machine is faster? (Example 7)</h4>
        <div className="grid sm:grid-cols-5 gap-2 text-sm">
          {(['ic1', 'cpi1', 'ic2', 'cpi2', 'f'] as const).map((k) => <label key={k} className="grid gap-1">{{ ic1: 'M1 IC (×10⁶)', cpi1: 'M1 CPI', ic2: 'M2 IC (×10⁶)', cpi2: 'M2 CPI', f: 'clock (MHz)' }[k]}<input type="number" step="0.1" className="input" value={m2[k]} onChange={(e) => setM2({ ...m2, [k]: Number(e.target.value) })} /></label>)}
        </div>
        <div className="grid gap-2 mt-4">
          {[['Machine 1', t1], ['Machine 2', t2]].map(([n, t]) => <div key={n as string} className="flex items-center gap-3"><span className="w-24 text-sm">{n}</span><motion.div className="h-6 rounded bg-u" animate={{ width: `${((t as number) / Math.max(t1, t2)) * 70}%` }} /><span className="mono text-sm">{(t as number).toFixed(3)} s</span></div>)}
        </div>
        <p className="mt-3 text-sm">{t1 < t2 ? 'Machine 1' : 'Machine 2'} is <b className="text-u">{(Math.max(t1, t2) / Math.min(t1, t2)).toFixed(2)}×</b> faster (performance = 1 / time).</p>
      </Panel>
    </div>
  )
}

export function Amdahl() {
  const [f, setF] = useState(0.8)
  const [k, setK] = useState(4)
  const S = 1 / ((1 - f) + f / k)
  return (
    <Panel>
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="text-sm grid gap-1">Fraction of time that is improved f = <b className="mono text-u">{f.toFixed(2)}</b><input type="range" min={0} max={1} step={0.01} value={f} onChange={(e) => setF(Number(e.target.value))} /></label>
        <label className="text-sm grid gap-1">Speedup of that part k = <b className="mono text-u">{k}</b><input type="range" min={1} max={50} value={k} onChange={(e) => setK(Number(e.target.value))} /></label>
      </div>
      <div className="mt-4 grid gap-2 text-xs">
        <div>Before: <div className="flex h-7 rounded overflow-hidden mt-1"><div className="grid place-items-center" style={{ width: `${(1 - f) * 100}%`, background: 'color-mix(in oklab,#ff5470 40%,transparent)' }}>{f < 0.95 ? 'unchanged' : ''}</div><div className="grid place-items-center bg-u" style={{ width: `${f * 100}%`, color: '#05070d' }}>improved part</div></div></div>
        <div>After: <div className="flex h-7 rounded overflow-hidden mt-1" style={{ width: `${100 / S}%` }}><motion.div layout className="h-full" style={{ width: `${((1 - f) / (1 - f + f / k)) * 100}%`, background: 'color-mix(in oklab,#ff5470 40%,transparent)' }} /><motion.div layout className="h-full bg-u" style={{ width: `${((f / k) / (1 - f + f / k)) * 100}%` }} /></div></div>
      </div>
      <div className="formula mt-4">S = 1 / ((1 − f) + f / k) = 1 / ({(1 - f).toFixed(2)} + {(f / k).toFixed(3)}) = <b>{S.toFixed(2)}×</b><br />Limit as k → ∞: 1 / (1 − f) = {f < 1 ? (1 / (1 - f)).toFixed(2) : '∞'}×</div>
      <p className="text-sm mt-2">The unchanged part (red) caps the gain: make the <b>common case</b> fast.</p>
    </Panel>
  )
}

export function Pipeline() {
  const [k, setK] = useState(6)
  const [n, setN] = useState(4)
  const [stall, setStall] = useState(false)
  const stallAt = 2 // instruction index that stalls one cycle (data dependency)
  const total = k + n - 1 + (stall ? 1 : 0)
  const s = useStepper(total + 1, { baseMs: 700 })
  const names = ['FI', 'DO', 'CO', 'FO', 'EI', 'WO', 'S7', 'S8'].slice(0, k)
  const long = ['Fetch instruction', 'Decode opcode', 'Calculate EA of operands', 'Fetch operands', 'Execute instruction', 'Store result']
  const startOf = (i: number) => i + (stall && i >= stallAt ? 1 : 0)
  return (
    <Panel>
      <div className="flex flex-wrap gap-4 items-end">
        <label className="text-sm grid gap-1">stages k = <b className="mono text-u">{k}</b><input type="range" min={2} max={8} value={k} onChange={(e) => { setK(Number(e.target.value)); s.reset() }} /></label>
        <label className="text-sm grid gap-1">instructions n = <b className="mono text-u">{n}</b><input type="range" min={1} max={9} value={n} onChange={(e) => { setN(Number(e.target.value)); s.reset() }} /></label>
        <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={stall} onChange={(e) => { setStall(e.target.checked); s.reset() }} /> data hazard: I{stallAt + 1} stalls 1 cycle</label>
      </div>
      <div className="overflow-x-auto scrollbar-thin mt-4">
        <table className="mono text-xs border-collapse">
          <thead><tr><th className="p-1 text-left muted">cycle →</th>{Array.from({ length: total }, (_, c) => <th key={c} className={`p-1 w-10 ${c < s.step ? 'text-u' : 'muted'}`}>{c + 1}</th>)}</tr></thead>
          <tbody>{Array.from({ length: n }, (_, i) => (
            <tr key={i}><td className="p-1 pr-3 font-bold">I{i + 1}</td>
              {Array.from({ length: total }, (_, c) => {
                const st = c - startOf(i)
                const isStall = stall && i === stallAt && c === i
                const show = st >= 0 && st < k && c < s.step
                return <td key={c} className="p-0.5"><motion.div animate={{ opacity: show || (isStall && c < s.step) ? 1 : 0.06, scale: show ? 1 : 0.8 }} className="w-10 h-7 grid place-items-center rounded" style={{ background: isStall ? 'color-mix(in oklab,#ff5470 35%,transparent)' : `color-mix(in oklab, var(--u) ${20 + st * 10}%, transparent)` }}>{isStall ? 'stall' : st >= 0 && st < k ? names[st] : ''}</motion.div></td>
              })}</tr>))}</tbody>
        </table>
      </div>
      <div className="mt-3"><StepControls s={s} label="cycle" /></div>
      <div className="grid sm:grid-cols-2 gap-3 mt-3 text-sm">
        <div className="formula">Pipelined: (k + n − 1)·tp = ({k} + {n} − 1)·tp = <b>{k + n - 1}</b> tp{stall ? ` (+1 stall = ${total})` : ''}<br />Non-pipelined: n·k·tp = <b>{n * k}</b> tp</div>
        <div className="formula">Speedup S = n·k / (k + n − 1) = <b>{((n * k) / (k + n - 1)).toFixed(2)}</b><br />As n → ∞, S → k = {k}</div>
      </div>
      {k === 6 && <p className="text-xs muted mt-2">Six stages from L08: {long.join(' · ')}.</p>}
    </Panel>
  )
}

/* ================= Flynn ================= */
export function Flynn() {
  const kinds = [
    { k: 'SISD', i: 1, d: 1, ex: 'single-core uniprocessor', t: 'Single processor, single instruction stream, data in a single memory. Deterministic execution.' },
    { k: 'SIMD', i: 1, d: 4, ex: 'GPUs, vector units (SSE/AVX)', t: 'All processing units execute the same instruction in a clock cycle, each on a different data element.' },
    { k: 'MISD', i: 4, d: 1, ex: 'pipelined vector processors (rare)', t: 'One data stream is passed to several processors, each running a different instruction sequence.' },
    { k: 'MIMD', i: 4, d: 4, ex: 'multi-cores, SMPs, clusters, grid, cloud', t: 'Most common parallel machine: different instructions on different data at the same time.' },
  ]
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      {kinds.map((x) => (
        <Panel key={x.k}>
          <div className="flex items-baseline gap-2"><span className="h-display text-2xl text-u">{x.k}</span><span className="text-xs muted">{x.i === 1 ? 'Single' : 'Multiple'} Instruction, {x.d === 1 ? 'Single' : 'Multiple'} Data</span></div>
          <svg viewBox="0 0 260 150" className="w-full mt-2">
            {Array.from({ length: Math.max(x.i, x.d) }, (_, p) => {
              const y = 20 + p * (110 / Math.max(1, Math.max(x.i, x.d) - 1 || 1)) * (Math.max(x.i, x.d) > 1 ? 1 : 0) + (Math.max(x.i, x.d) === 1 ? 55 : 0)
              const yy = Math.max(x.i, x.d) === 1 ? 75 : 20 + p * 36
              void y
              return (
                <g key={p}>
                  <rect x="105" y={yy - 13} width="50" height="26" rx="6" fill="var(--panel-solid)" stroke="var(--u)" />
                  <text x="130" y={yy + 4} textAnchor="middle" fontSize="10" fill="var(--text)">PU{p + 1}</text>
                  <path d={`M30 ${x.i === 1 ? 75 : yy} L105 ${yy}`} stroke="var(--u-T2)" strokeWidth="2" />
                  <path d={`M155 ${yy} L230 ${x.d === 1 ? 75 : yy}`} stroke="var(--u-T6)" strokeWidth="2" />
                  <circle r="4" fill="var(--u-T2)" className="packet"><animateMotion dur="1.6s" repeatCount="indefinite" path={`M30 ${x.i === 1 ? 75 : yy} L105 ${yy}`} /></circle>
                  <circle r="4" fill="var(--u-T6)" className="packet"><animateMotion dur="1.6s" begin={`${p * 0.2}s`} repeatCount="indefinite" path={`M230 ${x.d === 1 ? 75 : yy} L155 ${yy}`} /></circle>
                </g>
              )
            })}
            <text x="4" y="146" fontSize="10" fill="var(--u-T2)">instruction stream{x.i > 1 ? 's' : ''}</text>
            <text x="256" y="146" textAnchor="end" fontSize="10" fill="var(--u-T6)">data stream{x.d > 1 ? 's' : ''}</text>
          </svg>
          <p className="text-sm">{x.t}</p>
          <p className="text-xs mt-1"><b>Examples:</b> {x.ex}</p>
        </Panel>
      ))}
    </div>
  )
}

export function CycleWidget() {
  const s = useStepper(10, { baseMs: 1000 })
  const names = ['Fetch: MAR ← PC, IR ← M[MAR], PC ← PC + 1', 'Decode: the control unit reads the opcode', 'Operand fetch: read the operand from memory or a register', 'Execute: the ALU performs the operation', 'Write back: store the result, then start again']
  return <Panel><div className="grid md:grid-cols-[1fr_1fr] gap-4 items-center"><CycleScene step={s.step} /><p className="text-sm"><b className="text-u">{names[s.step % 5]}</b></p></div><div className="mt-3"><StepControls s={s} label="stage" /></div></Panel>
}

/** ISA design trade-offs: instruction length vs fields. */
export function ISATradeoff() {
  const [len, setLen] = useState(16)
  const [op, setOp] = useState(4)
  const [regs, setRegs] = useState(0)
  const [nOps, setNOps] = useState(1)
  const regBits = regs ? Math.ceil(Math.log2(regs)) : 0
  const addr = len - op - regBits * nOps
  return (
    <Panel>
      <div className="grid sm:grid-cols-4 gap-3">
        <label className="text-sm grid gap-1">instruction length: <b className="mono text-u">{len} bits</b><input type="range" min={8} max={32} step={8} value={len} onChange={(e) => setLen(Number(e.target.value))} /></label>
        <label className="text-sm grid gap-1">opcode bits: <b className="mono text-u">{op}</b><input type="range" min={2} max={8} value={op} onChange={(e) => setOp(Number(e.target.value))} /></label>
        <label className="text-sm grid gap-1">registers: <b className="mono text-u">{regs || 'none (accumulator)'}</b><select className="input" value={regs} onChange={(e) => setRegs(Number(e.target.value))}>{[0, 4, 8, 16, 32].map((r) => <option key={r} value={r}>{r || 'accumulator only'}</option>)}</select></label>
        <label className="text-sm grid gap-1">register operands<select className="input" value={nOps} onChange={(e) => setNOps(Number(e.target.value))}>{[1, 2, 3].map((r) => <option key={r}>{r}</option>)}</select></label>
      </div>
      <div className="flex mt-4 rounded-lg overflow-hidden mono text-xs h-12">
        <div className="grid place-items-center" style={{ width: `${(op / len) * 100}%`, background: 'var(--u-T2)', color: '#05070d' }}>opcode {op}</div>
        {regBits > 0 && Array.from({ length: nOps }, (_, i) => <div key={i} className="grid place-items-center border-l border-black/30" style={{ width: `${(regBits / len) * 100}%`, background: 'var(--u-T1)', color: '#05070d' }}>R{i + 1}:{regBits}</div>)}
        {addr > 0 && <div className="grid place-items-center flex-1" style={{ background: 'var(--u-T6)', color: '#05070d' }}>address {addr}</div>}
      </div>
      {addr < 0 ? <p className="mt-3 text-sm" style={{ color: '#ff5470' }}>Does not fit: the fields need {op + regBits * nOps} bits.</p> : (
        <ul className="mt-3 text-sm grid gap-1">
          <li>Up to <b>{2 ** op}</b> different instructions (2^opcode bits).</li>
          <li>Directly addressable memory: <b>{addr > 0 ? (2 ** addr).toLocaleString() : 0}</b> locations (2^address bits).</li>
          <li>{len <= 16 ? 'Short instructions: less memory and faster fetch, but fewer opcodes and a smaller address range.' : 'Long instructions: more opcodes, registers and address range, but bigger programs and more memory traffic.'}</li>
        </ul>
      )}
    </Panel>
  )
}
