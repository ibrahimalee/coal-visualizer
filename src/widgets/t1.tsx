import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useStepper } from '../lib/hooks'
import { StepControls } from '../components/StepControls'

const DIGITS = '0123456789ABCDEF'
const Panel = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => <div className={`glass p-4 ${className}`}>{children}</div>

/* ---------------- Number Base Lab ---------------- */
export function BaseLab() {
  const [text, setText] = useState('125')
  const [from, setFrom] = useState(10)
  const [to, setTo] = useState(2)
  const value = useMemo(() => {
    const t = text.trim().toUpperCase()
    if (!t || [...t].some((c) => DIGITS.indexOf(c) < 0 || DIGITS.indexOf(c) >= from)) return null
    return parseInt(t, from)
  }, [text, from])
  const ladder = useMemo(() => {
    if (value === null) return []
    const rows: { n: number; q: number; r: number }[] = []
    let n = value
    if (n === 0) rows.push({ n: 0, q: 0, r: 0 })
    while (n > 0) { rows.push({ n, q: Math.floor(n / to), r: n % to }); n = Math.floor(n / to) }
    return rows
  }, [value, to])
  const s = useStepper(ladder.length + 1, { baseMs: 900 })
  const result = value === null ? '' : value.toString(to).toUpperCase()
  const bin = value === null ? '' : value.toString(2)
  const padded = bin.padStart(Math.ceil(bin.length / 4) * 4, '0')
  const weights = useMemo(() => {
    const t = text.trim().toUpperCase()
    return [...t].map((c, i) => ({ c, p: t.length - 1 - i, v: DIGITS.indexOf(c) * from ** (t.length - 1 - i) }))
  }, [text, from])
  const bases = [2, 8, 10, 16]
  return (
    <div className="grid gap-4">
      <Panel>
        <div className="flex flex-wrap gap-3 items-end">
          <label className="grid gap-1 text-sm">Number<input className="input w-40" value={text} onChange={(e) => { setText(e.target.value); s.reset() }} aria-label="Number to convert" /></label>
          <label className="grid gap-1 text-sm">From base<select className="input" value={from} onChange={(e) => { setFrom(Number(e.target.value)); s.reset() }}>{bases.map((b) => <option key={b}>{b}</option>)}</select></label>
          <label className="grid gap-1 text-sm">To base<select className="input" value={to} onChange={(e) => { setTo(Number(e.target.value)); s.reset() }}>{bases.map((b) => <option key={b}>{b}</option>)}</select></label>
          <div className="flex gap-1 flex-wrap">{[['125', 10, 2], ['1234', 10, 16], ['ABC', 16, 10], ['101011', 2, 10], ['10AF', 16, 2], ['1010111011', 2, 16]].map(([t, f, o]) => (
            <button key={String(t)} className="btn text-xs" onClick={() => { setText(String(t)); setFrom(Number(f)); setTo(Number(o)); s.reset() }}>{t}<sub>{f}</sub>→{o}</button>))}</div>
        </div>
        {value === null && <p className="mt-3 text-sm" style={{ color: '#ff5470' }}>“{text}” is not a valid base-{from} number.</p>}
        {value !== null && <div className="mt-4 grid sm:grid-cols-4 gap-2 mono text-sm">{bases.map((b) => (
          <div key={b} className={`rounded-lg p-2 border ${b === to ? 'border-u bg-u-soft' : 'line'}`}><div className="text-xs muted">base {b}</div><div className="break-all font-bold">{value.toString(b).toUpperCase()}</div></div>))}</div>}
      </Panel>

      {value !== null && from !== 10 && (
        <Panel>
          <h4 className="font-bold mb-2">① Any base → decimal: multiply each digit by its weight (Rule 1: weights are powers of the base)</h4>
          <div className="flex flex-wrap gap-2">{weights.map((w, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
              className={`rounded-lg p-2 text-center mono border ${w.v ? 'border-u bg-u-soft' : 'line opacity-60'}`}>
              <div className="text-lg font-bold">{w.c}</div><div className="text-xs muted">× {from}<sup>{w.p}</sup></div><div className="text-xs">{w.v}</div></motion.div>))}
            <div className="self-center mono font-bold text-lg">= {value}<sub>10</sub></div>
          </div>
        </Panel>
      )}

      {value !== null && to !== 10 && !((from === 2 && to === 16) || (from === 16 && to === 2)) && (
        <Panel>
          <h4 className="font-bold mb-2">② Decimal → base {to}: repeated division (remainders read bottom → top)</h4>
          <div className="grid gap-1 mono text-sm max-w-md">
            {ladder.map((r, i) => (
              <motion.div key={i} animate={{ opacity: i < s.step ? 1 : 0.15 }} className="grid grid-cols-[5rem_1fr_6rem] gap-2 items-center">
                <span className="text-right">{to} ⟌ {r.n}</span><span className="muted">quotient {r.q}</span>
                <span className={`chip justify-center ${i < s.step ? 'bg-u text-black' : ''}`}>rem {DIGITS[r.r]}</span>
              </motion.div>
            ))}
          </div>
          <p className="mt-3 mono">{s.step >= ladder.length ? <>Read remainders upward: <b className="text-u text-lg">{result}<sub>{to}</sub></b> (stop when quotient = 0)</> : 'Press play or → to divide…'}</p>
          <div className="mt-3"><StepControls s={s} label="division" /></div>
        </Panel>
      )}

      {value !== null && (
        <Panel>
          <h4 className="font-bold mb-2">③ Binary ⇄ hex directly: group 4 bits from the right</h4>
          <div className="flex flex-wrap gap-3 mono">
            {padded.match(/.{4}/g)!.map((g, i) => (
              <div key={i} className="text-center rounded-lg p-2 border border-u">
                <div className="tracking-[0.2em]">{g}</div><div className="text-u font-bold text-lg">{parseInt(g, 2).toString(16).toUpperCase()}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-1 mono text-xs">{[...padded].map((b, i) => (
            <span key={i} className={`bit !w-8 !h-9 ${b === '1' ? 'on' : ''}`} title={`2^${padded.length - 1 - i}`}>{b}</span>))}</div>
          <p className="text-xs muted mt-2">Lit bits show the powers of 2 that add up to {value}. An n-bit binary number can represent 2ⁿ unsigned values (0 … 2ⁿ−1).</p>
        </Panel>
      )}
    </div>
  )
}

