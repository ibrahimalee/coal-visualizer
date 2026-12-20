import type { CodeSample } from './types'

/** Wrap code in the Irvine32 flat-model template used in the course. */
export function program(data: string, code: string, procs = '', comment = ''): string {
  return `${comment ? `; ${comment}\n` : ''}INCLUDE Irvine32.inc

.data
${data.trim() ? data.replace(/^\n+|\n+$/g, '') : '    ; (no variables)'}

.code
main PROC
${code.replace(/^\n+|\n+$/g, '')}
    exit
main ENDP
${procs ? '\n' + procs.replace(/^\n+|\n+$/g, '') + '\n' : ''}
END main
`
}

export const S = {
  addSub: program('', `    mov  eax, 10000h      ; EAX = 10000h
    add  eax, 40000h      ; EAX = 50000h
    sub  eax, 20000h      ; EAX = 30000h
    call DumpRegs         ; display registers`, '', 'AddSub: adds and subtracts 32-bit integers'),
  addSub2: program(`val1   DWORD 10000h
val2   DWORD 40000h
val3   DWORD 20000h
result DWORD ?`, `    mov  eax, val1        ; start with 10000h
    add  eax, val2        ; add 40000h
    sub  eax, val3        ; subtract 20000h
    mov  result, eax      ; store the result (30000h)
    call DumpRegs`, '', 'AddSub2: same calculation using variables'),
  flags: program('', `    mov  al, 0FFh         ; AL = -1
    add  al, 1            ; AL = 00h  CF=1 OF=0 SF=0 ZF=1 AF=1 PF=1
    sub  al, 1            ; AL = FFh  CF=1 OF=0 SF=1 ZF=0 AF=1 PF=1
    mov  al, +127         ; AL = 7Fh
    add  al, 1            ; AL = 80h  CF=0 OF=1 SF=1 ZF=0 AF=1 PF=0
    mov  al, 26h
    sub  al, 95h          ; AL = 91h  CF=1 OF=1 SF=1 ZF=0 AF=0 PF=0`, '', 'L07 flag examples (each comment belongs to its own line)'),
  incDec: program(`B SBYTE -1               ; 0FFh
C SBYTE 127              ; 7Fh`, `    inc  B                ; B = 0     OF=0 SF=0 ZF=1 AF=1 PF=1
    dec  B                ; B = -1    OF=0 SF=1 ZF=0 AF=1 PF=1
    inc  C                ; C = -128  OF=1 SF=1 ZF=0 AF=1 PF=0
    neg  C                ; C = -128  CF=1 OF=1 SF=1 ZF=0 AF=0 PF=0`, '', 'INC, DEC and NEG (L07)'),
  movExamples: program(`count BYTE 100
bVal  BYTE 20
wVal  WORD 2
dVal  DWORD 5`, `    mov  bl, count        ; bl = count = 100
    mov  ax, wVal         ; ax = wVal = 2
    mov  count, al        ; count = al = 2
    mov  eax, dVal        ; eax = dVal = 5
    ; Assembler would reject:  mov ds,45 / mov esi,wVal / mov eip,dVal
    ;                          mov 25,bVal / mov bVal,count`, '', 'MOV examples (L07)'),
  extend: program(`var1 DWORD 10000000h
var2 DWORD 20000000h`, `    mov   bl, 8Fh
    movzx ax, bl          ; AX = 008Fh (zero extension)
    movsx ax, bl          ; AX = FF8Fh (sign extension)
    mov   ebx, 0AAAAh
    xchg  ah, al          ; exchange 8-bit regs
    xchg  ax, bx          ; exchange 16-bit regs
    xchg  eax, ebx        ; exchange 32-bit regs
    xchg  var1, ebx       ; exchange mem, reg`, '', 'MOVZX, MOVSX and XCHG (L07)'),
  endian: program(`x     DWORD 01234567h
dval  DWORD 12345678h
array BYTE 00h,10h,20h,30h`, `    mov  al, BYTE PTR dval    ; al = 78h  (lowest address holds the lowest byte)
    mov  ax, WORD PTR dval    ; ax = 5678h
    mov  eax, DWORD PTR array ; eax = 30201000h
    mov  esi, OFFSET x        ; look at x in memory: 67 45 23 01`, '', 'Little endian and PTR (L05/L07)'),
  evaluate: program(`array WORD 890Fh,1276h,0AF5Bh`, `    ; Solution 1: accumulate in AX (the sum overflows 16 bits!)
    mov   ax, array
    add   ax, [array+2]
    add   ax, [array+4]
    ; Solution 2: accumulate in EAX
    movzx eax, array          ; error to say: mov eax,array
    movzx ebx, array[2]       ; use movsx for signed integers
    add   eax, ebx            ; error to say: add eax,array[2]
    movzx ebx, array[4]
    add   eax, ebx            ; EAX = 00014AE0h`, '', 'Evaluate this: add three words (L07)'),
  adc64: program('', `    mov  eax, 0FFFFFFFFh      ; first 64-bit number in EBX:EAX
    mov  ebx, 00000001h
    mov  ecx, 00000001h      ; second 64-bit number in EDX:ECX
    mov  edx, 00000002h
    add  eax, ecx            ; add lower 32 bits (CF = 1)
    adc  ebx, edx            ; add upper 32 bits + carry
    ; 64-bit result in EBX:EAX = 00000004:00000000`, '', '64-bit addition with ADC (L07)'),
  boolean: program('', `    mov  al, 00111011b
    and  al, 00001111b        ; AL = 00001011b (upper bits cleared)
    mov  al, 00111011b
    or   al, 00001111b        ; AL = 00111111b (lower bits set)
    mov  al, 00111011b
    xor  al, 00001111b        ; AL = 00110100b (lower bits inverted)
    mov  al, 00111011b
    not  al                   ; AL = 11000100b`, '', 'AND, OR, XOR, NOT (L17)'),
  boolApps: program(`wordVal WORD 1234h
msgEven BYTE "even",0
msgOdd  BYTE "odd",0`, `    mov  al, 'a'              ; AL = 01100001b
    and  al, 11011111b        ; AL = 01000001b = 'A'
    call WriteChar
    mov  al, 6                ; AL = 00000110b
    or   al, 00110000b        ; AL = 00110110b = '6'
    call WriteChar
    call Crlf
    mov  ax, wordVal          ; even test
    and  ax, 1                ; low bit set?
    jz   EvenValue            ; jump if Zero flag set
    mov  edx, OFFSET msgOdd
    jmp  Show
EvenValue:
    mov  edx, OFFSET msgEven
Show:
    call WriteString
    call Crlf`, '', 'Boolean applications (L17)'),
  cmp: program('', `    mov  al, 5
    cmp  al, 5                ; ZF = 1 (equal)
    mov  al, 4
    cmp  al, 5                ; CF = 1 (4 < 5 unsigned)
    mov  al, 6
    cmp  al, 5                ; ZF = 0, CF = 0 (6 > 5)
    mov  al, 5
    cmp  al, -2               ; signed: SF == OF  (5 > -2)
    mov  al, -1
    cmp  al, 5                ; signed: SF != OF  (-1 < 5)
    mov  al, 00000010b
    test al, 00000011b        ; ZF = 0 → bit 0 or bit 1 is set`, '', 'CMP and TEST flag outcomes (L17)'),
  jumps: program(`Large WORD ?
Small WORD ?`, `    mov  ax, 0FFFFh           ; unsigned 65535, signed -1
    mov  bx, 1
    ; copy the larger UNSIGNED value into Large
    mov  Large, bx
    cmp  ax, bx
    jna  Next1
    mov  Large, ax            ; taken: 65535 > 1
Next1:
    ; copy the smaller SIGNED value into Small
    mov  Small, ax
    cmp  bx, ax
    jnl  Next2
    mov  Small, bx
Next2:
    movzx eax, Large
    call WriteDec
    call Crlf
    movsx eax, Small
    call WriteInt
    call Crlf`, '', 'Unsigned vs signed jumps (L10)'),
  ifElse: program(`var1 SDWORD 5
var2 SDWORD 9
var3 SDWORD ?
var4 SDWORD ?`, `    ; if (var1 <= var2) var3 = 10; else { var3 = 6; var4 = 7; }
    mov  eax, var1
    cmp  eax, var2
    jle  L1
    mov  var3, 6
    mov  var4, 7
    jmp  L2
L1: mov  var3, 10
L2: mov  eax, var3
    call WriteInt`, '', 'if-else, signed (L10 your turn)'),
  compound: program('', `    ; if (ebx <= ecx && ecx > edx) { eax = 5; edx = 6; }  (unsigned)
    mov  ebx, 2
    mov  ecx, 7
    mov  edx, 3
    cmp  ebx, ecx
    ja   next                 ; first condition false → skip
    cmp  ecx, edx
    jbe  next                 ; second condition false → skip
    mov  eax, 5
    mov  edx, 6
next:
    call DumpRegs`, '', 'Compound AND condition (L10 your turn)'),
  whileLoop: program(`val1 DWORD 12`, `    ; while (ebx <= val1) { ebx = ebx + 5; val1 = val1 - 1; }
    mov  ebx, 0
top: cmp  ebx, val1          ; check loop condition
    ja   next                 ; false? exit loop
    add  ebx, 5               ; body of loop
    dec  val1
    jmp  top                  ; repeat the loop
next:
    mov  eax, ebx
    call WriteDec`, '', 'while loop (L10 your turn)'),
  loopSum: program(`array DWORD 10, 20, 30, 40`, `    mov  esi, OFFSET array
    mov  ecx, LENGTHOF array  ; iterations known → LOOP with ECX
    mov  eax, 0
L1: add  eax, [esi]
    add  esi, TYPE array
    loop L1                   ; ECX = ECX - 1, jump if ECX != 0
    call WriteDec             ; 100`, '', 'LOOP instruction: iterations known (L10)'),
  stack: program('', `    push 6
    push 0A5h
    push 1
    push 2                    ; ESP has moved down 16 bytes
    pop  eax                  ; EAX = 2
    pop  ebx                  ; EBX = 1
    pushfd                    ; save EFLAGS
    popfd
    pushad                    ; EAX, ECX, EDX, EBX, ESP, EBP, ESI, EDI
    popad`, '', 'PUSH and POP step by step (L13)'),
  reverse: program(`aName BYTE "Abraham Lincoln",0
nameSize = ($ - aName) - 1`, `    ; push the name on the stack
    mov  ecx, nameSize
    mov  esi, 0
L1: movzx eax, aName[esi]     ; get character
    push eax                  ; push on stack
    inc  esi
    loop L1
    ; pop the name from the stack in reverse order
    mov  ecx, nameSize
    mov  esi, 0
L2: pop  eax                  ; get character
    mov  aName[esi], al       ; store in string
    inc  esi
    loop L2
    mov  edx, OFFSET aName
    call WriteString`, '', 'Reverse a string with the stack (Irvine ch 5)'),
  nested: program('', `    mov  ecx, 3               ; set outer loop count
L1: push ecx                  ; save outer loop count
    mov  ecx, 2               ; set inner loop count
L2: mov  al, '*'
    call WriteChar
    loop L2                   ; repeat the inner loop
    call Crlf
    pop  ecx                  ; restore outer loop count
    loop L1                   ; repeat the outer loop`, '', 'Nested loop saving ECX (L13)'),
  sumOf: program('', `    mov  eax, 10000h
    mov  ebx, 20000h
    mov  ecx, 30000h
    call SumOf                ; EAX = 60000h
    call WriteHex`, `;-----------------------------------------------
SumOf PROC
; Calculates and returns the sum of three 32-bit integers.
; Receives: EAX, EBX, ECX. Returns: EAX = sum
;-----------------------------------------------
    add  eax, ebx
    add  eax, ecx
    ret
SumOf ENDP`, 'SumOf procedure, CALL and RET (L13)'),
  nestedCalls: program('', `    call Sub1
    mov  eax, 1`, `Sub1 PROC
    call Sub2
    ret
Sub1 ENDP
Sub2 PROC
    call Sub3
    ret
Sub2 ENDP
Sub3 PROC
    mov  eax, 3               ; stack holds 3 return addresses here
    ret
Sub3 ENDP`, 'Nested procedure calls (L13)'),
  arraySum: program(`array DWORD 10000h, 20000h, 30000h, 40000h, 50000h
theSum DWORD ?`, `    mov  esi, OFFSET array    ; ESI points to array
    mov  ecx, LENGTHOF array  ; ECX = array count
    call ArraySum             ; calculate the sum
    mov  theSum, eax
    call WriteHex`, `;-----------------------------------------------------
ArraySum PROC USES esi ecx
; Computes the sum of an array of 32-bit integers.
; Receives: ESI = array offset, ECX = number of elements
; Returns:  EAX = sum
;-----------------------------------------------------
    mov  eax, 0               ; set the sum to zero
L1: add  eax, [esi]           ; add each integer to sum
    add  esi, 4               ; point to next integer
    loop L1                   ; repeat for array size
    ret
ArraySum ENDP`, 'ArraySum with register parameters and USES (L13/L14)'),
  sumStack: program(`v1 DWORD 7
v2 DWORD 5`, `    ; parameters via registers
    mov  eax, v1
    mov  ebx, v2
    call SUM_R                ; EAX = 12
    call WriteInt
    call Crlf
    ; parameters via the stack
    push v1
    push v2
    call SUM_S                ; EAX = 12
    add  esp, 8               ; caller removes the two arguments
    call WriteInt`, `SUM_R PROC
    add  eax, ebx
    ret
SUM_R ENDP
SUM_S PROC
    mov  eax, [esp+8]         ; v1 (pushed first)
    add  eax, [esp+4]         ; v2
    ret
SUM_S ENDP`, 'SUM via registers vs via stack (L14)'),
  badPush: program('', `    mov  eax, 1
    mov  ebx, 2
    mov  ecx, 3
    call SumOf                ; we expect EAX = 6 ...
    call WriteInt             ; ... but get +1`, `SumOf PROC                   ; sum of three integers
    push eax                  ; 1  (BUG: EAX is the return value)
    add  eax, ebx             ; 2
    add  eax, ecx             ; 3
    pop  eax                  ; 4  overwrites the sum!
    ret
SumOf ENDP`, 'When NOT to push a register (L13)'),
  irvine3: program(`IntVal = 35`, `    mov  eax, IntVal
    call WriteBin             ; display binary
    call Crlf
    call WriteDec             ; display decimal
    call Crlf
    call WriteHex             ; display hexadecimal
    call Crlf`, '', 'Irvine Example 3: binary, decimal, hex'),
  irvineIO: program(`prompt  BYTE "Enter a signed integer: ",0
fileName BYTE 80 DUP(0)
str1    BYTE "Assembly language is easy!",0Dh,0Ah,0
str2    BYTE "Color output is easy!",0`, `    call Clrscr
    mov  edx, OFFSET str1     ; Example 2a: embedded CR/LF
    call WriteString
    mov  edx, OFFSET prompt
    call WriteString
    call ReadInt              ; EAX = signed integer
    call WriteInt
    call Crlf
    mov  edx, OFFSET fileName ; Example 4: input a string
    mov  ecx, SIZEOF fileName - 1
    call ReadString
    mov  ecx, 3               ; Example 5: random integers 0-99
L1: mov  eax, 100
    call RandomRange
    call WriteInt
    call Crlf
    loop L1
    mov  eax, yellow + (blue * 16)   ; Example 6
    call SetTextColor
    mov  edx, OFFSET str2
    call WriteString
    call Crlf
    mov  eax, 500             ; Example 1
    call Delay
    call DumpRegs`, '', 'Irvine32 library examples 1, 2a, 4, 5, 6'),
  byValRef: program(`val1 DWORD 5
val2 DWORD 6`, `    push val2                 ; pass by VALUE: copies of 6 and 5
    push val1
    call ShowArgs
    push OFFSET val2          ; pass by REFERENCE: addresses
    push OFFSET val1
    call ShowArgs`, `ShowArgs PROC
    push ebp
    mov  ebp, esp
    mov  eax, [ebp+8]         ; first argument (value or address)
    mov  ebx, [ebp+12]        ; second argument
    pop  ebp
    ret  8                    ; callee removes 8 bytes of arguments
ShowArgs ENDP`, 'Pass by value vs by reference (L18)'),
  arrayFill: program(`count = 5
array WORD count DUP(?)`, `    push OFFSET array         ; [EBP+12] after the prologue
    push count                ; [EBP+8]
    call ArrayFill`, `ArrayFill PROC
    push ebp
    mov  ebp, esp
    pushad                    ; save registers
    mov  esi, [ebp+12]        ; offset of array
    mov  ecx, [ebp+8]         ; array length
L1: mov  eax, 10000h          ; get random 0 - FFFFh
    call RandomRange
    mov  [esi], ax            ; insert value in array
    add  esi, TYPE WORD       ; move to next element
    loop L1
    popad                     ; restore registers
    pop  ebp
    ret  8                    ; clean up the stack
ArrayFill ENDP`, 'ArrayFill: passing an array by reference (L18)'),
  addTwo: program(`val1 DWORD 5
val2 DWORD 6`, `    ; C convention: the CALLER removes the arguments
    push val2
    push val1
    call AddTwoC
    add  esp, 8
    ; STDCALL: the CALLED procedure removes them with RET 8
    push val2
    push val1
    call AddTwo`, `AddTwoC PROC
    push ebp
    mov  ebp, esp
    mov  eax, [ebp+12]
    add  eax, [ebp+8]
    pop  ebp
    ret
AddTwoC ENDP
AddTwo PROC
    push ebp
    mov  ebp, esp
    mov  eax, [ebp+12]        ; second argument
    add  eax, [ebp+8]         ; first argument
    pop  ebp
    ret  8
AddTwo ENDP`, 'Who removes parameters? C vs STDCALL (L18)'),
  difference: program('', `    push 14                   ; first argument
    push 30                   ; second argument
    call Difference           ; EAX = 16
    call WriteInt`, `Difference PROC
    push ebp
    mov  ebp, esp
    mov  eax, [ebp + 8]       ; second argument (30)
    sub  eax, [ebp + 12]      ; first argument (14)
    pop  ebp
    ret  8
Difference ENDP`, 'Your turn: Difference (L14/L18)'),
  testProc: program(`i DWORD ?
j DWORD ?`, `    mov  i, 25
    mov  j, 4
    push 1                    ; Test(i, j, 1)
    push j
    push i
    call Test1                ; EAX = 25 + 4 - 1 = 28
    call WriteInt`, `Test1 PROC
    mov  eax, [esp + 4]       ; get i
    add  eax, [esp + 8]       ; add j
    sub  eax, [esp + 12]      ; subtract 1
    ret  12                   ; free the 3 parameters
Test1 ENDP`, 'Test(i, j, 1) with ESP offsets and RET 12 (L14)'),
  locals: program('', `    push 5                    ; Test(5)
    call Test2                ; k = i + 9 = 14 in [EBP-4]
    call MySub`, `Test2 PROC                   ; void Test(int i) { int k; k = i + 9; }
    push ebp
    mov  ebp, esp
    sub  esp, 4               ; room for local k
    push eax
    mov  DWORD PTR [ebp-4], 9
    mov  eax, [ebp + 8]
    add  [ebp-4], eax         ; k = 14
    pop  eax
    mov  esp, ebp
    pop  ebp
    ret  4
Test2 ENDP
MySub PROC                   ; int x = 10, y = 20;
    push ebp
    mov  ebp, esp
    sub  esp, 8               ; create 2 DWORD locals
    mov  DWORD PTR [ebp-4], 10   ; x
    mov  DWORD PTR [ebp-8], 20   ; y
    lea  esi, [ebp-8]         ; address of y (OFFSET [ebp-8] would be an error)
    mov  esp, ebp
    pop  ebp
    ret
MySub ENDP`, 'Local variables and LEA (L14/L18)'),
  localDir: program('', `    call MySub2`, `MySub2 PROC
    LOCAL x:DWORD, y:DWORD    ; MASM generates push ebp / mov ebp,esp / add esp,-8
    mov  x, 10                ; [ebp-4]
    mov  y, 20                ; [ebp-8]
    mov  eax, x
    add  eax, y
    lea  esi, y               ; LEA works on locals, OFFSET does not
    ret                       ; MASM inserts LEAVE before RET
MySub2 ENDP
Sub3 PROC
    enter 8, 0                ; same frame using ENTER / LEAVE
    mov  DWORD PTR [ebp-4], 1
    leave
    ret
Sub3 ENDP`, 'LOCAL directive and ENTER/LEAVE (L18)'),
  calcSum: program('', `    mov  ecx, 5               ; count = 5
    mov  eax, 0               ; holds the sum
    call CalcSum              ; EAX = 15
    call WriteDec`, `CalcSum PROC
; Calculates the sum of a list of integers
; Receives: ECX = count. Returns: EAX = sum
    cmp  ecx, 0               ; check counter value
    jz   L2                   ; quit if zero
    add  eax, ecx             ; otherwise, add to sum
    dec  ecx                  ; decrement counter
    call CalcSum              ; recursive call
L2: ret
CalcSum ENDP`, 'Recursive CalcSum (L18)'),
  factorial: program('', `    push 5                    ; calculate 5!
    call Factorial            ; EAX = 120
    call WriteDec`, `Factorial PROC
    push ebp
    mov  ebp, esp
    mov  eax, [ebp+8]         ; get n
    cmp  eax, 0               ; n > 0?
    ja   L1                   ; yes: continue
    mov  eax, 1               ; no: return 1 as the value of 0!
    jmp  L2                   ; and return to the caller
L1: dec  eax
    push eax                  ; Factorial(n-1)
    call Factorial
; Instructions from here on execute when each recursive call returns.
ReturnFact:
    mov  ebx, [ebp+8]         ; get n
    mul  ebx                  ; EDX:EAX = EAX * EBX
L2: pop  ebp                  ; return EAX
    ret  4                    ; clean up stack
Factorial ENDP`, 'Recursive Factorial (L18)'),
  dataDefs: program(`value1 BYTE 'A'             ; character constant
value2 BYTE 0               ; smallest unsigned byte
value3 BYTE 255             ; largest unsigned byte
value4 SBYTE -128           ; smallest signed byte
value5 SBYTE +127           ; largest signed byte
value6 BYTE ?               ; uninitialized byte
list1  BYTE 10,20,30,40
word1  WORD 65535
word3  WORD "AB"
dword1 DWORD 0FFFFFFFFh
array4 SDWORD -3,-2,-1,0,1
str1   BYTE "Enter your name",0
var4   BYTE 10,3 DUP(0),20`, `    mov  esi, OFFSET value1
    mov  ecx, SIZEOF value1 + SIZEOF value2
    mov  eax, TYPE array4      ; 4
    mov  ebx, LENGTHOF array4  ; 5
    mov  edx, SIZEOF str1      ; 16`, '', 'Defining data (L05)'),
  operators: program(`bVal  BYTE ?
wVal  WORD ?
dVal  DWORD ?
dVal2 DWORD ?
array1 WORD 30 DUP(?),0,0
digitStr BYTE "12345678",0`, `    mov  esi, OFFSET bVal     ; ESI = 00404000h
    mov  esi, OFFSET wVal     ; ESI = 00404001h
    mov  esi, OFFSET dVal     ; ESI = 00404003h
    mov  esi, OFFSET dVal2    ; ESI = 00404007h
    mov  eax, TYPE dVal       ; 4
    mov  ecx, LENGTHOF array1 ; 32
    mov  ecx, SIZEOF array1   ; 64
    mov  ecx, LENGTHOF digitStr ; 9`, '', 'OFFSET, TYPE, LENGTHOF, SIZEOF (L05)'),
  shifts: program('', `    mov  al, 10001111b
    shl  al, 1                ; CF = 1, AL = 00011110b
    mov  al, 11110000b
    sar  al, 1                ; AL = 11111000b (sign kept)
    mov  al, 11110000b
    shr  al, 1                ; AL = 01111000b
    mov  al, 40h
    rol  al, 2                ; AL = 01h
    stc
    mov  al, 0
    rcr  al, 1                ; AL = 80h (old CF enters the MSB)
    mov  eax, 5
    shl  eax, 3               ; fast multiply: 5 * 8 = 40`, '', 'Shifts and rotates (Irvine ch 7)'),
  mul: program(`val1 WORD 2000h
val2 WORD 0100h`, `    mov  al, 5h
    mov  bl, 10h
    mul  bl                   ; AX = 0050h, CF = 0
    mov  ax, val1
    mul  val2                 ; DX:AX = 00200000h, CF = 1
    mov  eax, 12345h
    mov  ebx, 10000h
    mul  ebx                  ; EDX:EAX = 0000000123450000h, CF = 1
    mov  al, 48
    mov  bl, 4
    imul bl                   ; AX = 00C0h (+192), OF = 1
    mov  ebx, -5
    imul eax, ebx, 3          ; three-operand form: EAX = -15`, '', 'MUL and IMUL (Irvine ch 7)'),
  div: program('', `    mov  dx, 0                ; clear dividend, high
    mov  ax, 8003h            ; dividend, low
    mov  cx, 100h             ; divisor
    div  cx                   ; AX = 0080h, DX = 0003h
    mov  eax, -48
    cdq                       ; sign-extend EAX into EDX
    mov  ebx, 5
    idiv ebx                  ; EAX = -9, EDX = -3
    mov  al, -48
    cbw                       ; AX = FFD0h
    mov  bl, 5
    idiv bl                   ; AL = -9, AH = -3`, '', 'DIV, IDIV, CBW/CDQ (Irvine ch 7)'),
}

export const SAMPLES: CodeSample[] = Object.values(S).map((code) => ({ code, title: (code.match(/^; (.*)$/m)?.[1] ?? 'program').replace(/\s*\(.*\)$/, '') }))
