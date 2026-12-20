// Full, runnable lab programs (MASM, Irvine32, flat model). Each assembles in
// Visual Studio with the Irvine32 library and runs in the site's step debugger.

export const JAVA_CONVERSIONS = `// Lab 01: number conversions in Java
public class Conversions {

    // decimal -> any base by repeated division (remainders read in reverse)
    static String toBase(int n, int base) {
        String digits = "0123456789ABCDEF";
        if (n == 0) return "0";
        StringBuilder sb = new StringBuilder();
        while (n > 0) {
            sb.append(digits.charAt(n % base));
            n = n / base;
        }
        return sb.reverse().toString();
    }

    // any base -> decimal using digit weights (Rule 1)
    static int toDecimal(String s, int base) {
        int value = 0;
        for (char c : s.toUpperCase().toCharArray()) {
            value = value * base + Character.digit(c, 16);
        }
        return value;
    }

    // decimal fraction -> binary by repeated multiplication
    static String fractionToBinary(double f, int places) {
        StringBuilder sb = new StringBuilder("0.");
        for (int i = 0; i < places && f > 0; i++) {
            f = f * 2;
            if (f >= 1) { sb.append('1'); f = f - 1; }
            else sb.append('0');
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        System.out.println("125 in binary = " + toBase(125, 2));
        System.out.println("1234 in hex = " + toBase(1234, 16));
        System.out.println("ABC hex in decimal = " + toDecimal("ABC", 16));
        System.out.println("101011 binary in decimal = " + toDecimal("101011", 2));
        System.out.println("0.8125 in binary = " + fractionToBinary(0.8125, 8));
        System.out.println("Library check: " + Integer.toBinaryString(125)
                + " " + Integer.toHexString(1234).toUpperCase());
    }
}
`

export const L02 = `; Lab 02: a 16-bit instruction format, using x86 to imitate the MARS program
; MARS:  100 Load 104 / 101 Add 105 / 102 Store 106 / 103 Halt
; Here:  EAX plays the role of AC, and the variables play memory words 104-106.
INCLUDE Irvine32.inc

.data
m104  WORD 0023h          ; 35
m105  WORD 0FFE9h         ; -23 in two's complement
m106  WORD 0000h          ; result
msg   BYTE "AC = ",0

.code
main PROC
    movzx eax, m104           ; Load 104   (AC <- M[104])
    add   ax, m105            ; Add 105    (AC <- AC + M[105])
    mov   m106, ax            ; Store 106  (M[106] <- AC)
    mov   edx, OFFSET msg
    call  WriteString
    movzx eax, m106
    call  WriteHex            ; 0000000C
    call  Crlf
    movsx eax, m106
    call  WriteInt            ; +12
    call  Crlf
    exit                      ; Halt
main ENDP
END main
`

export const L03 = `; Lab 03: using the debugger, breakpoints and INT 3
; In Visual Studio: press F10 to step over, F11 to step into, F9 for a breakpoint.
; INT 3 is the one-byte breakpoint instruction (opcode CCh) that debuggers insert.
INCLUDE Irvine32.inc

.data
val1  DWORD 25
val2  DWORD 17
total DWORD ?

.code
main PROC
    mov  eax, val1            ; watch EAX in the Registers window
    add  eax, val2            ; EAX = 42
    mov  total, eax           ; watch total in the Memory window
    int  3                    ; breakpoint: the debugger stops here
    call DumpRegs             ; Irvine32: print all registers and flags
    exit
main ENDP
END main
`

export const L04 = `; Lab 04: first program, read and write an integer
INCLUDE Irvine32.inc

.data
prompt  BYTE "Enter an integer: ",0
youSaid BYTE "You entered: ",0
doubled BYTE "Twice that is: ",0

.code
main PROC
    mov  edx, OFFSET prompt
    call WriteString          ; show the prompt
    call ReadInt              ; EAX = number typed
    mov  ebx, eax             ; keep a copy

    mov  edx, OFFSET youSaid
    call WriteString
    call WriteInt             ; signed, with + or -
    call Crlf

    mov  edx, OFFSET doubled
    call WriteString
    mov  eax, ebx
    add  eax, ebx             ; EAX = 2 * n
    call WriteInt
    call Crlf
    exit
main ENDP
END main
`

