import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStepper } from '../lib/hooks'
import { StepControls } from '../components/StepControls'
import { CodeBlock } from '../components/CodeBlock'
import { parse, DATA_BASE } from '../engines/x86/parse'
import { CPU, hex } from '../engines/x86/cpu'
import { S } from '../content/samples'

const Panel = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => <div className={`glass p-4 ${className}`}>{children}</div>
const PALETTE = ['var(--u-T1)', 'var(--u-T6)', 'var(--u-A4)', 'var(--u-T3)', 'var(--u-A6)', 'var(--u-T2)', 'var(--u-A1)', 'var(--u-T5)']

/* ================= Data definition visualiser ================= */
const DATA_DEFAULT = `bVal   BYTE  10h
wVal   WORD  1234h
dVal   DWORD 12345678h
list   BYTE  10,20,30,40
arr    WORD  3 DUP(0FFFFh)
str1   BYTE  "Hi!",0
sArr   SDWORD -1,2`
export function DataDefViz() {
  const [src, setSrc] = useState(DATA_DEFAULT)
  const res = useMemo(() => {
    try {
      const p = parse(`.data\n${src}\n.code\nmain PROC\nmain ENDP\nEND main`)
      const mem = new CPU(p)
      return { p, mem, err: '' }
    } catch (e) { return { p: null, mem: null, err: (e as Error).message } }
  }, [src])
  const [sel, setSel] = useState<string | null>(null)
  const syms = res.p ? [...res.p.dataSyms.values()] : []
  const colorOf = (a: number) => { const i = syms.findIndex((s) => a >= s.addr && a < s.addr + s.sizeof); return i < 0 ? null : { c: PALETTE[i % PALETTE.length], s: syms[i] } }
  const end = res.p ? res.p.dataEnd : DATA_BASE
  const s = syms.find((x) => x.name === sel) ?? syms[0]
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
      <Panel>
        <div className="text-xs uppercase tracking-widest muted font-bold mb-2">.data (edit me)</div>
        <textarea className="input w-full mono text-sm" rows={9} value={src} onChange={(e) => setSrc(e.target.value)} spellCheck={false} aria-label="Data definitions" />
        {res.err && <p className="text-sm mt-2" style={{ color: '#ff5470' }}>⛔ {res.err}</p>}
        {s && (
          <table className="t mono text-xs mt-3"><tbody>
            <tr><td>OFFSET {s.name}</td><td>{hex(s.addr)}h</td><td className="font-sans muted">distance from the start of the segment</td></tr>
            <tr><td>TYPE {s.name}</td><td>{s.type}</td><td className="font-sans muted">bytes in one element</td></tr>
            <tr><td>LENGTHOF {s.name}</td><td>{s.lengthof}</td><td className="font-sans muted">elements on the declaration line(s)</td></tr>
            <tr><td>SIZEOF {s.name}</td><td>{s.sizeof}</td><td className="font-sans muted">= LENGTHOF × TYPE</td></tr>
          </tbody></table>
        )}
      </Panel>
      <Panel>
        <div className="text-xs uppercase tracking-widest muted font-bold mb-2">Memory, byte by byte (little endian)</div>
        <div className="flex flex-wrap gap-1">
          {res.mem && Array.from({ length: Math.min(96, end - DATA_BASE) }, (_, i) => {
            const a = DATA_BASE + i
            const c = colorOf(a)
            const b = res.mem!.readByte(a)
            return (
              <button key={a} onClick={() => c && setSel(c.s.name)} title={`${hex(a)}h${c ? ' · ' + c.s.name : ''}`} className="w-10 rounded-md text-center mono text-xs py-1 border" style={{ background: c ? `color-mix(in oklab, ${c.c} ${c.s.name === s?.name ? 45 : 18}%, transparent)` : 'transparent', borderColor: c ? c.c : 'var(--line)' }}>
                <div className="font-bold">{hex(b, 2)}</div><div className="text-[0.55rem] muted">+{i.toString(16).toUpperCase()}</div>
                {b >= 32 && b < 127 && <div className="text-[0.55rem]">'{String.fromCharCode(b)}'</div>}
              </button>
            )
          })}
        </div>
        <div className="flex flex-wrap gap-1 mt-3">{syms.map((x, i) => <button key={x.name} onClick={() => setSel(x.name)} className="chip mono" style={{ background: `color-mix(in oklab, ${PALETTE[i % PALETTE.length]} 30%, transparent)` }}>{x.name}</button>)}</div>
        <p className="text-xs muted mt-3">Look at <span className="mono">dVal</span>: 12345678h is stored as 78 56 34 12, the lowest byte at the lowest address. Strings are stored in order, one byte per character.</p>
      </Panel>
    </div>
  )
}

