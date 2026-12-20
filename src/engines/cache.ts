/**
 * Pure cache simulator (no DOM). Matches the conventions of the course slides:
 *  - address = tag | set index | block offset
 *  - LRU uses per-line age counters exactly like deck 11 ("accessed block -> 0,
 *    increment the others"; evict the line with the largest value)
 *  - hit/miss counting includes stores (deck 13 counts store misses as misses)
 *  - EAT = H * Tcache + (1 - H) * Tmemory (L12)
 */
export type Replacement = 'LRU' | 'FIFO' | 'RANDOM'
export type WriteHit = 'through' | 'back'
export type WriteMiss = 'allocate' | 'around'

export interface CacheConfig {
  addressBits: number
  blockSize: number // bytes per block (power of 2)
  cacheSize: number // data bytes (power of 2)
  ways: number // 1 = direct mapped, blocks = fully associative
  replacement?: Replacement
  writeHit?: WriteHit
  writeMiss?: WriteMiss
  seed?: number
}

export interface Geometry {
  blocks: number; sets: number; ways: number
  offsetBits: number; indexBits: number; tagBits: number
  kind: 'direct' | 'set' | 'fully'
}

export interface Line {
  valid: boolean
  tag: number
  dirty: boolean
  lru: number // age: 0 = most recently used
  fifo: number // insertion order
  blockAddr: number // first byte address of the cached block
  data: (number | string | null)[]
}

export interface Access { op: 'R' | 'W'; addr: number; data?: number | string }

export interface AccessResult {
  access: Access
  tag: number; index: number; offset: number
  hit: boolean
  way: number // line written/read in the set, -1 for write-around miss
  evicted?: { tag: number; blockAddr: number; dirty: boolean }
  writeBack: boolean // dirty block written to memory on eviction
  memWrite: boolean // memory written for this store (write-through / write-around)
  allocated: boolean // block brought into cache
  missKind?: 'compulsory' | 'conflict' | 'capacity'
  reason: string
}

const log2 = (n: number) => {
  const l = Math.log2(n)
  if (!Number.isInteger(l)) throw new Error(`${n} is not a power of two`)
  return l
}

export function geometry(c: CacheConfig): Geometry {
  const blocks = c.cacheSize / c.blockSize
  const ways = Math.min(c.ways, blocks)
  const sets = blocks / ways
  const offsetBits = log2(c.blockSize)
  const indexBits = log2(sets)
  const tagBits = c.addressBits - indexBits - offsetBits
  if (tagBits < 0) throw new Error('Cache is larger than the address space')
  return { blocks, sets, ways, offsetBits, indexBits, tagBits, kind: ways === 1 ? 'direct' : sets === 1 ? 'fully' : 'set' }
}

export function splitAddress(addr: number, g: Geometry) {
  const offset = addr & ((1 << g.offsetBits) - 1)
  const index = (addr >>> g.offsetBits) & ((1 << g.indexBits) - 1)
  const tag = addr >>> (g.offsetBits + g.indexBits)
  return { tag, index, offset }
}

export const toBin = (v: number, bits: number) => (bits <= 0 ? '' : v.toString(2).padStart(bits, '0'))

export class CacheSim {
  readonly cfg: Required<CacheConfig>
  readonly g: Geometry
  sets: Line[][]
  memory: Map<number, number | string>
  hits = 0
  misses = 0
  memReads = 0
  memWrites = 0
  history: AccessResult[] = []
  private clock = 0
  private seen = new Set<number>()
  private rng: number
  /** shadow fully-associative LRU cache, used to classify conflict vs capacity misses */
  private shadow: number[] = []

  constructor(cfg: CacheConfig, memory?: Map<number, number | string>) {
    this.cfg = { replacement: 'LRU', writeHit: 'back', writeMiss: 'allocate', seed: 7, ...cfg }
    this.g = geometry(this.cfg)
    this.rng = this.cfg.seed
    this.memory = new Map(memory ?? [])
    this.sets = Array.from({ length: this.g.sets }, () =>
      Array.from({ length: this.g.ways }, () => ({ valid: false, tag: 0, dirty: false, lru: 0, fifo: 0, blockAddr: 0, data: [] })))
  }

  private rand() { this.rng = (this.rng * 1103515245 + 12345) & 0x7fffffff; return this.rng }
  private blockOf(addr: number) { return addr - (addr % this.cfg.blockSize) }
  private readBlock(base: number) {
    return Array.from({ length: this.cfg.blockSize }, (_, i) => this.memory.get(base + i) ?? null)
  }
  private writeBlockToMemory(line: Line) {
    line.data.forEach((v, i) => { if (v !== null) this.memory.set(line.blockAddr + i, v) })
  }
  private touch(set: Line[], way: number) {
    const old = set[way].lru
    set.forEach((l, i) => { if (i !== way && l.valid && l.lru < old) l.lru++ })
    set[way].lru = 0
  }

