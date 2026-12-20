import type { Topic } from '../types'
import { S, program } from '../samples'

const QUIZ3 = program(`aVal SDWORD 4
bVal SDWORD 4
cVal SDWORD 0
dVal SDWORD 99
xVal SDWORD 1
yVal SDWORD 2
sVal SDWORD 8
tVal SDWORD 3`, `    mov  eax, aVal
    cmp  eax, bVal
    jne  TryOr            ; a != b: the AND part is false
    mov  eax, xVal
    cmp  eax, yVal
    jg   ThenPart         ; (a == b) AND (X > Y) is true
TryOr:
    mov  eax, sVal
    cmp  eax, tVal
    jle  ThenPart         ; S <= T is true
    inc  bVal             ; ELSE: b = b + 1
    jmp  EndIf
ThenPart:
    mov  eax, dVal        ; c = d
    mov  cVal, eax
EndIf:
    mov  eax, bVal
    call WriteInt         ; here a == b but X < Y and S > T, so b becomes 5`, '', 'L10 Quiz 3 (signed variables)')

export const A4: Topic[] = [
  {
    slug: 'a4/jumps', unit: 'A4', title: 'JMP and conditional jumps', loc: 'cu',
    oneLiner: 'Jumps change EIP: JMP always jumps, and each conditional jump tests flags, with separate families for equality, unsigned and signed comparisons.',
    widgets: [{ key: 'JumpDecider', title: 'Jump decider' }],
    sections: [
      { heading: 'Signed vs unsigned in the debugger', code: { title: 'Jumps.asm', code: S.jumps } },
      { heading: 'Jumps by flag', table: { head: ['Jump', 'Condition'], rows: [['JZ / JE', 'ZF = 1'], ['JNZ / JNE', 'ZF = 0'], ['JC', 'CF = 1'], ['JNC', 'CF = 0'], ['JO / JNO', 'OF = 1 / 0'], ['JS / JNS', 'SF = 1 / 0'], ['JP / JNP', 'PF = 1 / 0'], ['JCXZ / JECXZ', 'CX / ECX = 0']] } },
    ],
    keyPoints: ['Four structures: sequence, selection (if), iteration (loops), procedure calls.', 'JMP target: unconditional, EIP ← target.', 'Unsigned: JA, JAE, JB, JBE (above/below).', 'Signed: JG, JGE, JL, JLE (greater/less).', 'JE/JNE work for both.'],
    formula: ['JA: CF=0 ∧ ZF=0 · JB: CF=1', 'JG: ZF=0 ∧ SF=OF · JL: SF≠OF'],
    worked: { title: 'FFFFh vs 1', question: 'AX = 0FFFFh, BX = 1, cmp ax, bx. Does JA jump? Does JG jump?', approach: ['Unsigned: 65535 vs 1.', 'Signed: −1 vs 1.'], steps: ['FFFFh − 1 = FFFEh: CF = 0, ZF = 0, SF = 1, OF = 0', 'JA (CF=0, ZF=0) → jumps: 65535 > 1', 'JG needs SF = OF → no jump: −1 < 1'], practice: { q: 'Which jump should you use after comparing two SDWORD values for "less than"?', a: 'JL (signed).' } },
    mistakes: ['Using JA/JB for signed values.', 'Forgetting that CMP must come right before the jump (other instructions may change flags).'],
    quiz: [
      { q: 'Jump for unsigned "below"?', options: ['JL', 'JB', 'JG', 'JA'], answer: 1, explain: 'Below = unsigned less.' },
      { q: 'mov al, 80h / cmp al, 1 / jg L → jumps?', options: ['Yes', 'No'], answer: 1, explain: '80h is −128 signed.' },
      { q: 'mov al, 80h / cmp al, 1 / ja L → jumps?', options: ['Yes', 'No'], answer: 0, explain: '128 > 1 unsigned.' },
      { q: 'JECXZ jumps when…', options: ['ZF = 1', 'ECX = 0', 'CF = 0', 'ECX ≠ 0'], answer: 1, explain: 'It tests ECX directly, no flags.' },
    ],
    tags: ['JMP', 'Jcc', 'JA', 'JG'],
  },
  {
    slug: 'a4/decisions', unit: 'A4', title: 'IF statements in assembly', loc: 'cu',
    oneLiner: 'An if statement becomes a CMP followed by a jump on the opposite condition that skips over the body.',
    widgets: [{ key: 'HLLCards', title: 'HLL → ASM cards' }],
    sections: [
      { heading: 'L10 Examples 1–4', table: { head: ['Example', 'HLL', 'Assembly idea'], rows: [['1', 'IF (OP1 <= OP2) s1; s2 ELSE s3', '`cmp op1, op2` / `jg Else` / s1 / s2 / `jmp EndIf` / Else: s3 / EndIf:'], ['2', 'IF (OP1 == OP2) s1; s2', '`cmp op1, op2` / `jne EndIf` / s1 / s2 / EndIf: (condition reversed)'], ['3', 'IF (AL > OP1) OR (AL >= OP2)', '`cmp al, op1` / `jg Then` / `cmp al, op2` / `jl EndIf` / Then: statement / EndIf:'], ['4', 'IF (AL > OP1) AND (AL >= OP2)', '`cmp al, op1` / `jle EndIf` / `cmp al, op2` / `jl EndIf` / statement / EndIf:']] } },
      { heading: 'Quiz 3: IF ((a == b) AND (X > Y)) OR (S <= T) c = d ELSE b = b + 1', code: { title: 'Quiz3.asm', code: QUIZ3 }, body: ['If the AND part fails at either test, the code still has to try the OR part. Only when both parts fail does it reach the ELSE.'] },
      { heading: 'if-else (your turn)', code: { title: 'IfElse.asm', code: S.ifElse } },
      { heading: 'Compound condition', code: { title: 'Compound.asm', code: S.compound }, body: ['**AND:** if the first condition is false, skip the body (short-circuit). **OR:** if the first condition is true, jump straight into the body.'] },
    ],
    keyPoints: ['Jump on the opposite condition to skip the then-part.', 'if-else needs a JMP at the end of the then-part (or else-part) to skip the other branch.', 'Compound AND: each false test jumps out.', 'Compound OR: a true test jumps into the body.'],
    formula: ['if (a op b) body ⇒ cmp a,b / j(NOT op) skip / body / skip:'],
    worked: { title: 'if (var1 <= var2) var3 = 10; else { var3 = 6; var4 = 7 }', question: 'Translate for signed variables.', approach: ['Compare var1 with var2.', 'Signed → JLE.'], steps: ['mov eax, var1 / cmp eax, var2', 'jle L1 → then-part', 'else: mov var3, 6 / mov var4, 7 / jmp L2', 'L1: mov var3, 10', 'L2:'], practice: { q: 'Translate if (ebx <= ecx && ecx > edx) { eax = 5; edx = 6 } (unsigned).', a: 'cmp ebx, ecx / ja next / cmp ecx, edx / jbe next / mov eax, 5 / mov edx, 6 / next:' } },
    mistakes: ['Jumping on the same condition (that skips the body when it should run).', 'Forgetting the JMP over the else-part.'],
    quiz: [
      { q: 'if (eax == ebx) X = 1. After cmp eax, ebx, which jump skips the body?', options: ['je', 'jne', 'ja', 'jg'], answer: 1, explain: 'Skip when not equal.' },
      { q: 'if (a > b) for signed values: skip with…', options: ['jle', 'jbe', 'jl', 'jg'], answer: 0, explain: 'Opposite of > is <=, signed.' },
      { q: 'Compound OR: if the first test is true you…', options: ['skip the body', 'jump into the body', 'test the second condition', 'exit'], answer: 1, explain: 'Short-circuit.' },
      { q: 'Why does an if-else need an extra JMP?', options: ['to loop', 'so the then-part does not fall into the else-part', 'to set flags', 'it does not'], answer: 1, explain: 'Otherwise both branches would run.' },
    ],
    tags: ['if', 'else', 'compound condition'],
  },
  {
    slug: 'a4/loops', unit: 'A4', title: 'Loops: while, do-while, for, LOOP, switch', loc: 'cu',
    oneLiner: 'Loops are a test plus a backward jump; the LOOP instruction is a shortcut that decrements ECX and jumps while it is not zero.',
    widgets: [{ key: 'HLLCards', title: 'HLL → ASM cards' }, { key: 'Debugger', props: { code: S.whileLoop, title: 'While.asm', compact: true, show: ['regs', 'flags', 'mem'] }, title: 'while (ebx <= val1)' }],
    sections: [{ heading: 'LOOP: iterations known in advance', code: { title: 'LoopSum.asm', code: S.loopSum }, body: ['LOOP decrements ECX first, then jumps if ECX ≠ 0. If ECX starts at 0 it wraps to FFFFFFFFh and loops 2³² times.', 'Nested loops must save the outer ECX (push/pop or a variable) — see the nested loop in the stack topic.'] }],
    keyPoints: ['while: test at the top, may run 0 times.', 'do-while: test at the bottom, runs at least once.', 'for: init, test, body, step, jump back.', 'LOOP target: ECX ← ECX − 1; jump if ECX ≠ 0.', 'switch: a chain of CMP/JE, or a table of addresses.'],
    formula: ['LOOP: ECX ← ECX − 1; if ECX ≠ 0 jump'],
    worked: { title: 'while (ebx <= val1) { ebx += 5; val1-- }', question: 'ebx = 0, val1 = 12. Final ebx?', approach: ['Trace each pass.'], steps: ['0 ≤ 12 → ebx 5, val1 11', '5 ≤ 11 → ebx 10, val1 10', '10 ≤ 10 → ebx 15, val1 9', '15 > 9 → exit. EBX = 15'], practice: { q: 'mov ecx, 0 / L: loop L. How many iterations?', a: '2³² = 4,294,967,296 (ECX wraps to FFFFFFFFh first).' } },
    mistakes: ['Starting LOOP with ECX = 0.', 'Changing ECX inside a LOOP body.', 'Testing a while condition at the bottom (that is a do-while).'],
    quiz: [
      { q: 'mov ecx, 5 / L: … loop L. Iterations?', answer: '5', explain: 'ECX 5 → 0.' },
      { q: 'Which loop always runs at least once?', options: ['while', 'for', 'do-while', 'none'], answer: 2, explain: 'The test is at the end.' },
      { q: 'LOOP decrements ECX…', options: ['after jumping', 'before testing', 'only if ZF = 1', 'never'], answer: 1, explain: 'Decrement, then test.' },
      { q: 'Which register does LOOP use?', options: ['EAX', 'EBX', 'ECX', 'EDX'], answer: 2, explain: 'ECX is the counter.' },
    ],
    tags: ['loop', 'while', 'for', 'switch'],
  },
]