/* ================= Bitwise playground ================= */
export function BitwisePlayground() {
  const [a, setA] = useState(0b00111011)
  const [b, setB] = useState(0b00001111)
  const [op, setOp] = useState<'AND' | 'OR' | 'XOR' | 'NOT' | 'TEST'>('AND')
  const r = op === 'AND' || op === 'TEST' ? a & b : op === 'OR' ? a | b : op === 'XOR' ? a ^ b : ~a & 0xff
  const bitRow = (v: number, set?: (n: number) => void) => (
    <div className="flex gap-1">{Array.from({ length: 8 }, (_, i) => { const bit = 7 - i; const on = (v >> bit) & 1; return <button key={i} disabled={!set} onClick={() => set?.(v ^ (1 << bit))} className={`bit ${on ? 'on' : ''}`} aria-label={`bit ${bit}`}>{on}</button> })}</div>
  )
  const apps = [
    { k: 'Clear bits (mask) · AND', a: 0b00111011, b: 0b00001111, op: 'AND' as const, t: 'AND with 0 clears a bit, AND with 1 keeps it: keep the low nibble.' },
    { k: 'Lowercase → uppercase · AND', a: 0x61, b: 0b11011111, op: 'AND' as const, t: "'a' (61h) AND 11011111b = 'A' (41h): clear bit 5." },
    { k: 'Set bits · OR', a: 0b00111011, b: 0b00001111, op: 'OR' as const, t: 'OR with 1 sets a bit, OR with 0 keeps it.' },
    { k: 'Digit → ASCII · OR', a: 6, b: 0b00110000, op: 'OR' as const, t: '6 OR 30h = 36h = character "6".' },
    { k: 'Toggle bits · XOR', a: 0b00111011, b: 0b00001111, op: 'XOR' as const, t: 'XOR with 1 inverts a bit; XOR twice with the same mask gives the original back (simple encryption).' },
    { k: 'Clear a register · XOR', a: 0b10110101, b: 0b10110101, op: 'XOR' as const, t: 'XOR EAX, EAX always gives 0 (and clears CF, OF).' },
    { k: 'Even/odd test · TEST', a: 0b00000110, b: 0b00000001, op: 'TEST' as const, t: 'TEST AL,1: ZF = 1 → bit 0 is clear → the number is even. TEST changes no operand.' },
    { k: 'Invert · NOT', a: 0b11110000, b: 0, op: 'NOT' as const, t: "NOT flips every bit (1's complement). It affects no flags." },
  ]
  const [ai, setAi] = useState(0)
  return (
    <Panel>
      <div className="flex flex-wrap gap-1">{(['AND', 'OR', 'XOR', 'NOT', 'TEST'] as const).map((o) => <button key={o} className={`btn mono ${op === o ? 'btn-u' : ''}`} onClick={() => setOp(o)}>{o}</button>)}</div>
      <div className="grid grid-cols-[4rem_auto_auto] gap-2 items-center mt-4 mono">
        <span className="text-xs muted">dest</span>{bitRow(a, setA)}<span className="text-sm">{hex(a, 2)}h</span>
        {op !== 'NOT' && <><span className="text-xs muted">source</span>{bitRow(b, setB)}<span className="text-sm">{hex(b, 2)}h</span></>}
        <span className="text-xs muted">{op === 'TEST' ? 'AND (discarded)' : 'result'}</span>
        <motion.div key={r + op} initial={{ opacity: 0.3 }} animate={{ opacity: 1 }}>{bitRow(r)}</motion.div><span className="text-sm text-u font-bold">{hex(r, 2)}h</span>
      </div>
      <p className="text-sm mt-3 mono">{op === 'NOT' ? `NOT ${hex(a, 2)}h` : `${op} ${hex(a, 2)}h, ${hex(b, 2)}h`} → {op === 'TEST' ? `ZF = ${r === 0 ? 1 : 0}, operand unchanged` : `${hex(r, 2)}h`}{op !== 'NOT' && ` · CF = 0, OF = 0, ZF = ${r === 0 ? 1 : 0}, SF = ${(r >> 7) & 1}`}</p>
      <div className="mt-4 text-xs uppercase tracking-widest muted font-bold">Applications from the slides</div>
      <div className="flex flex-wrap gap-1 mt-2">{apps.map((x, i) => <button key={x.k} className={`btn text-xs ${i === ai ? 'btn-u' : ''}`} onClick={() => { setAi(i); setA(x.a); setB(x.b); setOp(x.op) }}>{x.k}</button>)}</div>
      <p className="text-sm mt-2">{apps[ai].t}</p>
    </Panel>
  )
}

