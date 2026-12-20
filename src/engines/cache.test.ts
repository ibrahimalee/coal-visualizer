import { describe, expect, it } from 'vitest'
import { CACHE_PRESETS, CacheSim, geometry, parseTrace, runTrace, splitAddress } from './cache'

const preset = (id: string) => CACHE_PRESETS.find((p) => p.id === id)!
const run = (id: string) => { const p = preset(id); return runTrace(p.cfg, p.trace, new Map(p.memory ?? [])) }

describe('geometry & address split (L12 "your turn")', () => {
  it('RAM 16 B, cache 8 B, block 4 B (Example 1): offset 2, index 1, tag 1', () => {
    expect(geometry({ addressBits: 4, blockSize: 4, cacheSize: 8, ways: 1 })).toMatchObject({ offsetBits: 2, indexBits: 1, tagBits: 1 })
  })
  it('RAM 2^14, 16 blocks of 8 B: offset 3, block 4, tag 7', () => {
    expect(geometry({ addressBits: 14, blockSize: 8, cacheSize: 128, ways: 1 })).toMatchObject({ offsetBits: 3, indexBits: 4, tagBits: 7 })
  })
  it('RAM 16 B, cache 8 B, block 2 B: 0x09 maps to block 0', () => {
    const g = geometry({ addressBits: 4, blockSize: 2, cacheSize: 8, ways: 1 })
    expect(g).toMatchObject({ offsetBits: 1, indexBits: 2, tagBits: 1 })
    expect(splitAddress(0x09, g).index).toBe(0)
  })
  it('16-bit address, 64 blocks of 8 B: 0x0404 maps to block 0', () => {
    const g = geometry({ addressBits: 16, blockSize: 8, cacheSize: 512, ways: 1 })
    expect(g).toMatchObject({ offsetBits: 3, indexBits: 6, tagBits: 7 })
    expect(splitAddress(0x0404, g)).toEqual({ tag: 0b0000010, index: 0, offset: 4 })
  })
  it('fully associative 2^14 / 16 blocks of 8: tag 11, word 3', () => {
    expect(geometry({ addressBits: 14, blockSize: 8, cacheSize: 128, ways: 16 })).toMatchObject({ offsetBits: 3, indexBits: 0, tagBits: 11, kind: 'fully' })
  })
  it('2-way set associative 2^14 / 16 blocks of 8: tag 8, set 3, word 3', () => {
    expect(geometry({ addressBits: 14, blockSize: 8, cacheSize: 128, ways: 2 })).toMatchObject({ offsetBits: 3, indexBits: 3, tagBits: 8, sets: 8 })
  })
})

describe('deck 10 direct-mapped trace', () => {
  it('0x014, 0xFF0, 0x0F7, 0xC03, 0x0F3 → 0x0F3 indexes set 100, so 5 misses (slide error)', () => {
    const { frames, sim } = run('deck10')
    expect(frames.map((f) => f.result.hit)).toEqual([false, false, false, false, false])
    expect(frames[4].result.index).toBe(0b100)
    expect(sim.misses).toBe(5); expect(sim.hits).toBe(0)
    const fixed = runTrace(preset('deck10').cfg, [0x014, 0xff0, 0x0f7, 0xc03, 0x0f4].map((addr) => ({ op: 'R' as const, addr })))
    expect(fixed.sim.hits).toBe(1); expect(fixed.sim.misses).toBe(4)
    // 0x0F7 replaces 0x014 in set 101 (tag 0000000 → 0000111)
    expect(frames[2].result.index).toBe(0b101)
    expect(frames[2].result.evicted?.tag).toBe(0)
    expect(frames[2].result.tag).toBe(0b0000111)
    expect(frames[3].result.index).toBe(0b000)
    expect(frames[3].result.tag).toBe(0b1100000)
  })
})

describe('L12 direct-mapped simulation (t=1 s=2 b=1)', () => {
  it('0 miss, 1 hit, 7 miss, 8 miss, 0 miss', () => {
    expect(run('l12sim').frames.map((f) => f.result.hit)).toEqual([false, true, false, false, false])
  })
})