export const L05 = `; Lab 05: BYTE, WORD, DWORD and how they sit in memory
INCLUDE Irvine32.inc

.data
bArr  BYTE  10h, 20h, 30h, 40h
wArr  WORD  1234h, 5678h
dArr  DWORD 12345678h, 9ABCDEF0h
msgB  BYTE "Bytes:",0
msgW  BYTE "Words:",0
msgD  BYTE "Doublewords:",0

.code
main PROC
    mov  edx, OFFSET msgB
    call WriteString
    call Crlf
    mov  esi, OFFSET bArr     ; start address
    mov  ecx, LENGTHOF bArr   ; number of units
    mov  ebx, TYPE bArr       ; unit size (1)
    call DumpMem

    mov  edx, OFFSET msgW
    call WriteString
    call Crlf
    mov  esi, OFFSET wArr
    mov  ecx, LENGTHOF wArr
    mov  ebx, TYPE wArr       ; 2
    call DumpMem

    mov  edx, OFFSET msgD
    call WriteString
    call Crlf
    mov  esi, OFFSET dArr
    mov  ecx, LENGTHOF dArr
    mov  ebx, TYPE dArr       ; 4
    call DumpMem
    exit
main ENDP
END main
`

export const L06 = `; Lab 06: data transfer, arithmetic, flags and data operators
INCLUDE Irvine32.inc

.data
bVal   BYTE  8Fh
wList  WORD  100h, 200h, 300h
sum    DWORD ?

.code
main PROC
    movzx eax, bVal           ; EAX = 0000008Fh (zero extension)
    call  WriteHex
    call  Crlf
    movsx eax, bVal           ; EAX = FFFFFF8Fh (sign extension)
    call  WriteHex
    call  Crlf

    movzx eax, wList          ; add the three words
    movzx ebx, [wList+2]
    add   eax, ebx
    movzx ebx, [wList+4]
    add   eax, ebx
    mov   sum, eax
    call  WriteHex            ; 00000600
    call  Crlf

    mov   eax, TYPE wList     ; 2
    call  WriteDec
    call  Crlf
    mov   eax, LENGTHOF wList ; 3
    call  WriteDec
    call  Crlf
    mov   eax, SIZEOF wList   ; 6
    call  WriteDec
    call  Crlf

    mov   al, 7Fh
    add   al, 1               ; OF=1 SF=1 CF=0 ZF=0
    call  DumpRegs
    exit
main ENDP
END main
`

export const L07 = `; Lab 07: arrays with direct, indexed and indirect operands; LOOP and nested LOOP
INCLUDE Irvine32.inc

.data
arr   DWORD 5, 10, 15, 20
msg1  BYTE "Direct sum:   ",0
msg2  BYTE "Indexed sum:  ",0
msg3  BYTE "Indirect sum: ",0

.code
main PROC
    ; 1) direct-offset operands
    mov  eax, arr
    add  eax, [arr+4]
    add  eax, [arr+8]
    add  eax, [arr+12]
    mov  edx, OFFSET msg1
    call WriteString
    call WriteDec
    call Crlf

    ; 2) indexed operands with LOOP
    mov  eax, 0
    mov  esi, 0
    mov  ecx, LENGTHOF arr
L1: add  eax, arr[esi*4]
    inc  esi
    loop L1
    mov  edx, OFFSET msg2
    call WriteString
    call WriteDec
    call Crlf

    ; 3) indirect operands with LOOP
    mov  eax, 0
    mov  esi, OFFSET arr
    mov  ecx, LENGTHOF arr
L2: add  eax, [esi]
    add  esi, TYPE arr
    loop L2
    mov  edx, OFFSET msg3
    call WriteString
    call WriteDec
    call Crlf

    ; 4) nested LOOP: a triangle of stars
    mov  ecx, 4               ; rows
    mov  ebx, 1               ; stars in this row
Outer:
    push ecx                  ; save the outer counter
    mov  ecx, ebx
Inner:
    mov  al, '*'
    call WriteChar
    loop Inner
    call Crlf
    inc  ebx
    pop  ecx                  ; restore the outer counter
    loop Outer
    exit
main ENDP
END main
`

export const L08 = `; Lab 08: procedures, register parameters and USES
INCLUDE Irvine32.inc

.data
array  DWORD 10000h, 20000h, 30000h, 40000h, 50000h
msg1   BYTE "SumOf(1,2,3) = ",0
msg2   BYTE "ArraySum = ",0

.code
main PROC
    mov  eax, 1
    mov  ebx, 2
    mov  ecx, 3
    call SumOf                ; EAX = 6
    mov  edx, OFFSET msg1
    call WriteString
    call WriteDec
    call Crlf

    mov  esi, OFFSET array
    mov  ecx, LENGTHOF array
    call ArraySum             ; EAX = 000F0000h
    mov  edx, OFFSET msg2
    call WriteString
    call WriteHex
    call Crlf
    exit
main ENDP

;------------------------------------------------
SumOf PROC
; Returns EAX = EAX + EBX + ECX
;------------------------------------------------
    add  eax, ebx
    add  eax, ecx
    ret
SumOf ENDP

;------------------------------------------------
ArraySum PROC USES esi ecx
; Receives: ESI = array offset, ECX = element count
; Returns:  EAX = sum of the DWORD array
;------------------------------------------------
    mov  eax, 0
L1: add  eax, [esi]
    add  esi, TYPE DWORD
    loop L1
    ret
ArraySum ENDP
END main
`