/* ================= Jump decider ================= */
export function JumpDecider() {
  const [a, setA] = useState(-1)
  const [b, setB] = useState(1)
  const [bits, setBits] = useState(8)
  const m = (1 << bits) - 1
  const ua = a & m, ub = b & m
  const r = (ua - ub) & m
  const CF = ua < ub ? 1 : 0, ZF = r === 0 ? 1 : 0, SF = (r >> (bits - 1)) & 1
  const sa = ua >> (bits - 1) ? ua - (m + 1) : ua, sb = ub >> (bits - 1) ? ub - (m + 1) : ub
  const OF = ((sa - sb) > (m >> 1) || (sa - sb) < -((m >> 1) + 1)) ? 1 : 0
  const jumps: [string, string, boolean, string][] = [
    ['JE / JZ', 'ZF = 1', ZF === 1, 'equal'], ['JNE / JNZ', 'ZF = 0', ZF === 0, 'not equal'],
    ['JA / JNBE', 'CF = 0 and ZF = 0', !CF && !ZF, 'unsigned above'], ['JAE / JNB', 'CF = 0', !CF, 'unsigned ≥'],
    ['JB / JNAE', 'CF = 1', !!CF, 'unsigned below'], ['JBE / JNA', 'CF = 1 or ZF = 1', !!CF || !!ZF, 'unsigned ≤'],
    ['JG / JNLE', 'ZF = 0 and SF = OF', !ZF && SF === OF, 'signed greater'], ['JGE / JNL', 'SF = OF', SF === OF, 'signed ≥'],
    ['JL / JNGE', 'SF ≠ OF', SF !== OF, 'signed less'], ['JLE / JNG', 'ZF = 1 or SF ≠ OF', !!ZF || SF !== OF, 'signed ≤'],
  ]
  return (
    <Panel>
      <div className="flex flex-wrap gap-3 items-end">
        <label className="text-sm grid gap-1">dest (as signed decimal)<input type="number" className="input w-28" value={a} onChange={(e) => setA(Number(e.target.value))} /></label>
        <label className="text-sm grid gap-1">source<input type="number" className="input w-28" value={b} onChange={(e) => setB(Number(e.target.value))} /></label>
        <select className="input" value={bits} onChange={(e) => setBits(Number(e.target.value))}><option value={8}>8-bit (AL)</option><option value={16}>16-bit (AX)</option></select>
        {[[-1, 1], [5, -2], [127, -128], [10, 10], [200, 100]].map(([x, y]) => <button key={x + ',' + y} className="btn text-xs" onClick={() => { setA(x); setB(y) }}>{x}, {y}</button>)}
      </div>
      <p className="mono mt-4">CMP {hex(ua, bits / 4)}h, {hex(ub, bits / 4)}h → computes {hex(ua, bits / 4)}h − {hex(ub, bits / 4)}h = {hex(r, bits / 4)}h (result discarded)</p>
      <p className="text-sm mt-1">Unsigned view: {ua} vs {ub} · Signed view: {sa} vs {sb}</p>
      <div className="flex gap-2 mt-2">{[['CF', CF], ['ZF', ZF], ['SF', SF], ['OF', OF]].map(([k, v]) => <span key={k as string} className="chip mono" style={{ background: v ? 'var(--u)' : 'var(--panel-solid)', color: v ? '#05070d' : 'var(--muted)' }}>{k}={v}</span>)}</div>
      <div className="grid sm:grid-cols-2 gap-2 mt-4">
        {jumps.map(([j, c, t, d]) => (
          <div key={j} className="flex items-center gap-2 rounded-lg p-2 border" style={{ borderColor: t ? '#3ddc84' : 'var(--line)', background: t ? 'color-mix(in oklab,#3ddc84 12%,transparent)' : undefined }}>
            <span className="mono font-bold w-24">{j}</span><span className="text-xs muted flex-1">{d} · {c}</span><span className="text-xs font-bold" style={{ color: t ? '#3ddc84' : '#ff5470' }}>{t ? 'JUMPS' : 'falls through'}</span>
          </div>
        ))}
      </div>
      <p className="text-xs muted mt-3">Above/below (A, B) read CF and ZF: use them for unsigned values. Greater/less (G, L) read SF, OF and ZF: use them for signed values. Same bits, different decision.</p>
    </Panel>
  )
}

