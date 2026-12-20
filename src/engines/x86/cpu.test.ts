import { describe, expect, it } from 'vitest'
import { CPU } from './cpu'
import { parse } from './parse'

const wrap = (code: string, data = '') => `INCLUDE Irvine32.inc\n.data\n${data}\n.code\nmain PROC\n${code}\n exit\nmain ENDP\nEND main`
const run = (code: string, data = '', input: string[] = []) => { const c = new CPU(wrap(code, data), input); c.run(); return c }
const f = (c: CPU) => ({ CF: c.getFlag('CF'), OF: c.getFlag('OF'), SF: c.getFlag('SF'), ZF: c.getFlag('ZF'), AF: c.getFlag('AF'), PF: c.getFlag('PF') })

describe('flags (L07 slide examples)', () => {
  it('mov al,7Fh / add al,1 → OF=1 SF=1 CF=0 ZF=0', () => {
    const c = run('mov al,7Fh\n add al,1')
    expect(c.getReg('al')).toBe(0x80)
    expect(f(c)).toMatchObject({ OF: 1, SF: 1, CF: 0, ZF: 0, AF: 1, PF: 0 })
  })
  it('mov al,0FFh / add al,1 → AL=00 CF=1 OF=0 SF=0 ZF=1 AF=1 PF=1', () => {
    expect(f(run('mov al,0FFh\n add al,1'))).toEqual({ CF: 1, OF: 0, SF: 0, ZF: 1, AF: 1, PF: 1 })
  })
  it('then sub al,1 → AL=FF CF=1 OF=0 SF=1 ZF=0 AF=1 PF=1', () => {
    const c = run('mov al,0FFh\n add al,1\n sub al,1')
    expect(c.getReg('al')).toBe(0xff)
    expect(f(c)).toEqual({ CF: 1, OF: 0, SF: 1, ZF: 0, AF: 1, PF: 1 })
  })
  it('mov al,26h / sub al,95h → AL=91h CF=1 OF=1 SF=1 ZF=0 AF=0 PF=0', () => {
    const c = run('mov al,26h\n sub al,95h')
    expect(c.getReg('al')).toBe(0x91)
    expect(f(c)).toEqual({ CF: 1, OF: 1, SF: 1, ZF: 0, AF: 0, PF: 0 })
  })
  it('INC/DEC/NEG on SBYTE B=-1, C=127', () => {
    const c = new CPU(wrap('inc B', 'B SBYTE -1\nC SBYTE 127')); c.run()
    expect(f(c)).toMatchObject({ OF: 0, SF: 0, ZF: 1, AF: 1, PF: 1 })
    const d = run('stc\n inc C', 'C SBYTE 127')
    expect(f(d)).toMatchObject({ CF: 1, OF: 1, SF: 1, ZF: 0, PF: 0 }) // CF untouched by INC
    const e = run('inc C\n neg C', 'C SBYTE 127')
    expect(f(e)).toEqual({ CF: 1, OF: 1, SF: 1, ZF: 0, AF: 0, PF: 0 })
  })
  it('CMP flags (L17): equal, below, above, signed', () => {
    expect(f(run('mov al,5\n cmp al,5')).ZF).toBe(1)
    expect(f(run('mov al,4\n cmp al,5')).CF).toBe(1)
    expect(f(run('mov al,6\n cmp al,5'))).toMatchObject({ ZF: 0, CF: 0 })
    const g = f(run('mov al,5\n cmp al,-2')); expect(g.SF).toBe(g.OF)
    const l = f(run('mov al,-1\n cmp al,5')); expect(l.SF).not.toBe(l.OF)
  })
})

describe('data transfer', () => {
  it('MOVZX / MOVSX with BL=8Fh', () => {
    expect(run('mov bl,8Fh\n movzx ax,bl').getReg('ax')).toBe(0x008f)
    expect(run('mov bl,8Fh\n movsx ax,bl').getReg('ax')).toBe(0xff8f)
  })
  it('little endian and PTR (L05)', () => {
    const c = run('mov al,BYTE PTR dval\n mov bx,WORD PTR dval\n mov ecx,DWORD PTR array', 'dval DWORD 12345678h\narray BYTE 00h,10h,20h,30h')
    expect(c.getReg('al')).toBe(0x78); expect(c.getReg('bx')).toBe(0x5678); expect(c.getReg('ecx')).toBe(0x30201000)
  })
  it('rejects mov mem,mem and size mismatch', () => {
    expect(run('mov bVal,count', 'count BYTE 100\nbVal BYTE 20').haltReason).toMatch(/Memory-to-memory/)
    expect(run('mov esi,wVal', 'wVal WORD 2').haltReason).toMatch(/size mismatch/)
  })
  it('Evaluate this: sum of three words in EAX', () => {
    const c = run('movzx eax,array\n movzx ebx,array[2]\n add eax,ebx\n movzx ebx,array[4]\n add eax,ebx', 'array WORD 890Fh,1276h,0AF5Bh')
    expect(c.getReg('eax')).toBe(0x890f + 0x1276 + 0xaf5b)
  })
  it('64-bit addition with ADC', () => {
    const c = run('mov eax,0FFFFFFFFh\n mov ebx,1\n mov ecx,1\n mov edx,2\n add eax,ecx\n adc ebx,edx')
    expect(c.getReg('eax')).toBe(0); expect(c.getReg('ebx')).toBe(4)
  })
})