export const L09 = `; Lab 09: AND, OR, XOR, NOT, TEST, CMP
INCLUDE Irvine32.inc

.data
word1  BYTE "hello",0
msgE   BYTE " is even",0
msgO   BYTE " is odd",0

.code
main PROC
    ; convert a lowercase string to uppercase with AND
    mov  esi, OFFSET word1
    mov  ecx, LENGTHOF word1 - 1
L1: and  BYTE PTR [esi], 11011111b   ; clear bit 5
    inc  esi
    loop L1
    mov  edx, OFFSET word1
    call WriteString          ; HELLO
    call Crlf

    ; digit to ASCII with OR
    mov  al, 7
    or   al, 30h              ; '7'
    call WriteChar
    call Crlf

    ; XOR twice gives the original back
    mov  al, 'A'
    xor  al, 20h              ; 'a'
    call WriteChar
    xor  al, 20h              ; 'A'
    call WriteChar
    call Crlf

    ; even / odd with TEST
    mov  eax, 37
    call WriteDec
    test eax, 1
    jz   IsEven
    mov  edx, OFFSET msgO
    jmp  Show
IsEven:
    mov  edx, OFFSET msgE
Show:
    call WriteString
    call Crlf

    ; CMP sets flags only
    mov  al, 5
    cmp  al, 7                ; CF=1 (5 < 7), ZF=0
    call DumpRegs
    exit
main ENDP
END main
`

export const L10 = `; Lab 10: signed vs unsigned conditional jumps
INCLUDE Irvine32.inc

.data
msgA  BYTE "JA  (unsigned): 0FFh is above 1",0
msgNA BYTE "JA  (unsigned): 0FFh is not above 1",0
msgG  BYTE "JG  (signed):   0FFh is greater than 1",0
msgNG BYTE "JG  (signed):   0FFh (-1) is not greater than 1",0

.code
main PROC
    mov  al, 0FFh             ; 255 unsigned, -1 signed
    cmp  al, 1
    ja   Above
    mov  edx, OFFSET msgNA
    jmp  Show1
Above:
    mov  edx, OFFSET msgA
Show1:
    call WriteString
    call Crlf

    mov  al, 0FFh
    cmp  al, 1
    jg   Greater
    mov  edx, OFFSET msgNG
    jmp  Show2
Greater:
    mov  edx, OFFSET msgG
Show2:
    call WriteString
    call Crlf
    exit
main ENDP
END main
`

export const L11 = `; Lab 11: high-level structures - if/else, while, for and switch
INCLUDE Irvine32.inc

.data
x      SDWORD 7
msgBig BYTE "x is bigger than 5",0
msgSm  BYTE "x is 5 or less",0
msgW   BYTE "while: ",0
msgF   BYTE "for:   ",0
msgS   BYTE "switch: ",0
optA   BYTE "case A",0
optB   BYTE "case B",0
optD   BYTE "default",0

.code
main PROC
    ; if (x > 5) ... else ...
    mov  eax, x
    cmp  eax, 5
    jle  ElsePart
    mov  edx, OFFSET msgBig
    jmp  EndIf
ElsePart:
    mov  edx, OFFSET msgSm
EndIf:
    call WriteString
    call Crlf

    ; while (n < 50) n = n * 2;   starting at 3
    mov  edx, OFFSET msgW
    call WriteString
    mov  eax, 3
WhileTop:
    cmp  eax, 50
    jge  WhileEnd
    shl  eax, 1
    jmp  WhileTop
WhileEnd:
    call WriteDec             ; 96
    call Crlf

    ; for (i = 1; i <= 5; i++) sum += i;
    mov  edx, OFFSET msgF
    call WriteString
    mov  eax, 0
    mov  ecx, 1
ForTop:
    cmp  ecx, 5
    jg   ForEnd
    add  eax, ecx
    inc  ecx
    jmp  ForTop
ForEnd:
    call WriteDec             ; 15
    call Crlf

    ; switch (ch) { case 'A': ...; case 'B': ...; default: ... }
    mov  edx, OFFSET msgS
    call WriteString
    mov  bl, 'B'
    cmp  bl, 'A'
    je   CaseA
    cmp  bl, 'B'
    je   CaseB
    mov  edx, OFFSET optD
    jmp  EndSwitch
CaseA:
    mov  edx, OFFSET optA
    jmp  EndSwitch
CaseB:
    mov  edx, OFFSET optB
EndSwitch:
    call WriteString
    call Crlf
    exit
main ENDP
END main
`