/* ================= HLL → ASM cards ================= */
const HLL = [
  { k: 'if', c: 'if (op1 == op2) {\n  X = 1;\n  Y = 2;\n}', asm: ['    mov  eax, op1', '    cmp  eax, op2', '    jne  L1          ; jump if NOT equal', '    mov  X, 1', '    mov  Y, 2', 'L1:'], jumps: [[2, 5]], path: [[0, 1, 2, 3, 4, 5], [0, 1, 2, 5]], conds: ['op1 == op2 (fall through)', 'op1 != op2 (jump)'] },
  { k: 'if-else', c: 'if (var1 <= var2)\n  var3 = 10;\nelse {\n  var3 = 6;\n  var4 = 7;\n}', asm: ['    mov  eax, var1', '    cmp  eax, var2', '    jle  L1', '    mov  var3, 6', '    mov  var4, 7', '    jmp  L2', 'L1: mov  var3, 10', 'L2:'], jumps: [[2, 6], [5, 7]], path: [[0, 1, 2, 6, 7], [0, 1, 2, 3, 4, 5, 7]], conds: ['var1 <= var2 (jump to L1)', 'var1 > var2 (fall into else)'] },
  { k: 'while', c: 'while (eax < ebx)\n  eax = eax + 1;', asm: ['top: cmp  eax, ebx', '     jae  next     ; exit when NOT below', '     inc  eax', '     jmp  top', 'next:'], jumps: [[1, 4], [3, 0]], path: [[0, 1, 2, 3, 0, 1, 4]], conds: ['one pass then exit'] },
  { k: 'do-while', c: 'do {\n  sum += i;\n  i++;\n} while (i <= 10);', asm: ['    mov  eax, 0', '    mov  ecx, 1', 'top: add  eax, ecx', '    inc  ecx', '    cmp  ecx, 10', '    jle  top      ; body runs at least once'], jumps: [[5, 2]], path: [[0, 1, 2, 3, 4, 5, 2, 3, 4, 5]], conds: ['loops back while true'] },
  { k: 'for', c: 'for (i = 0; i < 5; i++)\n  sum += i;', asm: ['    mov  ecx, 0      ; i = 0', 'L1: cmp  ecx, 5', '    jge  done', '    add  eax, ecx    ; body', '    inc  ecx         ; i++', '    jmp  L1', 'done:'], jumps: [[2, 6], [5, 1]], path: [[0, 1, 2, 3, 4, 5, 1, 2, 6]], conds: ['init → test → body → step → test'] },
  { k: 'switch', c: 'switch (al) {\n  case \'A\': ProcA(); break;\n  case \'B\': ProcB(); break;\n  default: ...\n}', asm: ['    cmp  al, \'A\'', '    je   caseA', '    cmp  al, \'B\'', '    je   caseB', '    jmp  default', 'caseA: call ProcA', '    jmp  endsw', 'caseB: call ProcB', '    jmp  endsw', 'default: ...', 'endsw:'], jumps: [[1, 5], [3, 7], [4, 9], [6, 10], [8, 10]], path: [[0, 1, 2, 3, 7, 8, 10], [0, 1, 5, 6, 10]], conds: ["al = 'B'", "al = 'A'"] },
]
export function HLLCards() {
  const [i, setI] = useState(0)
  const [pi, setPi] = useState(0)
  const card = HLL[i]
  const path = card.path[pi] ?? card.path[0]
  const s = useStepper(path.length, { baseMs: 700 })
  const line = path[s.step]
  const H = 26
  return (
    <Panel>
      <div className="flex flex-wrap gap-1">{HLL.map((h, k) => <button key={h.k} className={`btn mono ${k === i ? 'btn-u' : ''}`} onClick={() => { setI(k); setPi(0); s.reset() }}>{h.k}</button>)}</div>
      <div className="grid md:grid-cols-[1fr_1.4fr] gap-4 mt-4">
        <div>
          <div className="text-xs uppercase tracking-widest muted font-bold mb-1">C / Java</div>
          <pre className="mono text-sm rounded-xl p-3" style={{ background: 'var(--panel-solid)' }}>{card.c}</pre>
          {card.path.length > 1 && <div className="flex flex-wrap gap-1 mt-2">{card.conds.map((c, k) => <button key={c} className={`btn text-xs ${k === pi ? 'btn-u' : ''}`} onClick={() => { setPi(k); s.reset() }}>{c}</button>)}</div>}
          {card.path.length === 1 && <p className="text-xs muted mt-2">{card.conds[0]}</p>}
          <p className="text-xs muted mt-3">Rule of thumb: test the <b>opposite</b> condition and jump over the body; loops end with a jump back to the test.</p>
        </div>
        <div className="relative">
          <div className="text-xs uppercase tracking-widest muted font-bold mb-1">Assembly</div>
          <div className="relative rounded-xl p-2 pl-12 overflow-x-auto scrollbar-thin" style={{ background: 'var(--panel-solid)' }}>
            <svg className="absolute left-0 top-2 w-12" style={{ height: card.asm.length * H }} aria-hidden>
              {card.jumps.map(([from, to], k) => {
                const y1 = from * H + H / 2, y2 = to * H + H / 2, x = 40 - (k % 3) * 11
                const active = path[s.step - 1] === from && line === to
                return <motion.path key={k} d={`M44 ${y1} H${x} V${y2} H44`} fill="none" stroke={active ? 'var(--u)' : 'var(--line-strong)'} strokeWidth={active ? 3 : 1.5} markerEnd="url(#arr)" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6 }} />
              })}
              <defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--u)" /></marker></defs>
            </svg>
            {card.asm.map((l, k) => <div key={k} className="mono text-sm whitespace-pre rounded px-1" style={{ height: H, lineHeight: H + 'px', background: k === line ? 'color-mix(in oklab,var(--u) 25%,transparent)' : undefined }}>{l}</div>)}
          </div>
        </div>
      </div>
      <div className="mt-3"><StepControls s={s} label="instruction" /></div>
    </Panel>
  )
}