/* ---------------- Fraction Lab ---------------- */
export function FractionLab() {
  const [dec, setDec] = useState('0.8125')
  const [radix, setRadix] = useState(2)
  const [places, setPlaces] = useState(8)
  const rows = useMemo(() => {
    const x = parseFloat(dec)
    if (isNaN(x)) return []
    let f = x - Math.floor(x)
    const out: { f: number; p: number; d: number }[] = []
    for (let i = 0; i < places && f > 1e-12; i++) { const p = f * radix; const d = Math.floor(p + 1e-12); out.push({ f, p, d }); f = p - d }
    return out
  }, [dec, radix, places])
  const s = useStepper(rows.length + 1, { baseMs: 800 })
  const x = parseFloat(dec)
  const intPart = isNaN(x) ? 0 : Math.floor(x)
  const frac = rows.slice(0, s.step).map((r) => DIGITS[r.d]).join('')
  const terminated = rows.length < places
  const [bin, setBin] = useState('10.1011')
  const back = useMemo(() => {
    const [i, f = ''] = bin.split('.')
    if (!/^[01]*$/.test(i + f)) return null
    const terms = [...i].map((c, k) => ({ c, p: i.length - 1 - k })).concat([...f].map((c, k) => ({ c, p: -(k + 1) })))
    return { terms, total: terms.reduce((a, t) => a + (t.c === '1' ? 2 ** t.p : 0), 0) }
  }, [bin])
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Panel>
        <h4 className="font-bold mb-2">Decimal fraction → base {radix}: multiply by {radix}, take the integer part</h4>
        <div className="flex flex-wrap gap-2 items-end">
          <input className="input w-32" value={dec} onChange={(e) => { setDec(e.target.value); s.reset() }} aria-label="Decimal number" />
          <select className="input" value={radix} onChange={(e) => { setRadix(Number(e.target.value)); s.reset() }} aria-label="Target radix"><option value={2}>base 2</option><option value={16}>base 16</option></select>
          <label className="text-xs muted">places <input type="number" className="input w-16" min={1} max={16} value={places} onChange={(e) => setPlaces(Number(e.target.value))} /></label>
        </div>
        <div className="flex gap-1 mt-2 flex-wrap">{['0.8125', '3.14579', '29.8', '5.8125', '3.109375', '12.5078125'].map((v) => <button key={v} className="btn text-xs" onClick={() => { setDec(v); s.reset() }}>{v}</button>)}</div>
        <div className="grid gap-1 mono text-sm mt-3">
          {rows.map((r, i) => (
            <motion.div key={i} animate={{ opacity: i < s.step ? 1 : 0.15 }} className="flex gap-2">
              <span className="w-28 text-right">{r.f.toFixed(6).replace(/0+$/, '')} × {radix}</span><span>= {r.p.toFixed(6).replace(/0+$/, '').replace(/\.$/, '')}</span>
              <span className="ml-auto chip bg-u-soft text-u">digit {DIGITS[r.d]}</span>
            </motion.div>
          ))}
        </div>
        <p className="mono mt-3">Result (read top → bottom): <b className="text-u">{intPart.toString(radix).toUpperCase()}.{frac}{s.step >= rows.length && !terminated ? '…' : ''}</b><sub>{radix}</sub></p>
        <p className="text-xs muted mt-1">{terminated ? 'Stopped because the fraction became 0.' : `Did not reach 0 within ${places} places: this fraction does not terminate in base ${radix} (brain storming: 0.8 = 0.110011001100…₂ repeats forever).`}</p>
        <div className="mt-3"><StepControls s={s} label="multiply" /></div>
      </Panel>
      <Panel>
        <h4 className="font-bold mb-2">Binary fraction → decimal: negative powers of 2</h4>
        <input className="input w-40" value={bin} onChange={(e) => setBin(e.target.value)} aria-label="Binary fraction" />
        {back ? (
          <div className="flex flex-wrap gap-2 mt-3">
            {back.terms.map((t, i) => (
              <div key={i} className={`rounded-lg p-2 text-center mono border ${t.c === '1' ? 'border-u bg-u-soft' : 'line opacity-50'}`}>
                <div className="font-bold">{t.c}</div><div className="text-[0.7rem] muted">2<sup>{t.p}</sup></div><div className="text-[0.7rem]">{t.c === '1' ? 2 ** t.p : 0}</div>
              </div>
            ))}
            <div className="self-center mono text-lg font-bold">= {back.total}</div>
          </div>
        ) : <p className="text-sm" style={{ color: '#ff5470' }}>Use only 0, 1 and one point.</p>}
        <p className="text-xs muted mt-3">Slide example: 10.1011₂ = 2 + 0.5 + 0.125 + 0.0625 = 2.6875.</p>
      </Panel>
    </div>
  )
}

