import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStepper } from '../lib/hooks'
import { StepControls } from '../components/StepControls'
import { CACHE_PRESETS, geometry, parseTrace, runTrace, splitAddress, toBin, type Access, type CacheConfig } from '../engines/cache'

const Panel = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => <div className={`glass p-4 ${className}`}>{children}</div>
const TAG = 'var(--u-T6)', IDX = 'var(--u-T1)', OFF = 'var(--u-A4)'

/* ================= Memory pyramid ================= */
export function Pyramid() {
  const levels = [
    { n: 'Registers', t: '< 1 ns', s: 'bytes–KB', c: 'highest', where: 'inside the CPU' },
    { n: 'L1 cache', t: '~1 ns', s: '32–64 KB', c: '', where: 'on the core' },
    { n: 'L2 cache', t: '~4 ns', s: '256 KB–1 MB', c: '', where: 'on chip' },
    { n: 'L3 cache', t: '~10–20 ns', s: 'several MB', c: '', where: 'shared on chip' },
    { n: 'Main memory (DRAM)', t: '~50–100 ns', s: 'GBs', c: '', where: 'on the board' },
    { n: 'SSD / disk', t: 'µs – ms', s: 'hundreds of GB–TB', c: '', where: 'secondary storage' },
    { n: 'Tape / optical / cloud', t: 'seconds', s: 'unlimited', c: 'lowest', where: 'off-line storage' },
  ]
  const [i, setI] = useState(1)
  return (
    <Panel>
      <div className="grid md:grid-cols-[1.3fr_1fr] gap-6 items-center">
        <div className="grid gap-1.5">
          {levels.map((l, k) => (
            <motion.button key={l.n} onClick={() => setI(k)} whileHover={{ scale: 1.02 }} className="mx-auto rounded-lg py-2 text-sm font-bold" style={{ width: `${30 + k * 10}%`, background: `color-mix(in oklab, var(--u) ${70 - k * 9}%, var(--panel-solid))`, color: k < 4 ? '#05070d' : 'var(--text)', outline: i === k ? '2px solid var(--text)' : 'none' }}>{l.n}</motion.button>
          ))}
        </div>
        <div>
          <h4 className="h-display text-xl text-u">{levels[i].n}</h4>
          <p className="mt-2 text-sm">Access time: <b className="mono">{levels[i].t}</b><br />Typical size: <b className="mono">{levels[i].s}</b><br />Location: {levels[i].where}</p>
          <div className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
            <span>↑ toward top</span><span className="muted">faster, smaller, more expensive per bit</span>
            <span>↓ toward bottom</span><span className="muted">slower, bigger, cheaper per bit, accessed less often</span>
          </div>
          <p className="text-xs muted mt-3">Goal of the hierarchy: give the illusion of memory as large as the bottom level at nearly the speed of the top, because of locality.</p>
        </div>
      </div>
    </Panel>
  )
}

