import type { Topic } from '../types'

export const T3: Topic[] = [
  {
    slug: 't3/isa-design', unit: 'T3', title: 'Instruction set design', loc: 'cu',
    oneLiner: 'Designing an instruction set means trading instruction length, number of opcodes, registers and address range against each other.',
    widgets: [{ key: 'ISATradeoff', title: 'Instruction format trade-offs' }],
    sections: [{ heading: 'Design decisions', body: ['• **Operation repertoire:** how many and which operations.', '• **Data types:** what kinds of data the operations work on.', '• **Instruction format:** length in bits, number of addresses, size of each field.', '• **Registers:** how many the instructions can name.', '• **Addressing:** the ways an operand\'s address can be specified (the next topic).', 'Short instructions take less memory and are fetched faster; longer ones allow more opcodes, more registers and more addressing modes.'] }],
    keyPoints: ['Instruction length trades program size against power.', 'More opcode bits → more instructions; more address bits → more memory reachable.', 'Fixed-length instructions simplify decoding; variable-length ones save memory.', 'More registers mean shorter register fields, fewer memory accesses, but more bits per register field.'],
    formula: ['instructions possible = 2^(opcode bits)', 'addressable locations = 2^(address bits)'],
    worked: { title: 'Field sizes', question: 'A 16-bit instruction has a 4-bit opcode and one address field. How many instructions and how many memory words can it address?', approach: ['The address field is what is left after the opcode.', 'Apply 2ⁿ to each field.'], steps: ['Address field = 16 − 4 = 12 bits', 'Opcodes: 2⁴ = 16 instructions', 'Memory: 2¹² = 4096 words (exactly MARS)'], practice: { q: '32-bit instruction, 6-bit opcode, two 5-bit register fields. Bits left for an immediate?', a: '32 − 6 − 10 = 16 bits.' } },
    mistakes: ['Forgetting that every extra register field reduces the bits left for addresses.', 'Assuming longer instructions are always faster.'],
    quiz: [
      { q: 'With a 6-bit opcode, how many different operations are possible?', answer: '64', explain: '2⁶ = 64.' },
      { q: 'Main advantage of fixed-length instructions?', options: ['Smaller programs', 'Simpler, faster decoding', 'More addressing modes', 'No opcode needed'], answer: 1, explain: 'The decoder always knows where each field is.' },
      { q: 'A 16-bit instruction with an 8-bit opcode can address how many locations directly?', answer: '256', explain: '8 address bits → 2⁸ = 256.' },
      { q: 'Which is NOT an instruction set design decision?', options: ['Data types', 'Instruction format', 'Clock speed', 'Addressing modes'], answer: 2, explain: 'Clock speed is an implementation property, not part of the ISA.' },
    ],
    tags: ['ISA', 'instruction format'],
  },
  {
    slug: 't3/addressing-modes', unit: 'T3', title: 'Addressing modes', loc: 'cu',
    oneLiner: 'An addressing mode tells the CPU how to find the operand: in the instruction, in a register, at an address, or at an address computed from registers.',
    widgets: [{ key: 'AddrModes', title: 'Addressing modes visualiser' }],
    sections: [{ heading: 'x86 examples (L06)', table: { head: ['Mode', 'Example', 'Meaning'], rows: [['Immediate', 'MOV CL, 12H', 'CL ← 12h'], ['Direct', 'MOV CL, [4321H]', 'CL ← M[4321h]'], ['Register', 'MOV CL, DL', 'CL ← DL'], ['Register indirect', 'MOV CL, [BX]', 'CL ← M[BX]'], ['Displacement (based)', 'MOV AL, [BX+4]', 'AL ← M[BX + 4]']] }, body: ['Displacement has several uses: **relative** (PC-relative branches), **base-register** (base + displacement) and **indexed** (array start + index register). Stack addressing uses the top of the stack implicitly, e.g. PUSH X.'] }],
    keyPoints: ['Immediate: operand is in the instruction, 0 memory references.', 'Direct: EA = A, 1 memory reference.', 'Indirect: EA = (A), 2 memory references.', 'Register: 0 references; register indirect: EA = (R), 1 reference.', 'Displacement: EA = A + (R), 1 reference.'],
    formula: ['Direct EA = A', 'Indirect EA = (A)', 'Register indirect EA = (R)', 'Displacement EA = A + (R)'],
    worked: { title: 'Count memory references', question: 'How many memory references does it take to fetch the operand of ADD [X] (memory indirect)?', approach: ['Follow each pointer that lives in memory.'], steps: ['Read M[X] to get the operand\'s address (1)', 'Read M[M[X]] to get the operand (2)', 'Total: 2 memory references (plus the instruction fetch)'], practice: { q: 'Which mode suits accessing element i of an array?', a: 'Indexed (displacement) addressing: EA = array start + (index register).' } },
    mistakes: ['Counting the instruction fetch as an operand reference.', 'Confusing register indirect [BX] (a memory access) with register BX (none).', 'Calling immediate addressing "direct".'],
    quiz: [
      { q: 'Which mode needs two memory references for the operand?', options: ['Direct', 'Memory indirect', 'Register indirect', 'Immediate'], answer: 1, explain: 'One for the pointer, one for the operand.' },
      { q: 'MOV CL, [BX] uses…', options: ['register', 'register indirect', 'direct', 'immediate'], answer: 1, explain: 'BX holds the address of the operand.' },
      { q: 'EA for displacement addressing?', options: ['A', '(A)', 'A + (R)', '(R)'], answer: 2, explain: 'Address field plus register contents.' },
      { q: 'Fastest operand access?', options: ['Immediate or register', 'Indirect', 'Displacement', 'Direct'], answer: 0, explain: 'Neither needs a memory reference for the operand.' },
      { q: 'Main drawback of immediate addressing?', options: ['Two memory references', 'Operand size limited by the field', 'Needs a register', 'Slow'], answer: 1, explain: 'The value must fit in the instruction.' },
    ],
    tags: ['addressing', 'effective address'],
  },
]