/* ---------------- Integer ranges ---------------- */
export function RangeRuler() {
  const sizes = [{ n: 'byte', b: 8, asm: 'BYTE / SBYTE' }, { n: 'word', b: 16, asm: 'WORD / SWORD' }, { n: 'doubleword', b: 32, asm: 'DWORD / SDWORD' }, { n: 'quadword', b: 64, asm: 'QWORD' }]
  const [i, setI] = useState(0)
  const b = sizes[i].b
  const big = (x: bigint) => x.toLocaleString('en-US')
  const umax = (1n << BigInt(b)) - 1n, smin = -(1n << BigInt(b - 1)), smax = (1n << BigInt(b - 1)) - 1n
  return (
    <Panel>
      <div className="flex flex-wrap gap-2">{sizes.map((s, k) => <button key={s.n} className={`btn ${k === i ? 'btn-u' : ''}`} onClick={() => setI(k)}>{s.n} · {s.b} bits</button>)}</div>
      <div className="mt-4 grid gap-4">
        <div>
          <div className="text-sm font-bold">Unsigned ({sizes[i].asm.split(' / ')[0]}): 0 … 2<sup>{b}</sup> − 1</div>
          <div className="relative h-8 rounded-lg mt-1 bg-u-soft border border-u"><span className="absolute left-2 top-1.5 mono text-xs">0</span><span className="absolute right-2 top-1.5 mono text-xs">{big(umax)}</span></div>
        </div>
        <div>
          <div className="text-sm font-bold">Signed two's complement ({sizes[i].asm.split(' / ')[1] ?? 'signed'}): −2<sup>{b - 1}</sup> … 2<sup>{b - 1}</sup> − 1</div>
          <div className="relative h-8 rounded-lg mt-1 flex overflow-hidden border border-u">
            <div className="flex-1" style={{ background: 'color-mix(in oklab,#ff5470 25%,transparent)' }} /><div className="flex-1 bg-u-soft" />
            <span className="absolute left-2 top-1.5 mono text-xs">{big(smin)}</span><span className="absolute left-1/2 -translate-x-1/2 top-1.5 mono text-xs">0</span><span className="absolute right-2 top-1.5 mono text-xs">{big(smax)}</span>
          </div>
        </div>
      </div>
      <p className="text-xs muted mt-3">Same {b} bits, two meanings: the CPU does not know which one you mean. Half of the patterns (MSB = 1) become negative in the signed view.</p>
    </Panel>
  )
}

