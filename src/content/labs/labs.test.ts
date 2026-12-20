import { describe, expect, it } from 'vitest'
import { LABS } from './index'
import { CPU } from '../../engines/x86/cpu'

describe('lab programs produce their documented console output', () => {
  for (const lab of LABS.filter((l) => l.language === 'masm')) {
    it(`Lab ${lab.num}`, () => {
      const c = new CPU(lab.program.code, lab.program.input ?? [])
      c.run(50000)
      expect(c.haltReason).toMatch(/exited normally/)
      const out = c.out.trim()
      if (lab.expected.includes('…') || lab.expected.includes('(The offsets')) {
        // DumpRegs/DumpMem labs: every fixed line of the expected text must appear
        for (const line of lab.expected.split('\n').filter((l) => l && !l.includes('…') && !l.startsWith('(') && !l.startsWith('Run '))) expect(out).toContain(line.trim())
      } else expect(out).toBe(lab.expected)
    })
  }
  it('has 14 labs with 3-5 tasks and viva questions', () => {
    expect(LABS.map((l) => l.num)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14])
    for (const l of LABS) { expect(l.tasks.length).toBeGreaterThanOrEqual(3); expect(l.tasks.length).toBeLessThanOrEqual(5); expect(l.viva.length).toBeGreaterThan(0) }
  })
})