  private classify(addr: number): AccessResult['missKind'] {
    const blk = Math.floor(addr / this.cfg.blockSize)
    if (!this.seen.has(blk)) return 'compulsory'
    return this.shadow.includes(blk) ? 'conflict' : 'capacity'
  }
  private updateShadow(addr: number) {
    const blk = Math.floor(addr / this.cfg.blockSize)
    this.shadow = [blk, ...this.shadow.filter((b) => b !== blk)].slice(0, this.g.blocks)
    this.seen.add(blk)
  }

  access(a: Access): AccessResult {
    this.clock++
    const { tag, index, offset } = splitAddress(a.addr, this.g)
    const set = this.sets[index]
    const hitWay = set.findIndex((l) => l.valid && l.tag === tag)
    const res: AccessResult = { access: a, tag, index, offset, hit: hitWay >= 0, way: hitWay, writeBack: false, memWrite: false, allocated: false, reason: '' }
    const setName = this.g.kind === 'fully' ? 'the only set' : `set ${toBin(index, this.g.indexBits) || '0'}`

    if (hitWay >= 0) {
      this.hits++
      const line = set[hitWay]
      if (this.cfg.replacement === 'LRU') this.touch(set, hitWay)
      res.reason = `Tag ${toBin(tag, this.g.tagBits)} matches a valid line in ${setName} → HIT.`
      if (a.op === 'W') {
        line.data[offset] = a.data ?? line.data[offset]
        if (this.cfg.writeHit === 'through') {
          this.memory.set(a.addr, a.data ?? 0); this.memWrites++; res.memWrite = true
          res.reason += ' Write-through: cache AND memory updated.'
        } else { line.dirty = true; res.reason += ' Write-back: only the cache is updated, dirty bit = 1.' }
      }
      this.updateShadow(a.addr)
      this.history.push(res)
      return res
    }

    this.misses++
    res.missKind = this.classify(a.addr)
    const emptyWay = set.findIndex((l) => !l.valid)
    const why = !set.some((l) => l.valid) ? 'valid bit = 0' : emptyWay < 0 ? 'set is full, tags differ' : 'tag mismatch'
    res.reason = `No valid line in ${setName} holds tag ${toBin(tag, this.g.tagBits)} (${why}) → MISS (${res.missKind}).`

    if (a.op === 'W' && this.cfg.writeMiss === 'around') {
      this.memory.set(a.addr, a.data ?? 0); this.memWrites++; res.memWrite = true
      res.reason += ' Write-around (no-allocate): memory updated, block NOT brought into cache.'
      this.updateShadow(a.addr)
      this.history.push(res)
      return res
    }

    let way = emptyWay
    if (way < 0) {
      if (this.cfg.replacement === 'LRU') way = set.reduce((best, l, i) => (l.lru > set[best].lru ? i : best), 0)
      else if (this.cfg.replacement === 'FIFO') way = set.reduce((best, l, i) => (l.fifo < set[best].fifo ? i : best), 0)
      else way = this.rand() % set.length
      const victim = set[way]
      res.evicted = { tag: victim.tag, blockAddr: victim.blockAddr, dirty: victim.dirty }
      if (victim.dirty) { this.writeBlockToMemory(victim); this.memWrites++; res.writeBack = true }
      res.reason += ` Evict ${this.cfg.replacement} victim (tag ${toBin(victim.tag, this.g.tagBits)})${victim.dirty ? ', it is dirty so it is written back to memory first' : ''}.`
    }
    const line = set[way]
    const base = this.blockOf(a.addr)
    line.valid = true; line.tag = tag; line.dirty = false; line.lru = Number.MAX_SAFE_INTEGER; line.blockAddr = base; line.fifo = this.clock
    line.data = this.readBlock(base)
    this.memReads++
    res.allocated = true
    res.way = way
    if (this.cfg.replacement === 'LRU') this.touch(set, way)
    res.reason += ` Block ${base}–${base + this.cfg.blockSize - 1} loaded into way ${way}.`
    if (a.op === 'W') {
      line.data[offset] = a.data ?? 0
      if (this.cfg.writeHit === 'through') { this.memory.set(a.addr, a.data ?? 0); this.memWrites++; res.memWrite = true; res.reason += ' Write-allocate + write-through: cache and memory written.' }
      else { line.dirty = true; res.reason += ' Write-allocate: block brought in, then written in cache; dirty = 1.' }
    }
    this.updateShadow(a.addr)
    this.history.push(res)
    return res
  }

