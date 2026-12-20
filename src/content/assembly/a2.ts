import type { Topic } from '../types'
import { S } from '../samples'

export const A2: Topic[] = [
  {
    slug: 'a2/mov', unit: 'A2', title: 'MOV, MOVZX, MOVSX, XCHG', loc: 'regs',
    oneLiner: 'MOV copies data from a source to a destination of the same size; MOVZX and MOVSX copy a smaller value into a bigger register with zero or sign extension.',
    widgets: [{ key: 'Debugger', props: { code: S.extend, title: 'Extend.asm', compact: true }, title: 'MOVZX, MOVSX and XCHG' }],
    sections: [
      { heading: 'MOV rules', body: ['• Both operands must be the same size.', '• Both cannot be memory operands.', '• CS, EIP and IP cannot be destinations.', '• An immediate value cannot be moved into a segment register.', 'Invalid (slide): `mov ds, 45` · `mov esi, wVal` (size mismatch) · `mov eip, dVal` · `mov 25, bVal` · `mov bVal, count` (memory to memory).'], code: { title: 'MovExamples.asm', code: S.movExamples } },
    ],
    keyPoints: ['MOV dest, src: same size, not both memory.', 'MOVZX fills the upper bits with 0 (unsigned).', 'MOVSX copies the sign bit into the upper bits (signed).', 'XCHG swaps two operands; at least one must be a register.'],
    formula: ['MOVZX: 8Fh → 008Fh', 'MOVSX: 8Fh → FF8Fh'],
    worked: { title: 'Zero vs sign extension', question: 'BL = 8Fh. What is AX after movzx ax, bl and after movsx ax, bl?', approach: ['Zero extension adds 0s.', 'Sign extension copies bit 7.'], steps: ['8Fh = 1000 1111, bit 7 = 1', 'movzx ax, bl → AX = 008Fh (143)', 'movsx ax, bl → AX = FF8Fh (−113)'], practice: { q: 'Is mov var1, var2 legal?', a: 'No, MOV cannot copy memory to memory; use a register in between.' } },
    mistakes: ['Moving memory to memory.', 'Mixing sizes (mov eax, bl).', 'Using MOVZX for negative values (use MOVSX).'],
    quiz: [
      { q: 'BL = 0F0h. movsx eax, bl → EAX = ?', answer: ['FFFFFFF0', 'FFFFFFF0h'], explain: 'Bit 7 is 1, so the upper bits become 1.' },
      { q: 'Which MOV is valid?', options: ['mov ds, 45', 'mov eax, ebx', 'mov eip, eax', 'mov var1, var2'], answer: 1, explain: 'Same-size registers.' },
      { q: 'XCHG var1, var2 (both memory) is…', options: ['valid', 'invalid'], answer: 1, explain: 'At least one operand must be a register.' },
      { q: 'BL = 7Fh. movzx ax, bl → AX = ?', answer: ['007F', '007Fh', '7F'], explain: 'Zero-extend.' },
    ],
    tags: ['MOV', 'MOVZX', 'MOVSX', 'XCHG'],
  },
  {
    slug: 'a2/arithmetic', unit: 'A2', title: 'ADD, SUB, INC, DEC, NEG', loc: 'alu',
    oneLiner: 'ADD and SUB change the destination and set the flags; INC and DEC add or subtract 1 without touching CF; NEG computes the two\'s complement.',
    widgets: [{ key: 'Debugger', props: { code: S.incDec, title: 'IncDecNeg.asm', compact: true, show: ['flags', 'mem', 'regs'] }, title: 'INC, DEC and NEG' }],
    sections: [{ heading: 'Evaluate this (L07)', body: ['Add the three words of array WORD 890Fh, 1276h, 0AF5Bh. In AX the sum overflows 16 bits; using MOVZX into EAX gives the full result 00014AE0h.'], code: { title: 'Evaluate.asm', code: S.evaluate } }],
    keyPoints: ['ADD/SUB affect CF, ZF, SF, OF, AF, PF.', 'INC/DEC affect every flag except CF.', 'NEG dest = 0 − dest; CF = 1 unless the operand was 0.', 'Use a bigger register (MOVZX/MOVSX) to avoid overflow when summing.'],
    formula: ['NEG x = 0 − x = NOT x + 1'],
    worked: { title: 'INC/DEC/NEG on signed bytes', question: 'B SBYTE −1, C SBYTE 127. Trace inc B, dec B, inc C, neg C.', approach: ['Do the arithmetic in 8 bits.', 'Remember INC/DEC leave CF alone.'], steps: ['inc B → 00h, ZF = 1', 'dec B → FFh = −1, SF = 1', 'inc C → 80h = −128, OF = 1 (127 + 1 overflowed)', 'neg C → still 80h, CF = 1, OF = 1 (−(−128) does not fit)'], practice: { q: 'Sum the array WORD 890Fh, 1276h, 0AF5Bh in EAX.', a: '890Fh + 1276h + 0AF5Bh = 14AE0h.' } },
    mistakes: ['Expecting INC to set CF.', 'Summing words in AX and losing the carry.', 'Thinking NEG of −128 gives +128 in a byte.'],
    quiz: [
      { q: 'mov al, 0FFh / inc al → CF?', options: ['0 (unchanged by INC)', '1'], answer: 0, explain: 'INC does not modify CF.' },
      { q: 'mov al, 5 / neg al → AL = ?', answer: ['FB', 'FBh', '-5'], explain: '−5 = FBh.' },
      { q: 'mov ax, 0FFFFh / add ax, 1 → ZF?', answer: '1', explain: 'Result is 0.' },
      { q: 'Which flag does DEC NOT change?', options: ['ZF', 'SF', 'CF', 'OF'], answer: 2, explain: 'CF is preserved.' },
    ],
    tags: ['ADD', 'SUB', 'INC', 'DEC', 'NEG'],
  },
  {
    slug: 'a2/flags', unit: 'A2', title: 'Status flags: CF, ZF, SF, OF, PF, AC', loc: 'alu',
    oneLiner: 'After arithmetic the CPU records facts about the result in flags: carry out (CF), zero (ZF), sign (SF), signed overflow (OF), even parity (PF) and auxiliary carry (AC).',
    widgets: [{ key: 'Debugger', props: { code: S.flags, title: 'Flags.asm', compact: true, show: ['flags', 'regs'] }, title: 'Step and watch every flag explain itself' }, { key: 'OverflowPlayground', title: 'The hardware view: carries' }],
    sections: [{ heading: 'What each flag means', table: { head: ['Flag', 'Set when', 'Hardware view'], rows: [['CF carry', 'unsigned result too big (or a borrow)', 'ADD: Cout of MSB; SUB: NOT Cout'], ['ZF zero', 'result is 0', 'NOR of all result bits'], ['SF sign', 'MSB of the result is 1', 'copy of the MSB'], ['OF overflow', 'signed result has the wrong sign', 'Cout ⊕ Cin of MSB'], ['PF parity', 'lowest byte has an even number of 1s', ''], ['AC auxiliary', 'carry/borrow out of bit 3', 'used for BCD']] }, body: ['Note: in the L07 slide the flag comments sit one line below the instruction they describe. In the program here each comment is on its own instruction.'] }],
    keyPoints: ['CF is for unsigned arithmetic; OF is for signed.', 'ZF = 1 when the result is zero; SF copies the top bit.', 'OF = 1 only when two same-sign operands give an opposite-sign result.', 'PF looks only at the lowest 8 bits.'],
    formula: ['OF = Cin(MSB) ⊕ Cout(MSB)', 'CF(add) = Cout · CF(sub) = borrow'],
    worked: { title: 'mov al, 7Fh / add al, 1', question: 'Give AL and all flags.', approach: ['Add in binary and record the carries.'], steps: ['0111 1111 + 0000 0001 = 1000 0000 = 80h', 'CF = 0 (no carry out of bit 7)', 'OF = 1 (carry into bit 7 = 1, out = 0): +127 + 1 became −128', 'SF = 1, ZF = 0, AC = 1, PF = 0 (one 1-bit)'], practice: { q: 'mov al, 26h / sub al, 95h. Flags?', a: 'AL = 91h, CF = 1 (borrow), OF = 1 (+38 − (−107) = 145 does not fit), SF = 1, ZF = 0.' } },
    mistakes: ['Reading CF to detect signed overflow.', 'Thinking PF checks the whole register.', 'Expecting MOV to change flags (it never does).'],
    quiz: [
      { q: 'mov al, 0FFh / add al, 1 → CF and OF?', options: ['CF=1, OF=0', 'CF=0, OF=1', 'CF=1, OF=1', 'CF=0, OF=0'], answer: 0, explain: 'Unsigned 255+1 overflows; signed −1+1 = 0 is fine.' },
      { q: 'mov al, 7Fh / add al, 1 → SF?', answer: '1', explain: 'Result 80h has bit 7 set.' },
      { q: 'Which instruction never changes flags?', options: ['ADD', 'CMP', 'MOV', 'NEG'], answer: 2, explain: 'Data transfer leaves the flags alone.' },
      { q: 'PF = 1 means the low byte has…', options: ['an odd number of 1s', 'an even number of 1s', 'bit 0 set', 'no carry'], answer: 1, explain: 'Even parity.' },
    ],
    tags: ['flags', 'carry', 'overflow', 'parity'],
  },
  {
    slug: 'a2/adc-sbb', unit: 'A2', title: 'ADC, SBB and multiword arithmetic', loc: 'alu',
    oneLiner: 'ADC adds the carry flag too, and SBB subtracts it, so you can add or subtract numbers wider than one register piece by piece.',
    widgets: [{ key: 'Debugger', props: { code: S.adc64, title: 'Add64.asm', compact: true, show: ['regs', 'flags'] }, title: '64-bit addition' }],
    keyPoints: ['ADC dest, src: dest = dest + src + CF.', 'SBB dest, src: dest = dest − src − CF.', 'Add the low parts with ADD first, then the high parts with ADC.', 'STC sets CF, CLC clears it.'],
    formula: ['ADC: d ← d + s + CF', 'SBB: d ← d − s − CF'],
    worked: { title: 'Add two 64-bit numbers', question: 'EBX:EAX = 00000001:FFFFFFFF, EDX:ECX = 00000002:00000001. Add them.', approach: ['Low halves with ADD, high halves with ADC.'], steps: ['add eax, ecx → FFFFFFFF + 1 = 00000000, CF = 1', 'adc ebx, edx → 1 + 2 + CF = 4', 'Result EBX:EAX = 00000004:00000000'], practice: { q: 'mov dl, 0 / mov al, 0FFh / add al, 0FFh / adc dl, 0. DL:AL = ?', a: 'AL = FEh, CF = 1, DL = 1 → 01FEh = 510.' } },
    mistakes: ['Using ADD for the high half (the carry is lost).', 'Adding the high halves first.'],
    quiz: [
      { q: 'CF = 1. mov al, 5 / adc al, 2 → AL = ?', answer: '8', explain: '5 + 2 + 1.' },
      { q: 'CF = 1. mov al, 5 / sbb al, 2 → AL = ?', answer: '2', explain: '5 − 2 − 1.' },
      { q: 'Which instruction clears CF?', options: ['STC', 'CLC', 'CMC', 'NOT'], answer: 1, explain: 'Clear carry.' },
      { q: 'In a 64-bit add, which half is added first?', options: ['high', 'low'], answer: 1, explain: 'The low half produces the carry.' },
    ],
    tags: ['ADC', 'SBB', 'multiword'],
  },
]