/* ================= Stack frame builder ================= */
export function StackFrameBuilder() {
  const [conv, setConv] = useState<'stdcall' | 'c'>('stdcall')
  const [nArgs, setNArgs] = useState(2)
  const [nLocals, setNLocals] = useState(1)
  const steps = useMemo(() => {
    type Cell = { label: string; kind: 'arg' | 'ret' | 'ebp' | 'local' }
    const out: { cells: Cell[]; ebp: number | null; t: string; code: string }[] = []
    const cells: Cell[] = []
    out.push({ cells: [], ebp: null, t: 'Caller is about to call AddTwo.', code: '' })
    for (let i = nArgs; i >= 1; i--) { cells.push({ label: `arg${i}`, kind: 'arg' }); out.push({ cells: [...cells], ebp: null, t: `Caller pushes argument ${i} (arguments are pushed in reverse order).`, code: `push arg${i}` }) }
    cells.push({ label: 'return address', kind: 'ret' }); out.push({ cells: [...cells], ebp: null, t: 'CALL pushes the return address and jumps to the procedure.', code: 'call AddTwo' })
    cells.push({ label: 'saved EBP', kind: 'ebp' }); out.push({ cells: [...cells], ebp: null, t: 'Prologue: save the caller’s EBP.', code: 'push ebp' })
    const ebpIdx = cells.length - 1
    out.push({ cells: [...cells], ebp: ebpIdx, t: 'EBP now marks the base of the frame: [EBP+4] = return address, [EBP+8] = first argument.', code: 'mov ebp, esp' })
    if (nLocals) { for (let i = 1; i <= nLocals; i++) cells.push({ label: `local ${i}`, kind: 'local' }); out.push({ cells: [...cells], ebp: ebpIdx, t: `Reserve ${nLocals * 4} bytes of locals: [EBP-4]${nLocals > 1 ? `, [EBP-8]…` : ''}.`, code: `sub esp, ${nLocals * 4}` }) }
    out.push({ cells: [...cells], ebp: ebpIdx, t: 'Body: mov eax,[ebp+12] / add eax,[ebp+8] reads the arguments by fixed offsets.', code: 'mov eax, [ebp+12]' })
    if (nLocals) { cells.splice(ebpIdx + 1); out.push({ cells: [...cells], ebp: ebpIdx, t: 'Epilogue: discard locals by restoring ESP.', code: 'mov esp, ebp' }) }
    cells.pop(); out.push({ cells: [...cells], ebp: null, t: 'Restore the caller’s EBP.', code: 'pop ebp' })
    cells.pop()
    if (conv === 'stdcall') { cells.splice(0); out.push({ cells: [], ebp: null, t: `RET ${nArgs * 4}: pop the return address AND remove ${nArgs * 4} bytes of arguments (callee cleans up).`, code: `ret ${nArgs * 4}` }) }
    else {
      out.push({ cells: [...cells], ebp: null, t: 'RET pops only the return address; the arguments are still on the stack.', code: 'ret' })
      out.push({ cells: [], ebp: null, t: `Caller cleans up with ADD ESP, ${nArgs * 4} (C calling convention).`, code: `add esp, ${nArgs * 4}` })
    }
    return out
  }, [conv, nArgs, nLocals])
  const s = useStepper(steps.length, { baseMs: 1400 })
  const f = steps[Math.min(s.step, steps.length - 1)]
  const color = { arg: 'var(--u-T1)', ret: 'var(--u-A5)', ebp: 'var(--u-A6)', local: 'var(--u-A4)' }
  return (
    <Panel>
      <div className="flex flex-wrap gap-3 items-end">
        <div className="flex gap-1"><button className={`btn ${conv === 'stdcall' ? 'btn-u' : ''}`} onClick={() => { setConv('stdcall'); s.reset() }}>STDCALL (callee: RET n)</button><button className={`btn ${conv === 'c' ? 'btn-u' : ''}`} onClick={() => { setConv('c'); s.reset() }}>C (caller: ADD ESP)</button></div>
        <label className="text-sm">args <input type="number" min={0} max={4} className="input w-16" value={nArgs} onChange={(e) => { setNArgs(Number(e.target.value)); s.reset() }} /></label>
        <label className="text-sm">locals <input type="number" min={0} max={3} className="input w-16" value={nLocals} onChange={(e) => { setNLocals(Number(e.target.value)); s.reset() }} /></label>
      </div>
      <div className="grid md:grid-cols-[1fr_1fr] gap-6 mt-4">
        <div>
          <div className="text-xs muted">higher addresses ↑</div>
          <div className="grid gap-1 mt-1">
            <AnimatePresence initial={false}>
              {f.cells.map((c, i) => {
                const off = f.ebp !== null ? (f.ebp - i) * 4 : null
                return (
                  <motion.div key={c.label + i} layout initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }} className="flex items-center gap-2 rounded-lg px-3 py-2 mono text-sm border" style={{ borderColor: color[c.kind], background: `color-mix(in oklab, ${color[c.kind]} 15%, transparent)` }}>
                    <span>{c.label}</span>
                    {off !== null && <span className="ml-auto text-u font-bold">{off === 0 ? '[EBP]' : `[EBP${off > 0 ? '+' : ''}${off}]`}</span>}
                    {i === f.cells.length - 1 && <span className="chip" style={{ background: 'var(--u-A5)', color: '#05070d' }}>ESP</span>}
                  </motion.div>
                )
              })}
            </AnimatePresence>
            {!f.cells.length && <div className="text-xs muted rounded-lg border line p-3 text-center">stack balanced (ESP back to where it started)</div>}
          </div>
          <div className="text-xs muted mt-1">lower addresses ↓ (stack grows down)</div>
        </div>
        <div>
          <div className="mono text-lg font-bold text-u">{f.code || '…'}</div>
          <p className="text-sm mt-2">{f.t}</p>
          <div className="formula text-xs mt-4">LEA esi, [ebp-4] ✔ computes the address at run time<br />mov esi, OFFSET [ebp-4] ✘ OFFSET only works for addresses known at assembly time (globals)</div>
        </div>
      </div>
      <div className="mt-3"><StepControls s={s} /></div>
    </Panel>
  )
}