  get total() { return this.hits + this.misses }
  get hitRate() { return this.total ? this.hits / this.total : 0 }
  eat(hitTime: number, memTime: number) { return this.hitRate * hitTime + (1 - this.hitRate) * memTime }

  /** Deep copy of the line state for step-by-step replays. */
  snapshot() { return this.sets.map((s) => s.map((l) => ({ ...l, data: [...l.data] }))) }
}

/** Run a whole trace and return the per-step snapshots (for animations). */
export function runTrace(cfg: CacheConfig, trace: Access[], memory?: Map<number, number | string>) {
  const sim = new CacheSim(cfg, memory)
  const frames = trace.map((a) => {
    const r = sim.access(a)
    return { result: r, sets: sim.snapshot(), hits: sim.hits, misses: sim.misses, memory: new Map(sim.memory) }
  })
  return { sim, frames }
}

/** Parse "0x14, FF0h, 28, R 0x0C, W A4=68" style traces. Numbers default to `radix`. */
export function parseTrace(text: string, radix: 10 | 16 = 16): Access[] {
  return text.split(/[,\n;]+/).map((tok) => tok.trim()).filter(Boolean).map((tok) => {
    let op: 'R' | 'W' = 'R'
    let t = tok
    const m = /^(LD|ST|R|W|L|S)\s+(.*)$/i.exec(t)
    if (m) { op = /^(ST|W|S)$/i.test(m[1]) ? 'W' : 'R'; t = m[2] }
    let data: number | string | undefined
    const eq = t.split('=')
    if (eq.length === 2) { t = eq[0].trim(); data = eq[1].trim() }
    return { op, addr: parseNum(t, radix), data }
  })
}
export function parseNum(t: string, radix: 10 | 16 = 16): number {
  const s = t.trim().toLowerCase()
  if (s.startsWith('0x')) return parseInt(s.slice(2), 16)
  if (s.endsWith('h')) return parseInt(s.slice(0, -1), 16)
  if (s.startsWith('0b')) return parseInt(s.slice(2), 2)
  if (s.endsWith('b') && /^[01]+b$/.test(s)) return parseInt(s.slice(0, -1), 2)
  if (s.endsWith('d')) return parseInt(s.slice(0, -1), 10)
  const v = parseInt(s, radix)
  if (Number.isNaN(v)) throw new Error(`Bad address "${t}"`)
  return v
}

/** Presets: the exact traces from the slides. */
export interface CachePreset { id: string; name: string; source: string; cfg: CacheConfig; trace: Access[]; memory?: [number, number | string][]; expect: { hits: number; misses: number }; note?: string; radix: 10 | 16 | 2 }
const R = (addr: number): Access => ({ op: 'R', addr })
const W = (addr: number, data?: number | string): Access => ({ op: 'W', addr, data })

const ex01Mem: [number, number | string][] = []
const ex01Rows: [number, string[]][] = [[8, ['aa', 'aa', 'aa', 'aa']], [12, ['bb', 'bb', 'bb', 'bb']], [16, ['cc', 'cc', 'cc', 'cc']], [20, ['dd', 'dd', 'dd', 'dd']], [24, ['ab', 'ab', 'ab', 'ab']], [28, ['ff', 'ff', 'ff', 'ff']], [32, ['84', '84', '84', '84']], [36, ['12', '34', '56', '78']], [40, ['87', '65', '43', '21']], [44, ['09', '09', '90', '90']], [48, ['ee', 'ee', 'ee', 'ee']], [52, ['97', '85', '64', '87']], [56, ['1b', '1b', '1b', '1b']], [60, ['00', '00', '00', '00']], [64, ['0f', '0f', '0f', '0f']]]
ex01Rows.forEach(([a, bytes]) => bytes.forEach((b, i) => ex01Mem.push([a + i, b])))

const ex02Mem: [number, number | string][] = [[0b00001000, 435], [0b00001100, 9], [0b00010000, 47], [0b00010100, 13], [0b00011000, 7586], [0b00011100, 86], [0b00100000, 43], [0b00100100, 48], [0b00101000, 673], [0b00101100, 4], [0b00110000, 972], [0b00110100, 1003]]
const ex03Mem: [number, number | string][] = [[20, 7], [21, 3], [22, 27], [23, 32], [24, 101], [25, 78], [26, 59], [27, 24], [28, 56], [29, 87], [30, 36], [31, 98]]