/* ================= Locality demo ================= */
export function Locality() {
  const [mode, setMode] = useState<'row' | 'col'>('row')
  const N = 8
  const order = useMemo(() => {
    const o: [number, number][] = []
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) o.push(mode === 'row' ? [a, b] : [b, a])
    return o
  }, [mode])
  const s = useStepper(order.length + 1, { baseMs: 160 })
  // memory is row-major; a "block" = 4 consecutive ints in a row
  const blockOf = (r: number, c: number) => r * 2 + (c >> 2)
  let hits = 0, misses = 0
  const loaded = new Set<number>()
  let lastBlock = -1
  const cacheCap = 2 // tiny cache of 2 blocks (FIFO) to make the effect obvious
  const queue: number[] = []
  for (let k = 0; k < s.step && k < order.length; k++) {
    const b = blockOf(...order[k])
    if (loaded.has(b)) hits++
    else { misses++; loaded.add(b); queue.push(b); if (queue.length > cacheCap) loaded.delete(queue.shift()!) }
    lastBlock = b
  }
  const cur = order[Math.min(s.step, order.length) - 1]
  return (
    <Panel>
      <div className="flex gap-2 flex-wrap items-center">
        <button className={`btn ${mode === 'row' ? 'btn-u' : ''}`} onClick={() => { setMode('row'); s.reset() }}>sum += a[i][j] (row by row)</button>
        <button className={`btn ${mode === 'col' ? 'btn-u' : ''}`} onClick={() => { setMode('col'); s.reset() }}>sum += a[j][i] (column by column)</button>
      </div>
      <div className="grid md:grid-cols-[auto_1fr] gap-6 mt-4 items-start">
        <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${N}, 1.9rem)` }}>
          {Array.from({ length: N * N }, (_, k) => {
            const r = Math.floor(k / N), c = k % N
            const isCur = cur && cur[0] === r && cur[1] === c
            const inCache = loaded.has(blockOf(r, c))
            return <div key={k} className="h-7 rounded grid place-items-center text-[0.6rem] mono" style={{ background: isCur ? 'var(--u)' : inCache ? 'color-mix(in oklab,var(--u) 30%,transparent)' : 'var(--panel-solid)', border: `1px solid ${c % 4 === 0 ? 'var(--line-strong)' : 'var(--line)'}`, color: isCur ? '#05070d' : 'var(--muted)' }}>{r}{c}</div>
          })}
        </div>
        <div className="text-sm">
          <p>Memory is stored row by row (row-major). One cache block holds 4 neighbouring elements; this tiny cache holds 2 blocks.</p>
          <div className="mt-3 grid grid-cols-2 gap-2 max-w-xs mono">
            <div className="rounded-lg p-2 border line">hits<div className="text-2xl text-u font-bold">{hits}</div></div>
            <div className="rounded-lg p-2 border line">misses<div className="text-2xl font-bold" style={{ color: '#ff5470' }}>{misses}</div></div>
          </div>
          <p className="mt-3">{mode === 'row' ? '✅ Good spatial locality: after one miss, the next 3 accesses hit in the same block (stride-1 pattern).' : '❌ Poor spatial locality: each access jumps a whole row (stride-N), so nearly every access misses.'}</p>
          <p className="mt-2 text-xs muted">Temporal locality: the variable <code>sum</code> and the loop instructions are reused every iteration, so they stay in cache. {lastBlock >= 0 ? '' : ''}</p>
        </div>
      </div>
      <div className="mt-3"><StepControls s={s} label="access" /></div>
    </Panel>
  )
}

/* ================= EAT / hit-rate calculator ================= */
export function EATCalc() {
  const [h, setH] = useState(0.9)
  const [tc, setTc] = useState(10)
  const [tm, setTm] = useState(100)
  const [model, setModel] = useState<'slide' | 'seq'>('slide')
  const eat = model === 'slide' ? h * tc + (1 - h) * tm : tc + (1 - h) * tm
  return (
    <Panel>
      <div className="grid sm:grid-cols-3 gap-3">
        <label className="text-sm grid gap-1">Hit rate H = <b className="mono text-u">{(h * 100).toFixed(0)}%</b><input type="range" min={0} max={1} step={0.01} value={h} onChange={(e) => setH(Number(e.target.value))} /></label>
        <label className="text-sm grid gap-1">Cache access time (ns)<input type="number" className="input" value={tc} onChange={(e) => setTc(Number(e.target.value))} /></label>
        <label className="text-sm grid gap-1">Memory access time (ns)<input type="number" className="input" value={tm} onChange={(e) => setTm(Number(e.target.value))} /></label>
      </div>
      <div className="flex gap-2 mt-3"><button className={`btn text-xs ${model === 'slide' ? 'btn-u' : ''}`} onClick={() => setModel('slide')}>Parallel model (course): H·Tc + (1−H)·Tm</button><button className={`btn text-xs ${model === 'seq' ? 'btn-u' : ''}`} onClick={() => setModel('seq')}>Sequential model: Tc + (1−H)·Tm</button></div>
      <div className="formula mt-3">EAT = {model === 'slide' ? `${h.toFixed(2)} × ${tc} + ${(1 - h).toFixed(2)} × ${tm}` : `${tc} + ${(1 - h).toFixed(2)} × ${tm}`} = <b>{eat.toFixed(2)} ns</b></div>
      <div className="flex gap-1 mt-3 flex-wrap">
        <button className="btn text-xs" onClick={() => { setH(0.99); setTc(10); setTm(100); setModel('slide') }}>L12 example (99%, 10 ns, 100 ns → 10.9 ns)</button>
        <button className="btn text-xs" onClick={() => { setH(0.9); setTc(1); setTm(110); setModel('slide') }}>L12 "your turn" (90%, 1, 110 → 11.9 ns)</button>
        <button className="btn text-xs" onClick={() => { setH(0.625); setTc(10); setTm(100); setModel('slide') }}>1250 of 2000 hits = 62.5%</button>
      </div>
      <p className="text-xs muted mt-2">Hit rate = hits / total accesses; miss rate = 1 − hit rate. Note: the L12 slide prints 11 ns for the "your turn" exercise, but 0.9 × 1 + 0.1 × 110 = 11.9 ns.</p>
    </Panel>
  )
}

/* ================= Address splitter ================= */
export function AddressSplitter({ initial }: { initial?: { bits?: number; block?: number; size?: number; ways?: number } }) {
  const [bits, setBits] = useState(initial?.bits ?? 12)
  const [block, setBlock] = useState(initial?.block ?? 4)
  const [size, setSize] = useState(initial?.size ?? 32)
  const [ways, setWays] = useState(initial?.ways ?? 1)
  const [addr, setAddr] = useState('0F7')
  const blocks = size / block
  const w = Math.min(ways, blocks)
  const g = geometry({ addressBits: bits, blockSize: block, cacheSize: size, ways: w })
  const a = parseInt(addr, 16) || 0
  const sp = splitAddress(a & ((1 << bits) - 1), g)
  const pow = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096]
  const Sel = ({ label, v, set, opts }: { label: string; v: number; set: (n: number) => void; opts: number[] }) => (
    <label className="text-sm grid gap-1">{label}<select className="input" value={v} onChange={(e) => set(Number(e.target.value))}>{opts.map((o) => <option key={o}>{o}</option>)}</select></label>
  )
  return (
    <Panel>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <Sel label="address bits" v={bits} set={setBits} opts={[4, 5, 6, 8, 10, 12, 14, 16, 32]} />
        <Sel label="block size (B)" v={block} set={setBlock} opts={pow.slice(0, 8)} />
        <Sel label="cache size (B)" v={size} set={setSize} opts={pow.filter((p) => p >= block)} />
        <Sel label="ways (N)" v={w} set={setWays} opts={pow.filter((p) => p <= blocks)} />
        <label className="text-sm grid gap-1">address (hex)<input className="input" value={addr} onChange={(e) => setAddr(e.target.value.replace(/[^0-9a-f]/gi, ''))} /></label>
      </div>
      <div className="flex gap-1 flex-wrap mt-2">
        {[['L12 your turn: 14-bit, 16 blocks, 8B', 14, 8, 128, 1], ['Deck 10: 12-bit, 32B, 4B', 12, 4, 32, 1], ['Deck 11: 2-way, 16B, 2B', 8, 2, 16, 2], ['fully associative', 8, 1, 4, 4]].map(([l, b, bl, s, wy]) => <button key={l as string} className="btn text-xs" onClick={() => { setBits(b as number); setBlock(bl as number); setSize(s as number); setWays(wy as number) }}>{l}</button>)}
      </div>
      <div className="mt-5 flex flex-wrap gap-[3px] mono">
        {[...toBin(sp.tag, g.tagBits)].map((b, i) => <span key={'t' + i} className="w-6 h-9 grid place-items-center rounded font-bold" style={{ background: `color-mix(in oklab, ${TAG} 35%, transparent)`, border: `1px solid ${TAG}` }}>{b}</span>)}
        {[...toBin(sp.index, g.indexBits)].map((b, i) => <span key={'i' + i} className="w-6 h-9 grid place-items-center rounded font-bold" style={{ background: `color-mix(in oklab, ${IDX} 35%, transparent)`, border: `1px solid ${IDX}` }}>{b}</span>)}
        {[...toBin(sp.offset, g.offsetBits)].map((b, i) => <span key={'o' + i} className="w-6 h-9 grid place-items-center rounded font-bold" style={{ background: `color-mix(in oklab, ${OFF} 35%, transparent)`, border: `1px solid ${OFF}` }}>{b}</span>)}
      </div>
      <div className="flex flex-wrap gap-4 mt-2 text-sm">
        <span style={{ color: TAG }}>■ tag {g.tagBits} bits = {sp.tag}</span>
        {g.indexBits > 0 && <span style={{ color: IDX }}>■ {g.kind === 'direct' ? 'line' : 'set'} index {g.indexBits} bits = {sp.index}</span>}
        <span style={{ color: OFF }}>■ offset {g.offsetBits} bits = {sp.offset}</span>
      </div>
      <div className="formula mt-4 text-sm grid gap-1">
        <div>blocks in cache = cache size / block size = {size} / {block} = {blocks}</div>
        <div>sets = blocks / ways = {blocks} / {w} = {g.sets} ({g.kind === 'direct' ? 'direct mapped' : g.kind === 'fully' ? 'fully associative: one set' : `${w}-way set associative`})</div>
        <div>offset = log₂({block}) = {g.offsetBits} · index = log₂({g.sets}) = {g.indexBits} · tag = {bits} − {g.indexBits} − {g.offsetBits} = {g.tagBits}</div>
        <div>memory block number = address / block size = {Math.floor(a / block)} → {g.kind === 'fully' ? 'may go in any line' : `goes to ${g.kind === 'direct' ? 'line' : 'set'} ${Math.floor(a / block)} mod ${g.sets} = ${sp.index}`}</div>
      </div>
    </Panel>
  )
}

/* ================= Organisation morph ================= */
export function OrgMorph() {
  const [ways, setWays] = useState(1)
  const blocks = 8
  const sets = blocks / ways
  const memBlock = 13
  const target = memBlock % sets
  return (
    <Panel>
      <div className="flex gap-2 flex-wrap">{[[1, 'Direct mapped (1-way)'], [2, '2-way set associative'], [4, '4-way set associative'], [8, 'Fully associative']].map(([w, l]) => <button key={w} className={`btn ${ways === w ? 'btn-u' : ''}`} onClick={() => setWays(w as number)}>{l}</button>)}</div>
      <div className="grid md:grid-cols-[1fr_auto] gap-6 mt-4 items-center">
        <motion.div layout className="grid gap-2" style={{ gridTemplateColumns: `repeat(${ways}, minmax(0,1fr))` }}>
          {Array.from({ length: blocks }, (_, k) => {
            const set = Math.floor(k / ways)
            const ok = set === target
            return <motion.div layout key={k} transition={{ type: 'spring', stiffness: 200, damping: 22 }} className="h-10 rounded-lg grid place-items-center text-xs mono border" style={{ borderColor: ok ? 'var(--u)' : 'var(--line)', background: ok ? 'color-mix(in oklab,var(--u) 25%,transparent)' : 'var(--panel-solid)' }}>set {set} · way {k % ways}</motion.div>
          })}
        </motion.div>
        <div className="text-sm max-w-xs">
          <p>8 cache lines. Memory block <b className="mono">{memBlock}</b> may be placed in <b className="text-u">set {memBlock} mod {sets} = {target}</b>, i.e. in any of its {ways} highlighted line{ways > 1 ? 's' : ''}.</p>
          <p className="mt-2 muted text-xs">More ways → fewer conflict misses but more tag comparators (parallel compare) and a replacement policy is needed. Direct mapped needs no policy: there is only one choice.</p>
        </div>
      </div>
    </Panel>
  )
}

/* ================= Cache simulator (centrepiece) ================= */
export function CacheSimWidget({ preset: presetId }: { preset?: string }) {
  const [pid, setPid] = useState(presetId ?? 'deck13ex01')
  const p = CACHE_PRESETS.find((x) => x.id === pid) ?? CACHE_PRESETS[0]
  const [cfg, setCfg] = useState<CacheConfig>(p.cfg)
  const [radix, setRadix] = useState<10 | 16>(p.radix === 10 ? 10 : 16)
  const fmtAddr = (a: number, r = radix) => (p.radix === 2 && pid === p.id ? toBin(a, cfg.addressBits) : r === 16 ? a.toString(16).toUpperCase() : String(a))
  const traceText = (pp = p) => pp.trace.map((t) => `${t.op === 'W' ? 'W ' : ''}${pp.radix === 2 ? '0b' + toBin(t.addr, pp.cfg.addressBits) : pp.radix === 16 ? '0x' + t.addr.toString(16).toUpperCase() : t.addr}${t.data !== undefined ? '=' + t.data : ''}`).join(', ')
  const [text, setText] = useState(traceText())
  const [tc, setTc] = useState(1)
  const [tm, setTm] = useState(100)
  useEffect(() => { setCfg(p.cfg); setRadix(p.radix === 10 ? 10 : 16); setText(traceText(p)) }, [pid]) // eslint-disable-line react-hooks/exhaustive-deps
  let trace: Access[] = [], err = ''
  try { trace = parseTrace(text, radix) } catch (e) { err = (e as Error).message }
  const memory = useMemo(() => (p.memory && JSON.stringify(cfg) === JSON.stringify(p.cfg) ? new Map(p.memory) : undefined), [p, cfg])
  const g = geometry(cfg)
  const { frames } = useMemo(() => (err ? { frames: [] } : runTrace(cfg, trace, memory)), [cfg, text, radix, memory]) // eslint-disable-line react-hooks/exhaustive-deps
  const s = useStepper(frames.length + 1, { baseMs: 1300 })
  useEffect(() => s.reset(), [frames.length, pid]) // eslint-disable-line react-hooks/exhaustive-deps
  const f = s.step > 0 ? frames[s.step - 1] : null
  const empty = Array.from({ length: g.sets }, () => Array.from({ length: g.ways }, () => ({ valid: false, tag: 0, dirty: false, lru: 0, fifo: 0, blockAddr: 0, data: [] as (number | string | null)[] })))
  const sets = f ? f.sets : empty
  const hits = f?.hits ?? 0, misses = f?.misses ?? 0, total = hits + misses
  const hr = total ? hits / total : 0
  const set = (k: keyof CacheConfig, v: number | string) => setCfg((c) => ({ ...c, [k]: v }))
  const pow = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024]
  const blocks = cfg.cacheSize / cfg.blockSize
  const r = f?.result
  const ageBits = Math.max(1, Math.ceil(Math.log2(g.ways)))
  return (
    <div className="grid gap-4" style={{ ['--u' as string]: 'var(--u-T6)' }}>
      <Panel>
        <div className="flex flex-wrap gap-2 items-end">
          <label className="text-sm grid gap-1">Slide example<select className="input" value={pid} onChange={(e) => setPid(e.target.value)}>{CACHE_PRESETS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <span className="text-xs muted self-center">{p.source}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 mt-3">
          <label className="text-xs grid gap-1">address bits<input type="number" className="input" value={cfg.addressBits} min={3} max={32} onChange={(e) => set('addressBits', Number(e.target.value))} /></label>
          <label className="text-xs grid gap-1">block (B)<select className="input" value={cfg.blockSize} onChange={(e) => set('blockSize', Number(e.target.value))}>{pow.slice(0, 8).map((o) => <option key={o}>{o}</option>)}</select></label>
          <label className="text-xs grid gap-1">cache (B)<select className="input" value={cfg.cacheSize} onChange={(e) => set('cacheSize', Number(e.target.value))}>{pow.filter((o) => o >= cfg.blockSize).map((o) => <option key={o}>{o}</option>)}</select></label>
          <label className="text-xs grid gap-1">mapping<select className="input" value={cfg.ways >= blocks ? 'full' : cfg.ways} onChange={(e) => set('ways', e.target.value === 'full' ? blocks : Number(e.target.value))}>
            <option value={1}>direct mapped</option>{pow.slice(1).filter((o) => o < blocks).map((o) => <option key={o} value={o}>{o}-way set assoc.</option>)}<option value="full">fully associative</option></select></label>
          <label className="text-xs grid gap-1">replacement<select className="input" value={cfg.replacement ?? 'LRU'} onChange={(e) => set('replacement', e.target.value)} disabled={g.ways === 1}><option>LRU</option><option>FIFO</option><option value="RANDOM">Random</option></select></label>
          <label className="text-xs grid gap-1">write hit<select className="input" value={cfg.writeHit ?? 'back'} onChange={(e) => set('writeHit', e.target.value)}><option value="back">write-back</option><option value="through">write-through</option></select></label>
          <label className="text-xs grid gap-1">write miss<select className="input" value={cfg.writeMiss ?? 'allocate'} onChange={(e) => set('writeMiss', e.target.value)}><option value="allocate">write-allocate</option><option value="around">no-write-allocate</option></select></label>
          <label className="text-xs grid gap-1">trace radix<select className="input" value={radix} onChange={(e) => setRadix(Number(e.target.value) as 10 | 16)}><option value={16}>hex</option><option value={10}>decimal</option></select></label>
        </div>
        <label className="text-xs grid gap-1 mt-3">Access trace (prefix W for a store, e.g. <span className="mono">W 52=01</span>; 0x…/…h/0b… override the radix)
          <textarea className="input mono text-xs" rows={2} value={text} onChange={(e) => setText(e.target.value)} /></label>
        {err && <p className="text-sm mt-1" style={{ color: '#ff5470' }}>{err}</p>}
        {p.note && <p className="text-xs mt-2 rounded-lg p-2 bg-u-soft">📝 {p.note}</p>}
        <div className="flex flex-wrap gap-4 mt-3 text-xs mono">
          <span>{g.sets} set{g.sets > 1 ? 's' : ''} × {g.ways} way{g.ways > 1 ? 's' : ''}</span>
          <span style={{ color: TAG }}>tag {g.tagBits}</span><span style={{ color: IDX }}>index {g.indexBits}</span><span style={{ color: OFF }}>offset {g.offsetBits}</span>
          <span>expected on the slide: {p.expect.misses} misses, {p.expect.hits} hits</span>
        </div>
      </Panel>

      <div className="grid lg:grid-cols-[1fr_20rem] gap-4">
        <Panel>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs uppercase tracking-widest muted font-bold">Current access</span>
            {r ? <>
              <span className="mono font-bold">{r.access.op === 'W' ? 'STORE' : 'LOAD'} {fmtAddr(r.access.addr)}{r.access.data !== undefined ? ` ← ${r.access.data}` : ''}</span>
              <div className="flex gap-[2px] mono text-xs">
                {[...toBin(r.tag, g.tagBits)].map((b, i) => <span key={'t' + i} className="w-5 h-7 grid place-items-center rounded" style={{ background: `color-mix(in oklab, ${TAG} 35%, transparent)` }}>{b}</span>)}
                {[...toBin(r.index, g.indexBits)].map((b, i) => <span key={'i' + i} className="w-5 h-7 grid place-items-center rounded" style={{ background: `color-mix(in oklab, ${IDX} 35%, transparent)` }}>{b}</span>)}
                {[...toBin(r.offset, g.offsetBits)].map((b, i) => <span key={'o' + i} className="w-5 h-7 grid place-items-center rounded" style={{ background: `color-mix(in oklab, ${OFF} 35%, transparent)` }}>{b}</span>)}
              </div>
              <AnimatePresence mode="wait"><motion.span key={s.step} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="chip text-sm font-bold" style={{ background: r.hit ? '#3ddc84' : '#ff5470', color: '#05070d' }}>{r.hit ? 'HIT' : `MISS${r.missKind ? ' · ' + r.missKind : ''}`}</motion.span></AnimatePresence>
            </> : <span className="muted text-sm">Press play or → to run the trace.</span>}
          </div>
          {r && <p className="text-sm mt-2">{r.reason}</p>}
          <div className="overflow-x-auto scrollbar-thin mt-4">
            <table className="t mono text-xs">
              <thead><tr><th>set</th>{Array.from({ length: g.ways }, (_, w) => <th key={w} colSpan={1}>way {w}: V · {g.ways > 1 ? `${cfg.replacement === 'FIFO' ? 'FIFO' : 'LRU'} · ` : ''}D · tag · data</th>)}</tr></thead>
              <tbody>{sets.map((row, si) => (
                <tr key={si} style={{ background: r && r.index === si ? 'color-mix(in oklab,var(--u) 10%,transparent)' : undefined }}>
                  <td style={{ color: IDX }}>{g.indexBits ? toBin(si, g.indexBits) : '—'}</td>
                  {row.map((l, wi) => {
                    const cur = r && r.index === si && r.way === wi
                    return (
                      <td key={wi} className={cur ? (r.hit ? 'flash' : 'flash') : ''} style={{ outline: cur ? `2px solid ${r.hit ? '#3ddc84' : '#ff5470'}` : undefined, outlineOffset: -2 }}>
                        <span className={l.valid ? 'text-u' : 'muted'}>{l.valid ? 1 : 0}</span>
                        {g.ways > 1 && <span className="muted"> · {l.valid ? toBin(Math.min(cfg.replacement === 'FIFO' ? l.fifo : l.lru, 2 ** ageBits - 1), ageBits) : '–'}</span>}
                        <span style={{ color: l.dirty ? '#ffb020' : 'var(--muted)' }}> · {l.dirty ? 1 : 0}</span>
                        <span style={{ color: TAG }}> · {l.valid ? toBin(l.tag, g.tagBits) : '–'}</span>
                        <span className="muted"> · {l.valid ? (l.data.some((d) => d !== null) ? l.data.map((d) => d ?? '??').join(' ') : `M[${fmtAddr(l.blockAddr)}${cfg.blockSize > 1 ? '…' + fmtAddr(l.blockAddr + cfg.blockSize - 1) : ''}]`) : ''}</span>
                      </td>
                    )
                  })}
                </tr>))}</tbody>
            </table>
          </div>
          <div className="mt-3"><StepControls s={s} label="access" /></div>
        </Panel>
        <div className="grid gap-4 content-start">
          <Panel>
            <div className="grid grid-cols-3 gap-2 text-center mono">
              <div><div className="text-xs muted">hits</div><div className="text-2xl font-bold" style={{ color: '#3ddc84' }}>{hits}</div></div>
              <div><div className="text-xs muted">misses</div><div className="text-2xl font-bold" style={{ color: '#ff5470' }}>{misses}</div></div>
              <div><div className="text-xs muted">hit rate</div><div className="text-2xl font-bold text-u">{(hr * 100).toFixed(1)}%</div></div>
            </div>
            <div className="h-2 rounded-full mt-3 overflow-hidden" style={{ background: 'color-mix(in oklab,#ff5470 40%,transparent)' }}><motion.div className="h-full" style={{ background: '#3ddc84' }} animate={{ width: `${hr * 100}%` }} /></div>
            <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
              <label className="grid gap-1">cache time (ns)<input type="number" className="input" value={tc} onChange={(e) => setTc(Number(e.target.value))} /></label>
              <label className="grid gap-1">memory time (ns)<input type="number" className="input" value={tm} onChange={(e) => setTm(Number(e.target.value))} /></label>
            </div>
            <div className="formula mt-3 text-xs">EAT = H·Tc + (1−H)·Tm = {hr.toFixed(3)}×{tc} + {(1 - hr).toFixed(3)}×{tm} = <b>{(hr * tc + (1 - hr) * tm).toFixed(2)} ns</b></div>
          </Panel>
          <Panel>
            <div className="text-xs uppercase tracking-widest muted font-bold mb-2">History</div>
            <div className="grid gap-1 mono text-xs max-h-64 overflow-y-auto scrollbar-thin">
              {frames.slice(0, s.step).map((fr, k) => (
                <div key={k} className="flex gap-2"><span className="muted w-5">{k + 1}</span><span className="w-20">{fr.result.access.op} {fmtAddr(fr.result.access.addr)}</span>
                  <span style={{ color: fr.result.hit ? '#3ddc84' : '#ff5470' }}>{fr.result.hit ? 'hit' : 'miss'}</span>
                  <span className="muted truncate">{fr.result.writeBack ? 'write-back ' : ''}{fr.result.memWrite ? 'mem write' : ''}{fr.result.evicted ? ` evict` : ''}</span></div>))}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}

/* ================= Write policies ================= */
export function WritePolicy() {
  const [hitP, setHitP] = useState<'through' | 'back'>('back')
  const [missP, setMissP] = useState<'allocate' | 'around'>('allocate')
  const steps = useMemo(() => {
    const out: { t: string; cache: string; mem: string; bus: boolean }[] = []
    let cache = 'empty', mem = 'X = 5', dirty = false
    out.push({ t: 'Start: X = 5 in memory, not cached', cache, mem, bus: false })
    if (missP === 'allocate') { cache = 'X = 5'; out.push({ t: 'STORE X ← 7 misses: write-allocate loads the block into the cache first', cache, mem, bus: true }) }
    else { mem = 'X = 7'; out.push({ t: 'STORE X ← 7 misses: no-write-allocate writes straight to memory, cache untouched', cache, mem, bus: true }) }
    if (missP === 'allocate') {
      if (hitP === 'through') { cache = 'X = 7'; mem = 'X = 7'; out.push({ t: '…then the write hits: write-through updates cache AND memory', cache, mem, bus: true }) }
      else { cache = 'X = 7 (dirty)'; dirty = true; out.push({ t: '…then the write hits: write-back updates only the cache and sets the dirty bit', cache, mem, bus: false }) }
    }
    const before = cache
    if (cache !== 'empty') {
      if (hitP === 'through') { cache = 'X = 9'; mem = 'X = 9'; out.push({ t: 'STORE X ← 9 hits: write-through, memory written again (bus traffic every store)', cache, mem, bus: true }) }
      else { cache = 'X = 9 (dirty)'; dirty = true; out.push({ t: 'STORE X ← 9 hits: only the cache changes; memory is stale', cache, mem, bus: false }) }
    } else { mem = 'X = 9'; out.push({ t: 'STORE X ← 9 misses again (never allocated): memory written', cache, mem, bus: true }) }
    void before
    if (dirty) { mem = 'X = 9'; cache = 'Y (new block)'; out.push({ t: 'Block evicted by Y: dirty bit = 1, so it is written back to memory now', cache, mem, bus: true }) }
    else if (cache !== 'empty') { cache = 'Y (new block)'; out.push({ t: 'Block evicted by Y: clean (memory already up to date), simply discarded', cache, mem, bus: false }) }
    return out
  }, [hitP, missP])
  const s = useStepper(steps.length, { baseMs: 1500 })
  const f = steps[Math.min(s.step, steps.length - 1)]
  return (
    <Panel>
      <div className="flex flex-wrap gap-4">
        <div className="flex gap-1"><span className="text-xs self-center muted mr-1">on write hit</span><button className={`btn text-xs ${hitP === 'through' ? 'btn-u' : ''}`} onClick={() => { setHitP('through'); s.reset() }}>write-through</button><button className={`btn text-xs ${hitP === 'back' ? 'btn-u' : ''}`} onClick={() => { setHitP('back'); s.reset() }}>write-back</button></div>
        <div className="flex gap-1"><span className="text-xs self-center muted mr-1">on write miss</span><button className={`btn text-xs ${missP === 'allocate' ? 'btn-u' : ''}`} onClick={() => { setMissP('allocate'); s.reset() }}>write-allocate</button><button className={`btn text-xs ${missP === 'around' ? 'btn-u' : ''}`} onClick={() => { setMissP('around'); s.reset() }}>no-write-allocate</button></div>
      </div>
      <div className="grid grid-cols-[1fr_6rem_1fr] items-center gap-2 mt-5">
        <div className="rounded-xl p-4 text-center border border-u"><div className="text-xs muted">CPU cache</div><div className="mono font-bold mt-1">{f.cache}</div></div>
        <svg viewBox="0 0 100 30" className="w-full"><path d="M0 15 H100" stroke={f.bus ? 'var(--u)' : 'var(--line)'} strokeWidth="5" className={f.bus ? 'dash-flow' : ''} /><text x="50" y="10" textAnchor="middle" fontSize="8" fill="var(--muted)">{f.bus ? 'bus busy' : 'bus idle'}</text></svg>
        <div className="rounded-xl p-4 text-center border line"><div className="text-xs muted">Main memory</div><div className="mono font-bold mt-1">{f.mem}</div></div>
      </div>
      <p className="mt-4 text-sm">{f.t}</p>
      <div className="mt-3"><StepControls s={s} /></div>
      <p className="text-xs muted mt-2">Usual pairings: write-back + write-allocate, write-through + no-write-allocate.</p>
    </Panel>
  )
}

/* ================= I/O methods ================= */
export function IOMethods() {
  const s = useStepper(12, { baseMs: 700 })
  const t = s.step
  const lanes = [
    { k: 'Programmed I/O', d: 'CPU issues the command, then loops checking the status register until the device is ready.', busy: (i: number) => i < 10, note: 'CPU busy-waits the whole time' },
    { k: 'Interrupt-driven I/O', d: 'CPU issues the command and does other work; the module interrupts when ready; CPU transfers each word.', busy: (i: number) => i === 0 || i === 5 || i === 10, note: 'CPU free between interrupts, but still moves every word' },
    { k: 'DMA', d: 'CPU tells the DMA module: read/write, device, start address, count. DMA moves the whole block, then interrupts once.', busy: (i: number) => i === 0 || i === 11, note: 'CPU only involved at start and end (cycle stealing)' },
  ]
  return (
    <Panel>
      <div className="grid gap-4">
        {lanes.map((l) => (
          <div key={l.k}>
            <div className="flex justify-between text-sm"><b>{l.k}</b><span className="muted text-xs">{l.note}</span></div>
            <div className="flex gap-[3px] mt-1">{Array.from({ length: 12 }, (_, i) => (
              <motion.div key={i} animate={{ opacity: i < t ? 1 : 0.12 }} className="h-7 flex-1 rounded grid place-items-center text-[0.6rem]" style={{ background: l.busy(i) ? 'color-mix(in oklab,#ff5470 45%,transparent)' : 'color-mix(in oklab,#3ddc84 30%,transparent)' }}>{l.busy(i) ? 'I/O' : 'work'}</motion.div>))}</div>
            <p className="text-xs muted mt-1">{l.d}</p>
          </div>
        ))}
      </div>
      <div className="mt-3"><StepControls s={s} label="time" /></div>
      <div className="flex gap-4 text-xs mt-2"><span><span className="inline-block w-3 h-3 rounded mr-1" style={{ background: 'color-mix(in oklab,#ff5470 45%,transparent)' }} />CPU tied up with I/O</span><span><span className="inline-block w-3 h-3 rounded mr-1" style={{ background: 'color-mix(in oklab,#3ddc84 30%,transparent)' }} />CPU free for useful work</span></div>
    </Panel>
  )
}

/* ================= Interrupt walkthrough ================= */
export function InterruptWalk() {
  const [IF, setIF] = useState(1)
  const [nmi, setNmi] = useState(false)
  const steps = nmi ? [
    'A power-failure / memory-parity event raises the NMI pin.',
    'NMI cannot be masked: the IF flag is ignored (IF = ' + IF + ').',
    'CPU finishes the current instruction.',
    'PUSH FLAGS, clear IF and TF, PUSH CS, PUSH IP.',
    'Type 2 is fixed for NMI: fetch the vector from IVT address 2 × 4 = 0008h.',
    'Run the NMI service routine.',
    'IRET pops IP, CS, FLAGS and the program resumes.',
  ] : [
    'Keyboard controller raises INTR on the PIC → CPU.',
    IF ? 'IF = 1 (after STI): maskable interrupts are accepted.' : 'IF = 0 (after CLI): the request is ignored until STI sets IF again.',
    ...(IF ? [
      'CPU finishes the current instruction, then sends INTA (interrupt acknowledge).',
      'The PIC answers INTA by putting the type number (e.g. 09h) on the data bus.',
      'PUSH FLAGS, clear IF and TF, PUSH CS, PUSH IP (return address saved on the stack).',
      'Vector address = type × 4 = 09h × 4 = 0024h. Load IP and CS from the IVT.',
      'The ISR runs (it may PUSH/POP registers it uses).',
      'IRET pops IP, CS and FLAGS: the interrupted program continues exactly where it stopped.',
    ] : []),
  ]
  const s = useStepper(steps.length, { baseMs: 1600 })
  useEffect(() => s.reset(), [IF, nmi]) // eslint-disable-line react-hooks/exhaustive-deps
  const stack = s.step >= (nmi ? 3 : 4) && (IF || nmi) && s.step < steps.length - 1 ? ['FLAGS', 'CS', 'IP'] : []
  return (
    <Panel>
      <div className="flex flex-wrap gap-2">
        <button className={`btn ${!nmi ? 'btn-u' : ''}`} onClick={() => setNmi(false)}>Maskable (INTR)</button>
        <button className={`btn ${nmi ? 'btn-u' : ''}`} onClick={() => setNmi(true)}>Non-maskable (NMI)</button>
        <span className="w-px bg-[var(--line)] mx-1" />
        <button className="btn mono" onClick={() => setIF(1)} disabled={IF === 1}>STI</button>
        <button className="btn mono" onClick={() => setIF(0)} disabled={IF === 0}>CLI</button>
        <span className="chip mono self-center" style={{ background: IF ? 'var(--u)' : 'var(--panel-solid)', color: IF ? '#05070d' : 'var(--muted)' }}>IF = {IF}</span>
      </div>
      <div className="grid md:grid-cols-[1fr_12rem] gap-4 mt-4">
        <ol className="grid gap-2">{steps.map((t, i) => (
          <motion.li key={nmi + '' + IF + i} animate={{ opacity: i <= s.step ? 1 : 0.2, x: i === s.step ? 6 : 0 }} className={`rounded-lg p-2 text-sm border ${i === s.step ? 'border-u bg-u-soft' : 'line'}`}><b className="mono mr-2">{i + 1}</b>{t}</motion.li>))}</ol>
        <div>
          <div className="text-xs uppercase tracking-widest muted font-bold mb-1">Stack</div>
          <div className="grid gap-1 min-h-[7rem] content-end rounded-lg p-2 border line">
            <AnimatePresence>{stack.map((x) => <motion.div key={x} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="mono text-xs rounded p-1 text-center bg-u-soft">{x}</motion.div>)}</AnimatePresence>
            {!stack.length && <span className="text-xs muted text-center">empty</span>}
          </div>
        </div>
      </div>
      <div className="mt-3"><StepControls s={s} /></div>
    </Panel>
  )
}

export function IVT() {
  const types = [
    { n: 0, k: 'Divide error', d: 'DIV/IDIV result too big or divisor 0' },
    { n: 1, k: 'Single step', d: 'TF = 1: trap after every instruction (debuggers)' },
    { n: 2, k: 'NMI', d: 'non-maskable hardware interrupt' },
    { n: 3, k: 'Breakpoint', d: 'one-byte INT 3 (CCh) inserted by debuggers' },
    { n: 4, k: 'Overflow', d: 'INTO when OF = 1' },
    { n: 5, k: '…', d: 'types 5–31 reserved by Intel' },
    { n: 32, k: 'User / hardware', d: 'types 32–255 available (e.g. 21h DOS, 10h BIOS video)' },
  ]
  const [sel, setSel] = useState(0)
  const t = types[sel]
  return (
    <Panel>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="grid gap-1">
          {types.map((x, i) => (
            <button key={x.n} onClick={() => setSel(i)} className={`flex items-center gap-2 rounded-lg px-2 py-1 text-left text-sm border ${i === sel ? 'border-u bg-u-soft' : 'line'}`}>
              <span className="mono w-28 muted">{(x.n * 4).toString(16).toUpperCase().padStart(4, '0')}h–{(x.n * 4 + 3).toString(16).toUpperCase().padStart(4, '0')}h</span>
              <span className="mono font-bold w-14">type {x.n}</span><span>{x.k}</span>
            </button>
          ))}
        </div>
        <div>
          <h4 className="h-display text-lg text-u">INT {t.n} · {t.k}</h4>
          <p className="text-sm mt-1">{t.d}</p>
          <div className="formula mt-3 text-sm">vector address = type × 4 = {t.n} × 4 = {(t.n * 4).toString(16).toUpperCase()}h<br />bytes {(t.n * 4).toString(16).toUpperCase()}h–{(t.n * 4 + 1).toString(16).toUpperCase()}h → new IP<br />bytes {(t.n * 4 + 2).toString(16).toUpperCase()}h–{(t.n * 4 + 3).toString(16).toUpperCase()}h → new CS</div>
          <p className="text-xs muted mt-3">The IVT occupies the first 1 KB of memory (00000h–003FFh): 256 types × 4 bytes. Types 0–4 are the dedicated interrupts; you can trigger types 0, 3 and 4 in the step debugger with DIV by zero, INT 3 and INTO.</p>
        </div>
      </div>
    </Panel>
  )
}