/* ---------------- Signed Integer Explorer ---------------- */
export function SignedExplorer() {
  const [bits, setBits] = useState<number[]>([0, 0, 0, 1, 1, 0, 0, 1]) // 25
  const v = bits.reduce((a, b) => a * 2 + b, 0)
  const sm = (bits[0] ? -1 : 1) * (v & 0x7f)
  const ones = bits[0] ? -((~v) & 0x7f) : v
  const twos = v >= 128 ? v - 256 : v
  const toggle = (i: number) => setBits((b) => b.map((x, k) => (k === i ? 1 - x : x)))
  const setValue = (n: number) => setBits([...(((n % 256) + 256) % 256).toString(2).padStart(8, '0')].map(Number))
  const [x, setX] = useState('25')
  const n = Math.abs(parseInt(x) || 0) & 0x7f
  const pos = n.toString(2).padStart(8, '0')
  const smNeg = '1' + pos.slice(1)
  const oneNeg = [...pos].map((c) => (c === '1' ? '0' : '1')).join('')
  const twoNeg = ((256 - n) % 256).toString(2).padStart(8, '0')
  const firstOne = pos.lastIndexOf('1')
  const views = [
    { k: 'Unsigned', v, note: 'all 8 bits are magnitude' },
    { k: 'Signed magnitude', v: bits[0] && !(v & 0x7f) ? '−0' : sm, note: 'MSB = sign, 7 bits = |value|' },
    { k: "1's complement", v: bits[0] && (v & 0x7f) === 0x7f ? '−0' : ones, note: 'negative = flip all bits' },
    { k: "2's complement", v: twos, note: 'negative = flip all bits + 1 (what x86 uses)' },
  ]
  return (
    <div className="grid gap-4">
      <Panel>
        <h4 className="font-bold mb-2">Tap bits to toggle · one pattern, four meanings</h4>
        <div className="flex gap-1.5 flex-wrap">{bits.map((b, i) => (
          <button key={i} className={`bit ${b ? 'on' : ''}`} onClick={() => toggle(i)} aria-label={`bit ${7 - i} is ${b}`} style={i === 0 ? { outline: '2px dashed var(--u)', outlineOffset: 2 } : undefined}>{b}</button>))}
          <span className="mono self-center ml-2 muted">= {v.toString(16).toUpperCase().padStart(2, '0')}h</span></div>
        <div className="text-[0.7rem] muted mt-1 mono">bit 7 (MSB / sign) … bit 0</div>
        <div className="grid sm:grid-cols-4 gap-2 mt-4">{views.map((w) => (
          <div key={w.k} className="rounded-xl p-3 border line"><div className="text-xs muted">{w.k}</div><div className="mono text-2xl font-bold text-u">{w.v}</div><div className="text-[0.7rem] muted">{w.note}</div></div>))}</div>
        <div className="flex flex-wrap gap-1 mt-3">{[['+0', 0], ['−0 (SM)', 128], ['−0 (1s)', 255], ['+127', 127], ['−128', 128], ['−1', 255], ['+36', 36], ['−36', 220]].map(([l, n2]) => <button key={String(l)} className="btn text-xs" onClick={() => setValue(Number(n2))}>{l}</button>)}</div>
        <p className="text-xs muted mt-2">Try 10000000 and 11111111: signed magnitude and 1's complement both waste a pattern on −0 (“two zeros problem”). Two's complement has a single zero and one extra negative (−128).</p>
      </Panel>
      <Panel>
        <h4 className="font-bold mb-2">Represent ±{n} three ways (slide: “25 represent in three ways”)</h4>
        <input className="input w-24" value={x} onChange={(e) => setX(e.target.value)} aria-label="Magnitude" />
        <table className="t mono mt-3"><thead><tr><th></th><th>+{n}</th><th>−{n}</th><th>how</th></tr></thead><tbody>
          <tr><td>Signed magnitude</td><td>{pos}</td><td>{smNeg}</td><td className="font-sans">set the sign bit</td></tr>
          <tr><td>1's complement</td><td>{pos}</td><td>{oneNeg}</td><td className="font-sans">flip all bits</td></tr>
          <tr><td>2's complement</td><td>{pos}</td><td>{twoNeg}</td><td className="font-sans">flip all bits, then add 1</td></tr>
        </tbody></table>
        {n > 0 && <div className="mt-3 text-sm"><b>Shortcut</b> (slide): from the LSB keep every bit up to and including the first 1, flip the rest.
          <div className="flex gap-1 mt-2 mono">{[...pos].map((c, i) => <span key={i} className={`bit !w-8 !h-9 ${i >= firstOne ? '' : 'on'}`} title={i >= firstOne ? 'kept' : 'flipped'}>{i >= firstOne ? c : c === '1' ? '0' : '1'}</span>)}</div>
          <div className="text-xs muted mt-1">lit = flipped · plain = kept</div></div>}
      </Panel>
    </div>
  )
}