export const L12 = `; Lab 12: shift and rotate instructions (Irvine ch. 7)
INCLUDE Irvine32.inc

.code
main PROC
    mov  al, 10001111b
    shl  al, 1                ; AL = 00011110b, CF = 1
    movzx eax, al
    call WriteBin
    call Crlf

    mov  al, 11110000b
    sar  al, 2                ; AL = 11111100b (sign bit copied)
    movzx eax, al
    call WriteBin
    call Crlf

    mov  al, 11110000b
    shr  al, 2                ; AL = 00111100b (zeros shifted in)
    movzx eax, al
    call WriteBin
    call Crlf

    mov  al, 01000000b
    rol  al, 2                ; AL = 00000001b (bit 7 wraps to bit 0)
    movzx eax, al
    call WriteBin
    call Crlf

    stc                       ; CF = 1
    mov  al, 0
    rcr  al, 1                ; AL = 10000000b (old CF enters bit 7)
    movzx eax, al
    call WriteBin
    call Crlf

    ; multiply by shifting: EAX * 36 = EAX * 32 + EAX * 4
    mov  eax, 7
    mov  ebx, eax
    shl  eax, 5               ; 7 * 32
    shl  ebx, 2               ; 7 * 4
    add  eax, ebx             ; 252
    call WriteDec
    call Crlf
    exit
main ENDP
END main
`

export const L13 = `; Lab 13: MUL and IMUL (Irvine ch. 7)
INCLUDE Irvine32.inc

.data
val1  WORD 2000h
val2  WORD 0100h

.code
main PROC
    ; 8-bit MUL: AX = AL * BL
    mov  al, 5h
    mov  bl, 10h
    mul  bl                   ; AX = 0050h, CF = 0
    movzx eax, ax
    call WriteHex
    call Crlf

    ; 16-bit MUL: DX:AX = AX * val2
    mov  ax, val1
    mul  val2                 ; DX:AX = 0020:0000, CF = 1
    push eax
    movzx eax, dx
    call WriteHex             ; DX
    call Crlf
    pop  eax
    movzx eax, ax
    call WriteHex             ; AX
    call Crlf

    ; 32-bit MUL: EDX:EAX = EAX * EBX
    mov  eax, 12345h
    mov  ebx, 1000h
    mul  ebx                  ; EDX:EAX = 00000000:12345000h
    call WriteHex
    call Crlf

    ; IMUL keeps the sign
    mov  al, -4
    mov  bl, 4
    imul bl                   ; AX = FFF0h = -16
    movsx eax, ax
    call WriteInt
    call Crlf

    ; two- and three-operand IMUL
    mov  ebx, -5
    imul eax, ebx, 3          ; EAX = -15
    call WriteInt
    call Crlf
    imul eax, 2               ; EAX = -30
    call WriteInt
    call Crlf
    exit
main ENDP
END main
`

export const L14 = `; Lab 14: DIV, IDIV and sign extension (Irvine ch. 7)
INCLUDE Irvine32.inc

.data
msgQ  BYTE "quotient = ",0
msgR  BYTE "  remainder = ",0

.code
main PROC
    ; unsigned 16-bit DIV: DX:AX / CX
    mov  dx, 0                ; clear the high half of the dividend
    mov  ax, 8003h
    mov  cx, 100h
    div  cx                   ; AX = 0080h, DX = 0003h
    movzx ebx, dx
    movzx eax, ax
    call ShowQR

    ; unsigned 32-bit DIV: EDX:EAX / EBX
    mov  edx, 0
    mov  eax, 100
    mov  ebx, 7
    div  ebx                  ; 14 remainder 2
    mov  ebx, edx
    call ShowQR

    ; signed IDIV needs sign extension: CDQ copies EAX's sign into EDX
    mov  eax, -48
    cdq                       ; EDX = FFFFFFFFh
    mov  ebx, 5
    idiv ebx                  ; EAX = -9, EDX = -3
    mov  ebx, edx
    call ShowQRSigned

    ; 8-bit IDIV with CBW
    mov  al, -101
    cbw                       ; AX = FF9Bh
    mov  bl, 10
    idiv bl                   ; AL = -10, AH = -1
    movsx ebx, ah
    movsx eax, al
    call ShowQRSigned
    exit
main ENDP

ShowQR PROC                  ; EAX = quotient, EBX = remainder (unsigned)
    push eax
    mov  edx, OFFSET msgQ
    call WriteString
    pop  eax
    call WriteDec
    mov  edx, OFFSET msgR
    call WriteString
    mov  eax, ebx
    call WriteDec
    call Crlf
    ret
ShowQR ENDP

ShowQRSigned PROC            ; EAX = quotient, EBX = remainder (signed)
    push eax
    mov  edx, OFFSET msgQ
    call WriteString
    pop  eax
    call WriteInt
    mov  edx, OFFSET msgR
    call WriteString
    mov  eax, ebx
    call WriteInt
    call Crlf
    ret
ShowQRSigned ENDP
END main
`