describe('deck 11 LRU', () => {
  it('Example 02 (2-way): M M M H M, 0x07 evicts the 0x1E block', () => {
    const { frames, sim } = run('deck11ex02')
    expect(frames.map((f) => f.result.hit)).toEqual([false, false, false, true, false])
    expect(frames[2].result.evicted?.blockAddr).toBe(0xfe) // 0x1E evicts block FE-FF (LRU)
    expect(frames[4].result.evicted?.blockAddr).toBe(0x1e) // 0x07 evicts 1E-1F
    expect(sim.misses).toBe(4); expect(sim.hits).toBe(1)
  })
  it('Example 03 (fully associative): LRU counters match the slide', () => {
    const { frames } = run('deck11ex03')
    expect(frames.map((f) => f.result.hit)).toEqual([false, false, false, true, false, true])
    const lruAfter59 = frames[4].sets[0].map((l) => [l.tag, l.lru])
    expect(lruAfter59).toEqual([[0x06, 1], [0xef, 3], [0xb2, 2], [0x59, 0]])
  })
  it('slide variant: a fifth new tag (0x23) evicts 0xEF, the LRU line', () => {
    const sim = new CacheSim(preset('deck11ex03').cfg)
    ;[0x06, 0xef, 0xb2, 0x06, 0x59, 0x23].forEach((a) => sim.access({ op: 'R', addr: a }))
    expect(sim.history[5].evicted?.tag).toBe(0xef)
    expect(sim.misses).toBe(5)
  })
})

describe('deck 13 examples', () => {
  it('Example 01: 2-way, write-back + allocate → 8 misses, 1 hit', () => {
    const { frames, sim } = run('deck13ex01')
    expect(frames.map((f) => f.result.hit)).toEqual([false, false, false, true, false, false, false, false, false])
    expect(sim.misses).toBe(8); expect(sim.hits).toBe(1)
    // ST 60 evicts dirty 52 (write-back), LD 20 evicts dirty 44 → memory[44] = 02
    expect(frames[5].result.writeBack).toBe(true)
    expect(frames[7].result.writeBack).toBe(true)
    expect(frames[7].memory.get(44)).toBe('02')
  })
  it('Example 02: direct, write-through + no-allocate → 7 misses, 3 hits', () => {
    const { frames, sim } = run('deck13ex02')
    expect(frames.map((f) => f.result.hit)).toEqual([false, false, false, false, false, true, true, false, false, true])
    expect(sim.misses).toBe(7); expect(sim.hits).toBe(3)
    expect(frames[2].result.allocated).toBe(false) // write-around
    expect(frames[7].memory.get(0b00100100)).toBe(124)
  })
  it('Example 03: 4-way, 5 address bits → 4 misses, 5 hits', () => {
    const p = preset('deck13ex03')
    expect(geometry(p.cfg)).toMatchObject({ tagBits: 3, indexBits: 1, offsetBits: 1 })
    const { frames, sim } = run('deck13ex03')
    expect(frames.map((f) => f.result.hit)).toEqual([false, true, false, true, false, true, true, false, true])
    expect(sim.misses).toBe(4); expect(sim.hits).toBe(5)
  })
})

describe('misc', () => {
  it('thrashing in direct mapped, fixed by 2-way', () => {
    expect(run('thrash').sim.hits).toBe(0)
    const p = preset('thrash')
    const two = runTrace({ ...p.cfg, ways: 2 }, p.trace).sim
    expect(two.misses).toBe(2); expect(two.hits).toBe(4)
  })
  it('EAT example from L12: 0.99·10 + 0.01·200 = 9.9 + 2 = 11.9 ns', () => {
    const sim = new CacheSim({ addressBits: 8, blockSize: 1, cacheSize: 1, ways: 1 })
    sim.hits = 99; sim.misses = 1
    expect(sim.eat(10, 200)).toBeCloseTo(11.9, 5)
  })
  it('FIFO evicts the oldest block even if it was used recently', () => {
    const sim = new CacheSim({ addressBits: 8, blockSize: 1, cacheSize: 2, ways: 2, replacement: 'FIFO' })
    ;[1, 2, 1, 3].forEach((a) => sim.access({ op: 'R', addr: a }))
    expect(sim.history[3].evicted?.tag).toBe(1)
    const lru = new CacheSim({ addressBits: 8, blockSize: 1, cacheSize: 2, ways: 2, replacement: 'LRU' })
    ;[1, 2, 1, 3].forEach((a) => lru.access({ op: 'R', addr: a }))
    expect(lru.history[3].evicted?.tag).toBe(2)
  })
  it('miss classification: compulsory then conflict', () => {
    const { frames } = run('thrash')
    expect(frames[0].result.missKind).toBe('compulsory')
    expect(frames[2].result.missKind).toBe('conflict')
  })
  it('parses traces with ops and radix suffixes', () => {
    expect(parseTrace('LD 28, ST 44=02, 0Ch', 10)).toEqual([{ op: 'R', addr: 28 }, { op: 'W', addr: 44, data: '02' }, { op: 'R', addr: 12 }])
    expect(parseTrace('0x014, FF0')).toEqual([{ op: 'R', addr: 0x14 }, { op: 'R', addr: 0xff0 }])
  })
})
