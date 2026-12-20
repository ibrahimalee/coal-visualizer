import type { Topic } from '../types'
import { S } from '../samples'

export const A6: Topic[] = [
  {
    slug: 'a6/stack-frames', unit: 'A6', title: 'Stack frames & EBP', loc: 'stack',
    oneLiner: 'A stack frame is the block of stack a procedure call uses: arguments, return address, saved EBP and locals, all reached at fixed offsets from EBP.',
    widgets: [{ key: 'StackFrame', title: 'Stack frame builder' }],
    sections: [
      { heading: 'By value vs by reference', code: { title: 'ByValRef.asm', code: S.byValRef }, body: ['By value: the procedure gets a copy (push val1). By reference: it gets the address (push OFFSET val1) and can change the original.'] },
      { heading: 'ArrayFill', code: { title: 'ArrayFill.asm', code: S.arrayFill } },
    ],
    keyPoints: ['Prologue: push ebp / mov ebp, esp.', '[EBP+4] = return address, [EBP+8] = last pushed argument, [EBP+12] = the one before.', 'Locals are below EBP: [EBP−4], [EBP−8] …', 'EBP stays fixed during the call, so offsets do not change when ESP moves.'],
    formula: ['args: [EBP+8], [EBP+12] … · locals: [EBP−4] …'],
    worked: { title: 'Offsets in AddTwo', question: 'push val2 / push val1 / call AddTwo. Inside, after push ebp / mov ebp, esp, where are val1 and val2?', approach: ['Draw the stack from the top down.'], steps: ['[EBP] = saved EBP', '[EBP+4] = return address', '[EBP+8] = val1 (pushed last)', '[EBP+12] = val2'], practice: { q: 'In ArrayFill, what is at [EBP+12]?', a: 'The offset of the array (pushed first).' } },
    mistakes: ['Using [EBP+4] for the first argument (that is the return address).', 'Forgetting pop ebp before RET.'],
    quiz: [
      { q: 'After the prologue, [EBP+4] holds…', options: ['first argument', 'return address', 'saved EBP', 'a local'], answer: 1, explain: 'CALL pushed it just before EBP.' },
      { q: 'First local variable is at…', answer: ['[ebp-4]', 'ebp-4', '[EBP-4]'], explain: 'Just below the saved EBP.' },
      { q: 'push OFFSET val1 passes val1…', options: ['by value', 'by reference'], answer: 1, explain: 'The address.' },
      { q: 'Why use EBP instead of ESP to reach arguments?', options: ['EBP is faster', 'EBP does not move during the procedure', 'ESP cannot address memory', 'tradition only'], answer: 1, explain: 'ESP changes with every push/pop.' },
    ],
    tags: ['stack frame', 'EBP', 'by reference'],
  },
  {
    slug: 'a6/cleanup', unit: 'A6', title: 'Cleaning up the stack: RET n vs ADD ESP', loc: 'stack',
    oneLiner: 'After a call the arguments must be removed: in STDCALL the procedure does it with RET n, in the C convention the caller does it with ADD ESP, n.',
    widgets: [{ key: 'Debugger', props: { code: S.addTwo, title: 'AddTwo.asm', compact: true, show: ['stack', 'regs'] }, title: 'C vs STDCALL' }],
    sections: [
      { heading: 'Your turn: Difference', code: { title: 'Difference.asm', code: S.difference } },
      { heading: 'Test(i, j, 1) with ESP offsets', code: { title: 'Test.asm', code: S.testProc } },
    ],
    keyPoints: ['RET n pops the return address, then adds n to ESP.', 'STDCALL (Windows API): callee cleans up with RET n.', 'C: caller cleans up with ADD ESP, n (allows variable argument counts).', 'n = 4 × number of DWORD arguments.'],
    formula: ['RET n: EIP ← POP; ESP ← ESP + n'],
    worked: { title: 'Difference(14, 30)', question: 'push 14 / push 30 / call Difference. What is returned, and what cleans up the stack?', approach: ['Find each argument\'s offset.'], steps: ['[EBP+8] = 30 (pushed last), [EBP+12] = 14', 'mov eax, [ebp+8] / sub eax, [ebp+12] → 30 − 14 = 16', 'ret 8 removes both arguments'], practice: { q: 'Test(i, j, 1) pushes 3 arguments. What RET is needed?', a: 'ret 12.' } },
    mistakes: ['Using plain RET in STDCALL (the stack is left unbalanced).', 'Both caller and callee cleaning up (removes too much).'],
    quiz: [
      { q: 'Three DWORD arguments, callee cleanup: which RET?', answer: ['ret 12', 'RET 12'], explain: '3 × 4.' },
      { q: 'Who cleans up in the C convention?', options: ['callee', 'caller', 'the OS', 'nobody'], answer: 1, explain: 'ADD ESP after the call.' },
      { q: 'Difference(14, 30) returns…', answer: '16', explain: '30 − 14.' },
      { q: 'Why can C functions like printf take a variable number of arguments?', options: ['the callee knows the count', 'the caller cleans up, so only it needs to know the count', 'they use registers', 'they use RET n'], answer: 1, explain: 'The caller pushed them, the caller removes them.' },
    ],
    tags: ['RET n', 'stdcall', 'cdecl', 'cleanup'],
  },
  {
    slug: 'a6/locals', unit: 'A6', title: 'Local variables, LOCAL, ENTER/LEAVE, LEA', loc: 'stack',
    oneLiner: 'Local variables live in the stack frame below EBP; MASM\'s LOCAL directive and ENTER/LEAVE create that space, and LEA gets a local\'s address at run time.',
    widgets: [{ key: 'Debugger', props: { code: S.locals, title: 'Locals.asm', compact: true, show: ['stack', 'regs'] }, title: 'Locals at [EBP-4], [EBP-8]' }],
    sections: [{ heading: 'LOCAL and ENTER/LEAVE', code: { title: 'LocalDir.asm', code: S.localDir }, body: ['`LOCAL x:DWORD, y:DWORD` makes MASM emit push ebp / mov ebp, esp / add esp, −8, and LEAVE before RET. ENTER 8, 0 and LEAVE do the same by hand.', '`lea esi, [ebp-8]` works; `mov esi, OFFSET [ebp-8]` is an error because OFFSET needs an address known when assembling.'] }],
    keyPoints: ['sub esp, n reserves n bytes of locals.', 'mov esp, ebp (or LEAVE) frees them.', 'LOCAL name:type declares locals by name.', 'ENTER n, 0 = push ebp / mov ebp, esp / sub esp, n.', 'LEA computes an address at run time; OFFSET only at assembly time.'],
    formula: ['ENTER n,0 ≡ push ebp; mov ebp,esp; sub esp,n', 'LEAVE ≡ mov esp,ebp; pop ebp'],
    worked: { title: 'void Test(int i) { int k; k = i + 9; }', question: 'Translate with a local k.', approach: ['Reserve 4 bytes; k is [EBP−4]; i is [EBP+8].'], steps: ['push ebp / mov ebp, esp / sub esp, 4', 'mov DWORD PTR [ebp-4], 9', 'mov eax, [ebp+8] / add [ebp-4], eax → k = 14 for i = 5', 'mov esp, ebp / pop ebp / ret 4'], practice: { q: 'Why is OFFSET wrong for a local?', a: 'A local\'s address depends on EBP at run time; OFFSET is fixed when assembling.' } },
    mistakes: ['Forgetting to free locals before pop ebp.', 'Using OFFSET on a stack variable.', 'Expecting locals to keep their value between calls.'],
    quiz: [
      { q: 'Two DWORD locals need…', options: ['sub esp, 2', 'sub esp, 4', 'sub esp, 8', 'add esp, 8'], answer: 2, explain: '2 × 4 bytes.' },
      { q: 'LEAVE is equivalent to…', options: ['pop ebp', 'mov esp, ebp / pop ebp', 'ret', 'add esp, 4'], answer: 1, explain: 'Restore ESP then EBP.' },
      { q: 'Which gets the address of [ebp-8]?', options: ['mov esi, OFFSET [ebp-8]', 'lea esi, [ebp-8]', 'mov esi, [ebp-8]', 'push [ebp-8]'], answer: 1, explain: 'LEA.' },
      { q: 'In MySub2, y is at…', answer: ['[ebp-8]', 'ebp-8'], explain: 'Second local.' },
    ],
    tags: ['local', 'LEA', 'ENTER', 'LEAVE'],
  },
  {
    slug: 'a6/recursion', unit: 'A6', title: 'Recursion', loc: 'stack',
    oneLiner: 'A recursive procedure calls itself; each call gets its own stack frame, and a base case stops the chain so the calls can return one by one.',
    widgets: [{ key: 'Recursion', title: 'Recursion visualiser' }],
    sections: [{ heading: 'Programs', code: { title: 'Factorial.asm', code: S.factorial } }, { heading: 'CalcSum', code: { title: 'CalcSum.asm', code: S.calcSum }, body: ['A recursive procedure is a cycle in the call graph: CalcSum calls CalcSum. For 12! the slide shows 13 stacked frames (n = 12 down to 0), each 12 bytes; then the returns multiply 1 × 1 × 2 × … × 12 = 479,001,600.'] }],
    keyPoints: ['Every recursive procedure needs a base case.', 'Each call pushes its own parameter, return address and saved EBP.', 'Factorial uses 12 bytes of stack per call.', 'Too deep a recursion overflows the stack.'],
    formula: ['n! = n × (n − 1)!, 0! = 1', 'stack ≈ 12 bytes × (n + 1)'],
    worked: { title: 'Factorial(3)', question: 'Trace the calls and returns of Factorial(3).', approach: ['Calls go down until n = 0, then results multiply on the way back.'], steps: ['Factorial(3) → Factorial(2) → Factorial(1) → Factorial(0)', 'n = 0: return EAX = 1', 'back in n = 1: EAX = 1 × 1 = 1', 'n = 2: EAX = 1 × 2 = 2', 'n = 3: EAX = 2 × 3 = 6'], practice: { q: 'How many bytes of stack does Factorial(12) use at its deepest point?', a: '13 frames (12 down to 0) × 12 bytes = 156 bytes.' } },
    mistakes: ['Missing the base case (endless recursion → stack overflow).', 'Using a global variable instead of the parameter on the stack.'],
    quiz: [
      { q: 'Factorial(5) returns…', answer: '120', explain: '5 × 4 × 3 × 2 × 1.' },
      { q: 'CalcSum with ECX = 5 returns…', answer: '15', explain: '5 + 4 + 3 + 2 + 1.' },
      { q: 'Bytes per Factorial frame?', answer: '12', explain: 'Parameter + return address + saved EBP.' },
      { q: 'What stops recursion?', options: ['RET', 'the base case', 'the stack', 'LOOP'], answer: 1, explain: 'A condition with no further call.' },
    ],
    tags: ['recursion', 'factorial', 'CalcSum'],
  },
]