/* ---------------- Overflow Playground ---------------- */
interface AddRes { a: number; b: number; bits: number; sub: boolean; carries: number[]; r: number; cout: number; cin: number }
function add(a: number, b: number, bits: number, sub: boolean): AddRes {
  const m = (1 << bits) - 1
  const bb = sub ? ((~b + 1) & m) : b
  const carries: number[] = []
  let c = 0, r = 0
  for (let i = 0; i < bits; i++) { const s = ((a >> i) & 1) + ((bb >> i) & 1) + c; r |= (s & 1) << i; carries.push(c); c = s >> 1 }
  return { a, b: bb, bits, sub, carries, r, cout: c, cin: carries[bits - 1] }
}
export function OverflowPlayground() {
  const [bits, setBits] = useState(4)
  const [a, setA] = useState('1111')
  const [b, setB] = useState('0100')
  const [sub, setSub] = useState(false)
  const A = parseInt(a, 2) || 0, B = parseInt(b, 2) || 0
  const res = add(A & ((1 << bits) - 1), B & ((1 << bits) - 1), bits, sub)
  const sgn = (v: number) => (v >= 1 << (bits - 1) ? v - (1 << bits) : v)
  const CF = sub ? 1 - res.cout : res.cout
  const OF = res.cout ^ res.cin
  const presets: [string, number, string, string, boolean][] = [
    ['unsigned overflow / signed (a)', 4, '1111', '0100', false], ['signed (b): 6 + 6', 4, '0110', '0110', false], ['signed (c): −6 + −7', 4, '1010', '1001', false],
    ['unsigned sub 5 − 9', 4, '0101', '1001', true], ['unsigned sub 9 − 5', 4, '1001', '0101', true], ['107 + 46 (8-bit)', 8, '01101011', '00101110', false],
  ]
  const s = useStepper(bits + 1, { baseMs: 600 })
  const bitsOf = (v: number) => [...v.toString(2).padStart(bits, '0')].map(Number)
  return (
    <Panel>
      <div className="flex flex-wrap gap-2 items-end">
        <label className="text-sm grid gap-1">A (binary)<input className="input w-36" value={a} onChange={(e) => { setA(e.target.value.replace(/[^01]/g, '').slice(0, bits)); s.reset() }} /></label>
        <button className="btn" onClick={() => { setSub((x) => !x); s.reset() }}>{sub ? '− subtract' : '+ add'}</button>
        <label className="text-sm grid gap-1">B (binary)<input className="input w-36" value={b} onChange={(e) => { setB(e.target.value.replace(/[^01]/g, '').slice(0, bits)); s.reset() }} /></label>
        <select className="input" value={bits} onChange={(e) => { setBits(Number(e.target.value)); s.reset() }} aria-label="Width"><option value={4}>4-bit</option><option value={8}>8-bit</option></select>
      </div>
      <div className="flex flex-wrap gap-1 mt-2">{presets.map(([l, w, x, y, su]) => <button key={l} className="btn text-xs" onClick={() => { setBits(w); setA(x); setB(y); setSub(su); s.reset() }}>{l}</button>)}</div>
      {sub && <p className="text-sm mt-3">Hardware subtraction: A − B = A + (two's complement of B) = A + <span className="mono">{res.b.toString(2).padStart(bits, '0')}</span>. The same adder is used.</p>}
      <div className="mono mt-4 grid gap-1 text-lg" style={{ gridTemplateColumns: `5rem repeat(${bits + 1}, 2.2rem)` }}>
        <span className="text-xs muted self-center">carry</span>
        <span className={`text-center text-sm ${s.step >= bits ? 'text-u font-bold' : 'opacity-20'}`}>{res.cout}</span>
        {res.carries.slice().reverse().map((c, i) => { const bit = bits - 1 - i; return <span key={i} className={`text-center text-sm ${s.step > bit ? 'text-u' : 'opacity-20'} ${bit === bits - 1 ? 'underline' : ''}`}>{bit === 0 ? '' : c}</span> })}
        <span className="text-xs muted self-center">A</span><span />{bitsOf(res.a).map((x, i) => <span key={i} className="text-center">{x}</span>)}
        <span className="text-xs muted self-center">{sub ? '+(−B)' : '+ B'}</span><span />{bitsOf(res.b).map((x, i) => <span key={i} className="text-center">{x}</span>)}
        <span className="text-xs muted self-center">sum</span><span className="text-center border-t line" />{bitsOf(res.r).map((x, i) => <span key={i} className={`text-center border-t line font-bold ${s.step > bits - 1 - i ? '' : 'opacity-10'}`}>{x}</span>)}
      </div>
      <div className="mt-3"><StepControls s={s} label="bit" /></div>
      {s.step >= bits && (
        <div className="grid sm:grid-cols-2 gap-3 mt-4 text-sm">
          <div className="rounded-xl p-3 border line"><b>Unsigned view:</b> {res.a} {sub ? '−' : '+'} {sub ? B & ((1 << bits) - 1) : res.b} → {res.r}
            <div className="mt-1">Cout of MSB = <b>{res.cout}</b> → <b className="text-u">CF = {CF}</b> {sub ? (CF ? '(Cout = 0 in subtraction → borrow → unsigned overflow)' : '(Cout = 1 in subtraction → correct, no overflow)') : (CF ? '(result out of range → unsigned overflow)' : '(fits)')}</div></div>
          <div className="rounded-xl p-3 border line"><b>Signed view:</b> {sgn(res.a)} {sub ? '−' : '+'} {sub ? sgn(B & ((1 << bits) - 1)) : sgn(res.b)} → {sgn(res.r)}
            <div className="mt-1">Cin of MSB = <b>{res.cin}</b>, Cout = <b>{res.cout}</b> → <b className="text-u">OF = {OF}</b> {OF ? '(they differ → signed overflow: wrong sign)' : '(equal → no signed overflow)'}</div></div>
        </div>
      )}
      <table className="t mt-4 text-xs"><thead><tr><th>Detection</th><th>unsigned</th><th>signed</th></tr></thead><tbody>
        <tr><td>Addition</td><td>Cout of MSB = 1</td><td>Cout of MSB ≠ Cin of MSB</td></tr>
        <tr><td>Subtraction</td><td>Cout of MSB = 0</td><td>Cout of MSB ≠ Cin of MSB</td></tr></tbody></table>
    </Panel>
  )
}

/* ---------------- IEEE-754 Builder ---------------- */
function fracBits(frac: number, n: number) { let s = ''; for (let i = 0; i < n; i++) { frac *= 2; if (frac >= 1) { s += '1'; frac -= 1 } else s += '0' } return s }
export function IEEEBuilder() {
  const [mode, setMode] = useState<'ieee' | 'simple'>('ieee')
  const [dec, setDec] = useState('-26.625')
  const [bitsIn, setBitsIn] = useState('10111110101000000000000000000000')
  const x = parseFloat(dec)
  const ok = !isNaN(x)
  const sign = ok && (x < 0 || Object.is(x, -0)) ? 1 : 0
  const ax = Math.abs(x)
  const intB = ok ? Math.floor(ax).toString(2) : '0'
  const fracB = ok ? fracBits(ax - Math.floor(ax), 30).replace(/0+$/, '') : ''
  const e = ax === 0 ? 0 : Math.floor(Math.log2(ax))
  let expField = '', mant = '', normalized = ''
  if (mode === 'ieee') {
    const buf = new DataView(new ArrayBuffer(4)); buf.setFloat32(0, x)
    const all = buf.getUint32(0).toString(2).padStart(32, '0')
    expField = all.slice(1, 9); mant = all.slice(9)
    normalized = ax === 0 ? '0' : `1.${mant.replace(/0+$/, '') || '0'} × 2^${e}`
  } else {
    const ee = ax === 0 ? 0 : e + 1 // 0.1xxx × 2^(e+1)
    expField = ax === 0 ? '00000' : (ee + 16).toString(2).padStart(5, '0')
    const allBits = (intB + fracB).replace(/^0+/, '')
    mant = ax === 0 ? '00000000' : (ax < 1 ? fracBits(ax * 2 ** -ee, 8) : allBits.padEnd(8, '0').slice(0, 8))
    normalized = ax === 0 ? '0' : `0.${mant.replace(/0+$/, '')} × 2^${ee}`
  }
  const s = useStepper(4, { baseMs: 1400 })
  const bias = mode === 'ieee' ? 127 : 16
  const stepsText = mode === 'ieee'
    ? [`1. Binary: ${ax} = ${intB}.${fracB || '0'}₂`, `2. Normalize (hidden 1): ${normalized}`, `3. Bias the exponent: ${e} + 127 = ${e + 127} = ${expField}₂`, `4. Fields: S=${sign}  E=${expField}  F=${mant} (drop the leading 1)`]
    : [`1. Binary: ${ax} = ${intB}.${fracB || '0'}₂`, `2. Normalize as 0.1xxx (no implied bit): ${normalized}`, `3. Excess-16 exponent: ${(parseInt(expField, 2) - 16)} + 16 = ${parseInt(expField, 2)} = ${expField}₂`, `4. Fields: S=${sign}  E=${expField}  M=${mant}`]
  // reverse
  const rb = bitsIn.replace(/[^01]/g, '').padEnd(32, '0').slice(0, 32)
  const rv = (() => { const dv = new DataView(new ArrayBuffer(4)); dv.setUint32(0, parseInt(rb, 2) >>> 0); return dv.getFloat32(0) })()
  const rE = parseInt(rb.slice(1, 9), 2)
  const Field = ({ bits, color, label }: { bits: string; color: string; label: string }) => (
    <div className="grid gap-1"><div className="flex gap-[2px] flex-wrap">{[...bits].map((b, i) => <span key={i} className="mono text-xs w-5 h-7 grid place-items-center rounded" style={{ background: `color-mix(in oklab, ${color} ${b === '1' ? 45 : 12}%, transparent)`, border: `1px solid ${color}` }}>{b}</span>)}</div><span className="text-[0.7rem] font-bold" style={{ color }}>{label}</span></div>
  )
  return (
    <div className="grid gap-4">
      <Panel>
        <div className="flex flex-wrap gap-2 items-end">
          <div className="flex gap-1"><button className={`btn ${mode === 'ieee' ? 'btn-u' : ''}`} onClick={() => { setMode('ieee'); s.reset() }}>IEEE-754 single (32-bit, bias 127)</button><button className={`btn ${mode === 'simple' ? 'btn-u' : ''}`} onClick={() => { setMode('simple'); s.reset() }}>14-bit simple model (excess-16)</button></div>
          <input className="input w-36" value={dec} onChange={(e) => { setDec(e.target.value); s.reset() }} aria-label="Decimal value" />
          {['-26.625', '22.625', '-83.7', '32', '0.0625', '78.8125'].map((v) => <button key={v} className="btn text-xs" onClick={() => { setDec(v); s.reset() }}>{v}</button>)}
        </div>
        {ok && (
          <>
            <div className="grid gap-1 mt-4 mono text-sm">{stepsText.map((t, i) => <motion.p key={i} animate={{ opacity: i <= s.step ? 1 : 0.15 }}>{t}</motion.p>)}</div>
            <div className="flex flex-wrap gap-3 mt-4">
              <motion.div animate={{ opacity: s.step >= 3 ? 1 : 0.25 }}><Field bits={String(sign)} color="var(--u-A5)" label="sign" /></motion.div>
              <motion.div animate={{ opacity: s.step >= 2 ? 1 : 0.25 }}><Field bits={expField} color="var(--u-T1)" label={`exponent (bias ${bias})`} /></motion.div>
              <motion.div animate={{ opacity: s.step >= 1 ? 1 : 0.25 }}><Field bits={mant} color="var(--u-T6)" label={mode === 'ieee' ? 'mantissa / fraction (23 bits, hidden 1)' : 'significand (8 bits)'} /></motion.div>
            </div>
            {mode === 'ieee' && <p className="mono text-xs mt-2 muted">hex: {parseInt(sign + expField + mant, 2).toString(16).toUpperCase().padStart(8, '0')}h · stored value: {Math.fround(x)}</p>}
            <div className="mt-3"><StepControls s={s} /></div>
          </>
        )}
      </Panel>
      <Panel>
        <h4 className="font-bold mb-2">Reverse: 32 bits → decimal</h4>
        <input className="input w-full text-xs" value={bitsIn} onChange={(e) => setBitsIn(e.target.value)} aria-label="32-bit pattern" />
        <div className="flex gap-1 mt-2"><button className="btn text-xs" onClick={() => setBitsIn('10111110101000000000000000000000')}>slide: 1 01111101 010…0</button><button className="btn text-xs" onClick={() => setBitsIn('01000001101101010000000000000000')}>22.625</button></div>
        <ol className="mono text-sm grid gap-1 mt-3">
          <li>1. Biased exponent = {rb.slice(1, 9)}₂ = {rE} → unbiased {rE} − 127 = <b>{rE - 127}</b></li>
          <li>2. Normalized: {rb[0] === '1' ? '−' : '+'}1.{rb.slice(9).replace(/0+$/, '') || '0'} × 2^{rE - 127}</li>
          <li>3. Denormalize (move the point {rE - 127 < 0 ? 'left' : 'right'} {Math.abs(rE - 127)} places)</li>
          <li>4. Add the column values → <b className="text-u text-lg">{rv}</b></li>
        </ol>
        <p className="text-xs muted mt-2">Two zeros: all-zero exponent and fraction with S = 0 or S = 1 gives +0 and −0, so avoid testing floats for equality with zero.</p>
      </Panel>
    </div>
  )
}