/* ================= Recursion visualiser ================= */
export function RecursionViz() {
  const [which, setWhich] = useState<'factorial' | 'calcSum'>('factorial')
  const [n, setN] = useState(3)
  const frames = useMemo(() => {
    const code = which === 'factorial' ? S.factorial.replace('push 5                    ; calculate 5!', `push ${n}                    ; calculate ${n}!`) : S.calcSum.replace('mov  ecx, 5               ; count = 5', `mov  ecx, ${n}               ; count = ${n}`)
    const cpu = new CPU(code)
    const out: { line: number; depth: number; stack: { addr: number; value: number; label?: string }[]; eax: number; ecx: number; note: string }[] = []
    let depth = 0, guard = 0
    while (!cpu.done && guard++ < 600) {
      const ins = cpu.current
      cpu.step()
      const op = ins?.op
      if (op === 'call' && cpu.last?.note.startsWith('Push return')) depth++
      if (op === 'ret') depth = Math.max(0, depth - 1)
      if (/^(call|ret|push|mul|add|pop|cmp|mov|dec)$/.test(op ?? '')) out.push({ line: cpu.last?.line ?? 0, depth, stack: cpu.stackView().filter((s) => s.addr >= cpu.esp).map((s) => ({ addr: s.addr, value: s.value, label: s.label })), eax: cpu.getReg('eax'), ecx: cpu.getReg('ecx'), note: cpu.last?.note ?? "" })
    }
    return { code, out }
  }, [which, n])
  const s = useStepper(frames.out.length, { baseMs: 650 })
  const f = frames.out[Math.min(s.step, frames.out.length - 1)]
  return (
    <Panel>
      <div className="flex flex-wrap gap-2 items-end">
        <button className={`btn ${which === 'factorial' ? 'btn-u' : ''}`} onClick={() => { setWhich('factorial'); s.reset() }}>Factorial(n)</button>
        <button className={`btn ${which === 'calcSum' ? 'btn-u' : ''}`} onClick={() => { setWhich('calcSum'); s.reset() }}>CalcSum(n)</button>
        <label className="text-sm">n = <input type="number" min={0} max={6} className="input w-16" value={n} onChange={(e) => { setN(Math.max(0, Math.min(6, Number(e.target.value)))); s.reset() }} /></label>
      </div>
      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-4 mt-4">
        <div className="max-h-[26rem] overflow-y-auto scrollbar-thin rounded-[18px]"><CodeBlock code={frames.code} title={which + '.asm'} activeLine={f?.line} runnable={false} /></div>
        <div>
          <div className="flex gap-2 mono text-sm"><span className="chip bg-u-soft">depth {f?.depth}</span><span className="chip bg-u-soft">EAX = {f?.eax}</span>{which === 'calcSum' && <span className="chip bg-u-soft">ECX = {f?.ecx}</span>}</div>
          <p className="text-xs mt-2 min-h-[2.5rem]">{f?.note}</p>
          <div className="text-xs muted mt-2">stack (top = ESP)</div>
          <div className="grid gap-1 mt-1 max-h-72 overflow-y-auto scrollbar-thin">
            {f?.stack.map((c) => {
              const ret = /return/i.test(c.label ?? '')
              return <motion.div layout key={c.addr} className="flex gap-2 mono text-xs rounded px-2 py-1 border" style={{ borderColor: ret ? 'var(--u-A5)' : /EBP/.test(c.label ?? '') ? 'var(--u-A6)' : 'var(--u-T1)' }}>
                <span className="muted">{hex(c.addr).slice(4)}</span><span className="font-bold">{c.value > 0xffff ? hex(c.value) : c.value}</span><span className="muted truncate">{c.label}</span></motion.div>
            })}
          </div>
          <p className="text-xs muted mt-2">{which === 'factorial' ? 'Each Factorial call uses 12 bytes: parameter n, return address, saved EBP. Calls stack up until n = 0, then each return multiplies.' : 'CalcSum keeps the running sum in EAX; each call pushes only a return address, then the returns unwind.'}</p>
        </div>
      </div>
      <div className="mt-3"><StepControls s={s} label="step" /></div>
    </Panel>
  )
}

