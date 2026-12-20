import type { Topic } from '../types'
import { S } from '../samples'

export const A5: Topic[] = [
  {
    slug: 'a5/stack', unit: 'A5', title: 'The runtime stack: PUSH and POP', loc: 'stack',
    oneLiner: 'The stack is memory managed by ESP: PUSH moves ESP down and stores a value, POP reads the value and moves ESP back up (last in, first out).',
    story: { scene: 'stack', steps: ['The stack starts empty; ESP points at the top.', 'push 6: ESP − 4, then 00000006 is stored.', 'push 0A5h: the stack grows down again.', 'push 1', 'push 2: ESP is 16 bytes lower than at the start.', 'pop eax: EAX = 2, ESP + 4.', 'pop ebx: EBX = 1.', 'Each POP undoes one PUSH, in reverse order.'] },
    widgets: [{ key: 'Debugger', props: { code: S.stack, title: 'Stack.asm', compact: true, show: ['stack', 'regs'] }, title: 'PUSH and POP step by step' }],
    sections: [
      { heading: 'Reverse a string', code: { title: 'RevString.asm', code: S.reverse } },
      { heading: 'Nested loop saving ECX', code: { title: 'Nested.asm', code: S.nested } },
      { heading: 'PUSHFD / PUSHAD', body: ['PUSHFD/POPFD save and restore EFLAGS. PUSHAD pushes EAX, ECX, EDX, EBX, ESP (original value), EBP, ESI, EDI in that order; POPAD pops them in reverse.'] },
    ],
    keyPoints: ['PUSH: ESP ← ESP − 4, then [ESP] ← value.', 'POP: value ← [ESP], then ESP ← ESP + 4.', 'The stack grows toward lower addresses.', 'Uses: saving registers, return addresses, parameters, locals.', 'PUSHAD/POPAD save all general registers.'],
    formula: ['PUSH: ESP −= 4 · POP: ESP += 4'],
    worked: { title: 'ESP after pushes', question: 'ESP = 00001000h. After push 6, push 0A5h, push 1, push 2, what is ESP, and what does pop eax give?', approach: ['Each 32-bit push subtracts 4.'], steps: ['4 pushes → ESP = 1000h − 16 = 00000FF0h', '[0FF0h] = 2 (the last value pushed)', 'pop eax → EAX = 2, ESP = 00000FF4h'], practice: { q: 'What order does POPAD restore registers in?', a: 'EDI, ESI, EBP, (skip ESP), EBX, EDX, ECX, EAX — the reverse of PUSHAD.' } },
    mistakes: ['Thinking the stack grows up.', 'Popping in the same order you pushed.', 'Leaving extra values on the stack before RET.'],
    quiz: [
      { q: 'ESP = 2000h. push eax → ESP = ?', answer: ['1FFC', '1FFCh', '00001FFC'], explain: '2000h − 4.' },
      { q: 'push 1 / push 2 / pop eax → EAX = ?', answer: '2', explain: 'Last in, first out.' },
      { q: 'Which instruction saves EFLAGS?', options: ['PUSHAD', 'PUSHFD', 'PUSH EFL', 'SAVEF'], answer: 1, explain: 'PUSHFD.' },
      { q: 'Why push ECX in a nested loop?', options: ['to speed it up', 'the inner LOOP overwrites the outer count', 'LOOP needs it', 'to clear flags'], answer: 1, explain: 'Both loops use ECX.' },
    ],
    tags: ['stack', 'PUSH', 'POP', 'ESP', 'PUSHAD'],
  },
  {
    slug: 'a5/procedures', unit: 'A5', title: 'Procedures: PROC, CALL, RET', loc: 'stack',
    oneLiner: 'CALL pushes the return address and jumps to a procedure; RET pops that address back into EIP so execution continues after the CALL.',
    widgets: [{ key: 'Debugger', props: { code: S.sumOf, title: 'SumOf.asm', compact: true, show: ['stack', 'regs'] }, title: 'CALL and RET' }],
    sections: [{ heading: 'Nested calls', code: { title: 'Nested.asm', code: S.nestedCalls }, body: ['Each CALL adds one return address; when Sub3 runs, three return addresses are on the stack. Labels inside a procedure are local; a label ending with :: is global.'] }],
    keyPoints: ['name PROC … ret … name ENDP.', 'CALL: push EIP of the next instruction, EIP ← procedure.', 'RET: EIP ← pop.', 'Document each procedure: what it receives, returns and requires.'],
    formula: ['CALL p: PUSH next EIP; EIP ← p', 'RET: POP EIP'],
    worked: { title: 'CALL / RET addresses', question: 'main: 00000020 call MySub; 00000025 mov eax, ebx. MySub starts at 00000040. Give EIP and the stack after CALL and after RET.', approach: ['CALL pushes the address of the next instruction.'], steps: ['After CALL: [ESP] = 00000025, EIP = 00000040', 'After RET: EIP = 00000025, the return address is popped'], practice: { q: 'What goes wrong if a procedure pushes a value and forgets to pop it before RET?', a: 'RET pops that value as the return address and jumps to the wrong place.' } },
    mistakes: ['Forgetting RET (execution falls into the next procedure).', 'Unbalanced PUSH/POP inside the procedure.'],
    quiz: [
      { q: 'What does CALL push?', options: ['the procedure address', 'the address of the next instruction', 'EAX', 'EFLAGS'], answer: 1, explain: 'The return address.' },
      { q: 'Which directive ends a procedure?', answer: ['ENDP', 'endp'], explain: 'name ENDP.' },
      { q: 'SumOf with EAX=10000h, EBX=20000h, ECX=30000h returns EAX = ?', answer: ['60000', '60000h', '00060000'], explain: 'Sum of the three.' },
      { q: 'Main calls Sub1, which calls Sub2. Return addresses on the stack inside Sub2?', answer: '2', explain: 'One per active call.' },
    ],
    tags: ['PROC', 'CALL', 'RET'],
  },
  {
    slug: 'a5/parameters', unit: 'A5', title: 'Passing parameters & saving registers', loc: 'stack',
    oneLiner: 'Arguments are passed in registers or pushed on the stack; procedures must save and restore registers they change, except the one that returns the result.',
    widgets: [{ key: 'Debugger', props: { code: S.arraySum, title: 'ArraySum.asm', compact: true, show: ['stack', 'regs', 'mem'] }, title: 'ArraySum with USES' }],
    sections: [
      { heading: 'Registers vs stack', code: { title: 'SumRS.asm', code: S.sumStack } },
      { heading: 'When NOT to push a register', code: { title: 'BadPush.asm', code: S.badPush }, body: ['SumOf returns its result in EAX, so pushing and popping EAX destroys the answer: the program prints +1 instead of +6.'] },
    ],
    keyPoints: ['Register parameters are fast, but registers are few.', 'Stack parameters are read at [ESP+4], [ESP+8] … (or [EBP+8] … with a frame).', 'USES reg-list makes MASM push them at entry and pop them before RET.', 'Never save/restore the register that carries the return value.'],
    formula: ['first stack argument at [ESP+4] (on entry)'],
    worked: { title: 'What USES generates', question: 'ArraySum PROC USES esi ecx. What code does MASM insert?', approach: ['Push in list order at entry, pop in reverse before RET.'], steps: ['entry: push esi / push ecx', 'before ret: pop ecx / pop esi'], practice: { q: 'Why does ArraySum not list EAX in USES?', a: 'EAX returns the sum; restoring it would destroy the result.' } },
    mistakes: ['Saving the return-value register.', 'Reading [ESP+4] after pushing more registers (the offsets shift).'],
    quiz: [
      { q: 'push v1 / push v2 / call SUM_S. Inside, v1 is at…', options: ['[esp+4]', '[esp+8]', '[esp]', '[esp+12]'], answer: 1, explain: '[esp] = return address, [esp+4] = v2, [esp+8] = v1.' },
      { q: 'What does USES do?', options: ['declares locals', 'saves and restores listed registers', 'passes arguments', 'allocates the stack'], answer: 1, explain: 'Generated PUSH/POP.' },
      { q: 'BadPush prints…', answer: ['+1', '1'], explain: 'POP EAX restores the original 1.' },
      { q: 'Advantage of stack parameters over registers?', options: ['faster', 'unlimited number and re-entrancy', 'no memory used', 'fewer instructions'], answer: 1, explain: 'They do not compete for registers.' },
    ],
    tags: ['parameters', 'USES', 'calling'],
  },
  {
    slug: 'a5/irvine', unit: 'A5', title: 'The Irvine32 library', loc: 'io',
    oneLiner: 'Irvine32 gives ready-made procedures for console input and output, random numbers, delays and debugging dumps; each takes its arguments in specific registers.',
    widgets: [{ key: 'Debugger', props: { code: S.irvine3, title: 'Example3.asm', compact: true, show: ['regs', 'console'] }, title: 'WriteBin, WriteDec, WriteHex of 35' }],
    sections: [
      { heading: 'Common procedures', table: { head: ['Procedure', 'Input', 'Does'], rows: [['WriteString', 'EDX = offset of a 0-terminated string', 'prints the string'], ['WriteInt / WriteDec / WriteHex / WriteBin', 'EAX', 'signed / unsigned / hex / binary'], ['WriteChar', 'AL', 'prints a character'], ['Crlf', '—', 'new line'], ['ReadInt / ReadDec', '—', 'EAX ← number typed'], ['ReadString', 'EDX = buffer, ECX = max chars', 'EAX ← length'], ['ReadChar', '—', 'AL ← key'], ['RandomRange', 'EAX = n', 'EAX ← 0 … n−1'], ['Randomize', '—', 'seeds the generator'], ['Delay', 'EAX = ms', 'pauses'], ['SetTextColor', 'EAX = fore + back×16', 'colours'], ['Gotoxy', 'DH = row, DL = column', 'moves the cursor'], ['Clrscr', '—', 'clears the screen'], ['DumpRegs', '—', 'prints registers and flags'], ['DumpMem', 'ESI = start, ECX = count, EBX = unit size', 'prints memory'], ['GetMseconds', '—', 'EAX ← milliseconds since midnight (time code by subtracting two readings)'], ['WaitMsg', '—', 'prints "Press any key…" and waits'], ['ReadHex / WriteHexB', '— / EAX, EBX = size', 'hex input / hex output of 1, 2 or 4 bytes'], ['GetMaxXY', '—', 'DH ← rows, DL ← columns of the console']] }, body: ['Gotoxy example: `mov dh, 10` / `mov dl, 20` / `call Gotoxy` puts the cursor on row 10, column 20 before the next Write call.'] },
      { heading: 'Examples 1, 2a, 4, 5, 6', code: { title: 'IrvineIO.asm', code: S.irvineIO, input: ['-42', 'myfile.txt'] } },
    ],
    keyPoints: ['Write procedures read EAX (numbers), AL (chars) or EDX (strings).', 'Read procedures return in EAX (or AL).', 'ReadString needs EDX = buffer and ECX = max length.', 'DumpRegs is a quick way to see every register.'],
    formula: ['WriteString: EDX = OFFSET str', 'SetTextColor: EAX = fg + bg × 16'],
    worked: { title: 'Example 3', question: 'With EAX = 35, what do WriteBin, WriteDec and WriteHex print?', approach: ['Convert 35 to each base.'], steps: ['WriteBin → 0000 0000 0000 0000 0000 0000 0010 0011', 'WriteDec → 35', 'WriteHex → 00000023'], practice: { q: 'Which registers does Gotoxy use?', a: 'DH = row, DL = column.' } },
    mistakes: ['Passing the string itself instead of its OFFSET in EDX.', 'Forgetting the null terminator.', 'Expecting ReadInt to return in EDX.'],
    quiz: [
      { q: 'Which register holds the string address for WriteString?', options: ['EAX', 'EDX', 'ESI', 'ECX'], answer: 1, explain: 'EDX.' },
      { q: 'mov eax, 10 / call RandomRange → range?', options: ['0–10', '1–10', '0–9', '1–9'], answer: 2, explain: '0 … n−1.' },
      { q: 'WriteInt of 35 prints…', answer: ['+35'], explain: 'WriteInt shows the sign.' },
      { q: 'yellow + (blue × 16) sets…', options: ['yellow text on blue', 'blue text on yellow', 'both yellow', 'green'], answer: 0, explain: 'Foreground + background × 16.' },
    ],
    tags: ['Irvine32', 'WriteString', 'ReadInt', 'DumpRegs'],
  },
]