describe('data operators & layout', () => {
  const data = 'array1 WORD 30 DUP(?),0,0\narray2 WORD 5 DUP(3 DUP(?))\narray3 DWORD 1,2,3,4\ndigitStr BYTE "12345678",0'
  it('LENGTHOF / SIZEOF (L05)', () => {
    const p = parse(wrap('nop', data))
    const s = (n: string) => p.dataSyms.get(n)!
    expect([s('array1').lengthof, s('array2').lengthof, s('array3').lengthof, s('digitstr').lengthof]).toEqual([32, 15, 4, 9])
    expect([s('array1').sizeof, s('array2').sizeof, s('array3').sizeof, s('digitstr').sizeof]).toEqual([64, 30, 16, 9])
  })
  it('multi-line declarations', () => {
    expect(parse(wrap('nop', 'array WORD 10,20,\n 30,40,\n 50,60')).dataSyms.get('array')!).toMatchObject({ lengthof: 6, sizeof: 12 })
    expect(parse(wrap('nop', 'array WORD 10,20\n WORD 30,40\n WORD 50,60')).dataSyms.get('array')!).toMatchObject({ lengthof: 2, sizeof: 4 })
  })
  it('OFFSET and ALIGN', () => {
    const p = parse(wrap('nop', 'bVal BYTE ?\nwVal WORD ?\ndVal DWORD ?\ndVal2 DWORD ?'))
    expect(['bval', 'wval', 'dval', 'dval2'].map((n) => p.dataSyms.get(n)!.addr)).toEqual([0x404000, 0x404001, 0x404003, 0x404007])
    const q = parse(wrap('nop', 'b1 BYTE ?\nALIGN 2\nw1 WORD ?\nw2 WORD ?\nALIGN 4\nd1 DWORD ?\nd2 DWORD ?'))
    expect(['w1', 'w2', 'd1', 'd2'].map((n) => q.dataSyms.get(n)!.addr)).toEqual([0x404002, 0x404004, 0x404008, 0x40400c])
  })
  it('DUP forms', () => {
    const p = parse(wrap('nop', 'var3 BYTE 4 DUP("STACK")\nvar4 BYTE 10,3 DUP(0),20'))
    expect(p.dataSyms.get('var3')!.sizeof).toBe(20)
    expect(p.layout[1].bytes).toEqual([10, 0, 0, 0, 20])
  })
  it('symbolic constants = and EQU, $ - array', () => {
    const c = run('mov eax,COUNT\n mov ebx,LEN', 'list BYTE 1,2,3,4\nLEN = ($ - list)\nCOUNT = 500')
    expect(c.getReg('eax')).toBe(500); expect(c.getReg('ebx')).toBe(4)
  })
})