export const CACHE_PRESETS: CachePreset[] = [
  { id: 'deck10', name: 'Deck 10 · direct mapped trace', source: 'Cache 10 Basics, Example 01 (b=4B, C=32B, N=1, 12-bit addresses)', radix: 16,
    cfg: { addressBits: 12, blockSize: 4, cacheSize: 32, ways: 1 }, trace: [0x014, 0xff0, 0x0f7, 0xc03, 0x0f3].map(R), expect: { hits: 0, misses: 5 },
    note: 'The slide marks 0x0F3 as a hit in set 101, but 0x0F3 = 0000111|100|11 indexes set 100 (which holds 0xFF0, tag 1111111), so it is really a miss. Replace it with 0x0F4 (same block as 0x0F7) to get the hit the slide intended.' },
  { id: 'l12sim', name: 'L12 · direct-mapped simulation', source: 'L12 "Direct-Mapped Cache Simulation" (M=16, B=2, S=4, E=1)', radix: 10,
    cfg: { addressBits: 4, blockSize: 2, cacheSize: 8, ways: 1 }, trace: [0, 1, 7, 8, 0].map(R), expect: { hits: 1, misses: 4 } },
  { id: 'deck11ex02', name: 'Deck 11 Example 02 · 2-way LRU', source: 'Cache 11 Associative, Example 02 (b=2B, C=16B, N=2, 8-bit)', radix: 16,
    cfg: { addressBits: 8, blockSize: 2, cacheSize: 16, ways: 2, replacement: 'LRU' }, trace: [0xff, 0x96, 0x1e, 0x97, 0x07].map(R), expect: { hits: 1, misses: 4 } },
  { id: 'deck11ex03', name: 'Deck 11 Example 03 · fully associative LRU', source: 'Cache 11 Associative, Example 03 (b=1B, single set with 4 ways, 8-bit)', radix: 16,
    cfg: { addressBits: 8, blockSize: 1, cacheSize: 4, ways: 4, replacement: 'LRU' }, trace: [0x06, 0xef, 0xb2, 0x06, 0x59, 0x59].map(R), expect: { hits: 2, misses: 4 },
    note: 'The last slide frame labels the address 0x59 but shows bits 0010 0011 (0x23). Change the last address to 23 to see 0xEF (LRU = 11) evicted.' },
  { id: 'deck13ex01', name: 'Deck 13 Example 01 · 2-way, write-back + write-allocate', source: 'Cache 13 Examples, Example 01 (b=4B, C=16B, 2-way, 8-bit, decimal addresses)', radix: 10,
    cfg: { addressBits: 8, blockSize: 4, cacheSize: 16, ways: 2, replacement: 'LRU', writeHit: 'back', writeMiss: 'allocate' },
    trace: [R(28), R(44), W(52, '01'), W(44, '02'), R(24), W(60, 'dd'), W(64, 'e0'), R(20), W(16, '11')], memory: ex01Mem, expect: { hits: 1, misses: 8 } },
  { id: 'deck13ex02', name: 'Deck 13 Example 02 · direct, write-through + no-allocate', source: 'Cache 13 Examples, Example 02 (4-byte blocks, 4 sets, 8-bit binary addresses)', radix: 2,
    cfg: { addressBits: 8, blockSize: 4, cacheSize: 16, ways: 1, writeHit: 'through', writeMiss: 'around' },
    trace: [R(0b00011100), R(0b00101000), W(0b00100100, 32), R(0b00010000), W(0b00110100, 642), R(0b00101000), R(0b00011100), W(0b00100100, 124), R(0b00100000), R(0b00101000)], memory: ex02Mem, expect: { hits: 3, misses: 7 } },
  { id: 'deck13ex03', name: 'Deck 13 Example 03 · 4-way, 5-bit addresses', source: 'Cache 13 Examples, Example 03 (4-way, b=2B, C=16B, 3 tag bits → 3+1+1 = 5 address bits)', radix: 10,
    cfg: { addressBits: 5, blockSize: 2, cacheSize: 16, ways: 4, replacement: 'LRU' }, trace: [24, 25, 26, 24, 21, 26, 24, 30, 27].map(R), memory: ex03Mem, expect: { hits: 5, misses: 4 } },
  { id: 'thrash', name: 'L12 · thrashing 1AB, 3AB, …', source: 'L12 "Disadvantages of Direct Mapped Cache" (14-bit addresses, 16 blocks of 8 bytes)', radix: 16,
    cfg: { addressBits: 14, blockSize: 8, cacheSize: 128, ways: 1 }, trace: [0x1ab, 0x3ab, 0x1ab, 0x3ab, 0x1ab, 0x3ab].map(R), expect: { hits: 0, misses: 6 },
    note: 'Switch to 2-way to see the thrashing disappear (2 misses, 4 hits).' },
]
