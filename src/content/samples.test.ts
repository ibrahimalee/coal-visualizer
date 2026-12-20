import { describe, expect, it } from 'vitest'
import { S } from './samples'
import { CPU } from '../engines/x86/cpu'

describe('every sample program assembles and exits normally', () => {
  for (const [k, code] of Object.entries(S)) {
    it(k, () => {
      const c = new CPU(code, ['42', 'hello'])
      c.run(20000)
      expect(c.haltReason).toMatch(/exited normally/)
    })
  }
  it('results', () => {
    const r = (k: keyof typeof S) => { const c = new CPU(S[k], ['42', 'x']); c.run(); return c }
    expect(r('evaluate').getReg('eax')).toBe(0x14ae0)
    expect(r('reverse').out).toBe('nlocniL maharbA')
    expect(r('factorial').out).toBe('120')
    expect(r('calcSum').out).toBe('15')
    expect(r('difference').out).toBe('+16')
    expect(r('testProc').out).toBe('+28')
    expect(r('sumOf').out).toBe('00060000')
    expect(r('badPush').out).toBe('+1')
    expect(r('jumps').out).toBe('65535\n-1\n')
    expect(r('whileLoop').out).toBe('15')
    expect(r('loopSum').out).toBe('100')
    expect(r('nested').out).toBe('**\n**\n**\n')
    expect(r('localDir').getReg('eax')).toBe(30)
  })
})

import { TOPICS } from './index'
describe('every code block on a topic page runs in the debugger', () => {
  const blocks = TOPICS.flatMap((t) => [
    ...(t.sections ?? []).filter((s) => s.code && !s.code.title.endsWith('.java')).map((s) => ({ where: `${t.slug} · ${s.code!.title}`, code: s.code!.code, input: s.code!.input })),
    ...t.widgets.filter((w) => w.key === 'Debugger').map((w) => ({ where: `${t.slug} · widget`, code: (w.props as { code: string }).code, input: undefined })),
  ])
  it('found blocks', () => expect(blocks.length).toBeGreaterThan(30))
  for (const b of blocks) it(b.where, () => {
    const c = new CPU(b.code, b.input ?? ['42', 'x'])
    c.run(20000)
    expect(c.haltReason).toMatch(/exited normally/)
  })
  it('Quiz 3 takes the ELSE branch', () => {
    const t = TOPICS.find((x) => x.slug === 'a4/decisions')!
    const q = t.sections!.find((s) => s.code?.title === 'Quiz3.asm')!.code!.code
    const c = new CPU(q); c.run(); expect(c.out).toBe('+5')
  })
})
