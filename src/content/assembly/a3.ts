import type { Topic } from '../types'
import { S } from '../samples'

export const A3: Topic[] = [
  {
    slug: 'a3/boolean', unit: 'A3', title: 'AND, OR, XOR, NOT', loc: 'alu',
    oneLiner: 'Boolean instructions work bit by bit: AND clears bits, OR sets bits, XOR inverts bits, and NOT flips every bit.',
    widgets: [{ key: 'Bitwise', title: 'Bitwise playground' }],
    sections: [{ heading: 'In the debugger', code: { title: 'Boolean.asm', code: S.boolean } }, { heading: 'Applications', code: { title: 'BoolApps.asm', code: S.boolApps }, body: ['• **Nonzero test:** `or al, al` then `jnz IsNotZero`: ORing a value with itself leaves it unchanged but sets ZF.', '• **Negative test:** `or al, al` (or `test al, 80h`) then `js IsNegative`: SF copies bit 7.', '• **Even test:** `and al, 1` (or `test al, 1`) then `jz IsEven`.'] }],
    keyPoints: ['AND with 0 clears, with 1 keeps.', 'OR with 1 sets, with 0 keeps.', 'XOR with 1 inverts, with 0 keeps.', 'AND/OR/XOR clear CF and OF and set ZF, SF, PF from the result; NOT changes no flags.', 'Uses: case conversion (bit 5), digit → ASCII (OR 30h), even test (TEST/AND 1).'],
    formula: ['x AND 0 = 0 · x OR 1 = 1 · x XOR 1 = NOT x', 'x XOR x = 0'],
    worked: { title: 'Mask choice', question: 'AL = 00111011. Clear the upper 4 bits, set the lower 4, invert the lower 4.', approach: ['Pick AND, OR, XOR with mask 00001111.'], steps: ['AND al, 00001111b → 00001011', 'OR al, 00001111b → 00111111', 'XOR al, 00001111b → 00110100'], practice: { q: 'How do you turn \'b\' into \'B\'?', a: 'AND al, 11011111b clears bit 5: 62h → 42h.' } },
    mistakes: ['Using OR to clear bits.', 'Expecting NOT to set flags.', 'Forgetting that AND changes the destination (use TEST to only check).'],
    quiz: [
      { q: 'mov al, 6 / or al, 30h → AL = ?', answer: ['36', '36h', "'6'"], explain: 'The ASCII code of 6.' },
      { q: 'Which instruction clears EAX in one step and sets ZF?', options: ['not eax', 'xor eax, eax', 'or eax, 0', 'neg eax'], answer: 1, explain: 'x XOR x = 0.' },
      { q: 'mov al, 10101010b / not al → AL = ?', answer: ['01010101', '01010101b', '55h', '55'], explain: 'All bits flipped.' },
      { q: 'After AND, CF = ?', answer: '0', explain: 'Boolean instructions clear CF and OF.' },
    ],
    tags: ['AND', 'OR', 'XOR', 'NOT', 'mask'],
  },
  {
    slug: 'a3/test-cmp', unit: 'A3', title: 'TEST and CMP', loc: 'alu',
    oneLiner: 'TEST does an AND and CMP does a SUB, but both throw the result away and keep only the flags, ready for a conditional jump.',
    widgets: [{ key: 'Debugger', props: { code: S.cmp, title: 'Compare.asm', compact: true, show: ['flags', 'regs'] }, title: 'CMP and TEST flag outcomes' }],
    sections: [{ heading: 'Reading CMP flags', table: { head: ['CMP result', 'ZF', 'CF (unsigned)', 'signed'], rows: [['dest = src', '1', '0', 'SF = OF'], ['dest < src', '0', '1', 'SF ≠ OF'], ['dest > src', '0', '0', 'SF = OF']] } }],
    keyPoints: ['TEST = AND without storing the result.', 'CMP = SUB without storing the result.', 'Unsigned: ZF and CF tell equal / below / above.', 'Signed: SF = OF means dest ≥ src; SF ≠ OF means dest < src.'],
    formula: ['CMP d, s ⇒ flags of d − s'],
    worked: { title: 'Signed comparison', question: 'mov al, 5 / cmp al, −2. Which is bigger as signed numbers, and what do the flags say?', approach: ['Compute 5 − (−2) in 8 bits.'], steps: ['5 − (−2) = 7: no signed overflow → OF = 0', 'Result positive → SF = 0', 'SF = OF → 5 > −2 (signed)', 'Unsigned view: 5 < 254 so CF = 1'], practice: { q: 'mov al, 00000010b / test al, 00000011b. ZF?', a: 'AND gives 00000010 ≠ 0 → ZF = 0: at least one of bits 0 and 1 is set.' } },
    mistakes: ['Using CF for signed comparisons.', 'Thinking CMP changes the destination.'],
    quiz: [
      { q: 'mov al, 4 / cmp al, 5 → CF?', answer: '1', explain: '4 < 5 unsigned needs a borrow.' },
      { q: 'mov al, 5 / cmp al, 5 → ZF?', answer: '1', explain: 'Equal.' },
      { q: 'mov al, −1 / cmp al, 5 (signed): SF and OF?', options: ['SF ≠ OF → less', 'SF = OF → greater', 'ZF = 1', 'CF = 0'], answer: 0, explain: '−1 − 5 = −6: SF = 1, OF = 0.' },
      { q: 'TEST al, 1 then JZ: jumps when AL is…', options: ['odd', 'even', 'zero only', 'negative'], answer: 1, explain: 'Bit 0 clear means even.' },
    ],
    tags: ['TEST', 'CMP', 'flags'],
  },
]