/* ================= Register anatomy ================= */
export function RegisterAnatomy() {
  const [v, setV] = useState(0x12345678)
  const [hover, setHover] = useState<'EAX' | 'AX' | 'AH' | 'AL'>('EAX')
  const parts = [{ k: 'EAX', from: 0, to: 32 }, { k: 'AX', from: 0, to: 16 }, { k: 'AH', from: 8, to: 16 }, { k: 'AL', from: 0, to: 8 }] as const
  const cur = parts.find((p) => p.k === hover)!
  const sub = Number((BigInt(v >>> 0) >> BigInt(cur.from)) & ((1n << BigInt(cur.to - cur.from)) - 1n))
  return (
    <Panel>
      <div className="flex gap-1 flex-wrap">{parts.map((p) => <button key={p.k} className={`btn mono ${hover === p.k ? 'btn-u' : ''}`} onClick={() => setHover(p.k)}>{p.k}</button>)}
        <input className="input mono w-36 ml-auto" value={hex(v)} onChange={(e) => setV(parseInt(e.target.value || '0', 16) >>> 0)} aria-label="EAX value" /></div>
      <div className="flex mt-4 mono text-sm">
        {Array.from({ length: 4 }, (_, i) => { const byte = 3 - i; const lo = byte * 8; const on = lo >= cur.from && lo < cur.to; return (
          <div key={i} className="flex-1 text-center py-3 border" style={{ borderColor: 'var(--line)', background: on ? 'color-mix(in oklab,var(--u) 30%,transparent)' : 'var(--panel-solid)' }}>
            <div className="font-bold text-lg">{hex((v >>> lo) & 0xff, 2)}</div><div className="text-[0.65rem] muted">bits {lo + 7}–{lo}</div></div>) })}
      </div>
      <div className="grid grid-cols-4 text-center text-[0.7rem] mono muted mt-1"><span className="col-span-2">(upper 16 bits: no name)</span><span>AH</span><span>AL</span></div>
      <p className="mono mt-3">{hover} = {hex(sub, (cur.to - cur.from) / 4)}h = {sub}</p>
      <p className="text-xs muted mt-2">EAX, EBX, ECX, EDX have 16-bit (AX) and two 8-bit (AH, AL) parts. ESI, EDI, EBP, ESP have only a 16-bit part (SI, DI, BP, SP). Writing AL changes only the lowest byte of EAX.</p>
    </Panel>
  )
}

/* ================= Embedded debugger shortcut ================= */
export { default as MiniDebugger } from './Debugger'