describe('control flow & procedures', () => {
  it('AddSub example → EAX = 30000h', () => {
    expect(run('mov eax,10000h\n add eax,40000h\n sub eax,20000h').getReg('eax')).toBe(0x30000)
  })
  it('LOOP sums 1..10', () => {
    expect(run('mov eax,0\n mov ecx,10\nL1: add eax,ecx\n loop L1').getReg('eax')).toBe(55)
  })
  it('signed vs unsigned jumps', () => {
    expect(run('mov eax,0\n mov bl,0FFh\n cmp bl,1\n ja big\n jmp done\nbig: mov eax,1\ndone:').getReg('eax')).toBe(1)
    expect(run('mov eax,0\n mov bl,0FFh\n cmp bl,1\n jg big\n jmp done\nbig: mov eax,1\ndone:').getReg('eax')).toBe(0)
  })
  it('CALL/RET, stack params, RET n (Difference: 30 - 14 = 16)', () => {
    const src = `INCLUDE Irvine32.inc\n.code\nmain PROC\n push 14\n push 30\n call Difference\n exit\nmain ENDP\nDifference PROC\n push ebp\n mov ebp,esp\n mov eax,[ebp+8]\n sub eax,[ebp+12]\n pop ebp\n ret 8\nDifference ENDP\nEND main`
    const c = new CPU(src); c.run()
    expect(c.getReg('eax')).toBe(16); expect(c.esp).toBe(0x0012ffc4)
  })
  it('USES generates push/pop', () => {
    const src = `INCLUDE Irvine32.inc\n.data\narr DWORD 1,2,3\n.code\nmain PROC\n mov esi,OFFSET arr\n mov ecx,LENGTHOF arr\n call ArraySum\n exit\nmain ENDP\nArraySum PROC USES esi ecx\n mov eax,0\nL1: add eax,[esi]\n add esi,4\n loop L1\n ret\nArraySum ENDP\nEND main`
    const c = new CPU(src); c.run()
    expect(c.getReg('eax')).toBe(6); expect(c.getReg('ecx')).toBe(3); expect(c.getReg('esi')).toBe(0x404000)
  })
  it('recursive Factorial(5) = 120, 12 bytes per frame', () => {
    const src = `INCLUDE Irvine32.inc\n.code\nmain PROC\n push 5\n call Factorial\n exit\nmain ENDP\nFactorial PROC\n push ebp\n mov ebp,esp\n mov eax,[ebp+8]\n cmp eax,0\n ja L1\n mov eax,1\n jmp L2\nL1: dec eax\n push eax\n call Factorial\nReturnFact: mov ebx,[ebp+8]\n mul ebx\nL2: pop ebp\n ret 4\nFactorial ENDP\nEND main`
    const c = new CPU(src); let minEsp = c.esp
    while (!c.done) { c.step(); minEsp = Math.min(minEsp, c.esp) }
    expect(c.getReg('eax')).toBe(120)
    expect(0x0012ffc4 - minEsp).toBe(12 * 6) // 6 frames (n = 5..0)
  })
  it('LOCAL variables and LEA', () => {
    const src = `INCLUDE Irvine32.inc\n.code\nmain PROC\n call MySub\n exit\nmain ENDP\nMySub PROC\n LOCAL x:DWORD, y:DWORD\n mov x,10\n mov y,20\n mov eax,x\n add eax,y\n lea esi,y\n ret\nMySub ENDP\nEND main`
    const c = new CPU(src); c.run()
    expect(c.getReg('eax')).toBe(30); expect(c.esp).toBe(0x0012ffc4)
  })
  it('PUSHAD/POPAD restores registers', () => {
    const c = run('mov eax,1\n mov ebx,2\n pushad\n mov eax,9\n mov ebx,9\n popad')
    expect(c.getReg('eax')).toBe(1); expect(c.getReg('ebx')).toBe(2)
  })
  it('step back undoes an instruction', () => {
    const c = new CPU(wrap('mov eax,5\n push eax\n add eax,3'))
    c.step(); c.step(); c.step()
    expect(c.getReg('eax')).toBe(8)
    c.stepBack(); c.stepBack()
    expect(c.getReg('eax')).toBe(5); expect(c.esp).toBe(0x0012ffc4)
  })
})

describe('MUL/DIV/shifts (Irvine ch 7)', () => {
  it('MUL 8/32 and CF/OF', () => {
    const a = run('mov al,5h\n mov bl,10h\n mul bl'); expect(a.getReg('ax')).toBe(0x50); expect(a.getFlag('CF')).toBe(0)
    const b = run('mov eax,12345h\n mov ebx,10000h\n mul ebx'); expect(b.getReg('edx')).toBe(0x1); expect(b.getReg('eax')).toBe(0x23450000); expect(b.getFlag('CF')).toBe(1)
  })
  it('IMUL forms', () => {
    expect(run('mov al,48\n mov bl,4\n imul bl').getFlag('OF')).toBe(1)
    expect(run('mov ebx,-5\n imul eax,ebx,3').getReg('eax')).toBe(0xfffffff1)
  })
  it('DIV / IDIV and CDQ', () => {
    const d = run('mov dx,0\n mov ax,8003h\n mov cx,100h\n div cx'); expect(d.getReg('ax')).toBe(0x80); expect(d.getReg('dx')).toBe(3)
    const i = run('mov eax,-48\n cdq\n mov ebx,5\n idiv ebx'); expect(i.getReg('eax')).toBe(0xfffffff7); expect(i.getReg('edx')).toBe(0xfffffffd)
    expect(run('mov ax,1000h\n mov bl,10h\n div bl').haltReason).toMatch(/Divide error/)
  })
  it('shifts and rotates', () => {
    expect(run('mov al,8Fh\n shl al,1').getFlag('CF')).toBe(1)
    expect(run('mov al,0F0h\n sar al,1').getReg('al')).toBe(0xf8)
    expect(run('mov al,40h\n rol al,2').getReg('al')).toBe(0x01)
    expect(run('stc\n mov al,0\n rcr al,1').getReg('al')).toBe(0x80)
  })
})

describe('Irvine32 output', () => {
  it('WriteBin / WriteDec / WriteHex of 35 (L13 Example 3)', () => {
    const c = run('mov eax,IntVal\n call WriteBin\n call Crlf\n call WriteDec\n call Crlf\n call WriteHex\n call Crlf', 'IntVal = 35')
    expect(c.out).toBe('0000 0000 0000 0000 0000 0000 0010 0011\n35\n00000023\n')
  })
  it('WriteString / WriteInt / ReadInt', () => {
    const c = run('mov edx,OFFSET str1\n call WriteString\n call ReadInt\n neg eax\n call WriteInt', 'str1 BYTE "n? ",0', ['12'])
    expect(c.out).toBe('n? 12\n-12')
  })
})
