# COAL Topic Map (CSC325, COMSATS, Mr. Taimur Shehzad)

This file lists every topic that must appear in the website. Every bullet needs its own section, visual or interactive piece.
Source files are in `slides/`, named by lecture number. Read the slide files themselves for exact definitions, worked examples, numbers and diagrams. Many pages hold diagrams that this text does not capture, so open them.

Toolchain the student uses: **Visual Studio + MASM + Irvine32 library** (32-bit protected mode, flat memory model). Every code example on the site must assemble in that setup.

---

## PART A: THEORY TRACK

### Unit T1: Data Representation (L02, L03)
- Numbering systems: decimal, binary, octal, hexadecimal, place values, Rule 1 (weights = powers of base)
- Conversions, every direction: binary/hex/decimal ⇄ each other, with the exact methods from the slides (repeated division, positional weights, 4-bit grouping)
- Decimal fractions ⇄ binary (repeated multiplication by 2), "brain storming" non-terminating fractions
- Fraction exercises (L02 exercise slides)
- Integer storage sizes: byte, word, doubleword, quadword; ranges of unsigned and signed integers (L03 tables), Java data types comparison
- Taxonomy of integers: unsigned vs signed
- Signed representations: signed magnitude (all 8 slides, incl. the two zeros problem), one's complement, two's complement; "+25 / -25 represented 3 ways"
- Overflow: unsigned addition, signed addition (cases a, b, c), detection rules for unsigned and signed, subtraction in hardware (add the two's complement), overflow in unsigned subtraction, overflow in signed subtraction, overflow detection example
- Floating point (L03): scientific notation, normalization, IEEE-754 single precision (sign, biased exponent with bias 127, mantissa with hidden 1), worked example float x = -26.625, decimal → FP and FP → decimal, all L03 examples

### Unit T2: Computer System and Instruction Cycle (L04)
- Computer components, stored-program concept, von Neumann model and its 3 key concepts
- The infinite fetch-decode-execute cycle, instruction execution cycle steps
- MARS (Machine Architecture Really Simple): its registers (PC, IR, MAR, MBR/MDR, AC etc. as in slides), memory, ALU, buses
- Instruction Set Architecture, instruction format of MARS, its instruction set
- Register Transfer Language (RTL) notation
- Instruction processing on MARS, step by step for each instruction (all "Instruction Processing" slides)
- A simple program traced on MARS, and the Java simulator code shown (`run()` loop)
- Assemblers: what they do, the discussion slides

### Unit T3: Addressing Modes (L06)
- Instruction set design goals, instruction format trade-offs
- Immediate (ADD 5), Direct (ADD X) with pros/cons, Memory Indirect, Register, Register Indirect, Displacement, Stack (PUSH X)
- For each: effective address formula, number of memory references, pros and cons

### Unit T4: Performance (L08, Stallings Ch 2)
- Performance assessment, execution time vs response time vs throughput, performance and speed
- Measuring time, clock cycle, clock rate, purchasing decision example
- Performance equation: CPU time = IC × CPI × clock cycle time; MIPS
- Cycles per instruction, average CPI with an instruction mix
- Amdahl's Law
- Every numeric example in L08 (there are about 8; reproduce all of them as worked examples)
- Instruction pipelining (all 7 slides): stages, timing diagram, speedup, hazards as covered

### Unit T5: Parallel Architectures (L11)
- Flynn's taxonomy: SISD, SIMD, MISD, MIMD with the slide diagrams and examples

### Unit T6: Memory Hierarchy and Cache (L12 + Cache decks 10, 11, 12, 13)
- Types of memory, RAM vs ROM types
- Memory hierarchy pyramid, speed/cost/size insights
- How the processor requests data/instructions, terminology (hit, miss, hit rate, miss rate, miss penalty, hit time, block/line)
- Locality of reference: temporal and spatial
- Cache performance analysis, Effective Access Time (EAT) formula and examples
- Mapping schemes:
  - Direct mapped: address split into tag | index (line) | offset, all direct-mapped examples and "your turn" problems, cache controller logic, the direct-mapped simulation, the deck-10 address traces (0x014, 0xFF0, 0x0F7, 0xC03, 0x0F3)
  - Fully associative: how it works, the price of full associativity
  - Set associative: n-way, 2-way implementation, general cache organization (S, E, B), addressing caches
- Replacement algorithms: LRU (with LRU bit, deck 11 trace 0xFF, 0x96, 0x1E, 0x97, 0x07, 0x06, 0xEF, 0xB2, 0x06, 0x59, 0x59), FIFO, random, as in slides
- Types of misses: compulsory, capacity, conflict; cache parameters
- Disadvantages of direct mapped (conflict thrashing)
- Write policies (deck 12): write-through, write-back (dirty bit), write-allocate, write-around (no-write-allocate)
- Cache Examples deck 13: Examples 01, 02, 03 fully worked step by step

### Unit T7: I/O and Interrupts (L15, L16)
- System bus: data, address, control lines
- Data transfer modes: programmed I/O (polling, "can you hear me now?"), interrupt-driven I/O, DMA
- Interrupts: definition, ISR/handler, resume as if not interrupted
- Interrupts vs procedures (the 4 differences)
- Taxonomy: software (INT n, 0 to 255, INT 21h, system vs user defined), hardware (maskable via INTR, non-maskable via NMI, IF flag, STI/CLI, INTA acknowledge sequence, 8259 PIC), exceptions
- Interrupt processing via IVT/IDT (the 4-step diagram with INT 10h and F000:F065)
- Dedicated interrupts 0 to 4: divide error, single-step (TF), NMI, breakpoint (INT 3, opcode CCh), overflow (INT 4, INTO)

---

## PART B: ASSEMBLY TRACK (x86, Irvine)

### Unit A1: Intro to Assembly Language (L05)
- Statements: instructions, directives, labels, mnemonics, operands, comments, identifiers
- Flat memory program template, .DATA/.CODE, INCLUDE Irvine32.inc, PROC/ENDP/END, program termination (exit)
- Literal constants, integer constants with radix (b, d, h, o), constant expressions, character/string constants
- AddSub example and modified version, console output
- Program life cycle: edit → assemble → link → load → execute; listing file
- Two-pass assembler: pass 1 builds symbol table, pass 2 generates machine code
- Intrinsic data types: BYTE, SBYTE, WORD, SWORD, DWORD, SDWORD, QWORD, TBYTE, REAL4/8/10
- Data definition statements, byte arrays, strings (null terminated, multi-line), DUP operator
- Symbolic constants: = directive, EQU, ($ - array) for length
- Operators: OFFSET, ALIGN, TYPE, LENGTHOF, SIZEOF, multiple-line declarations, PTR

### Unit A2: Data Transfer and Arithmetic (L07)
- MOV rules (no mem-to-mem, sizes must match, no immediate to segment, etc.)
- Zero extension (MOVZX), sign extension (MOVSX), XCHG
- Byte ordering: little endian with the memory example
- OFFSET, ALIGN, TYPE, LENGTHOF, SIZEOF (again, reinforce)
- ADD, SUB, INC, DEC, NEG and which flags each affects
- Flags: CF, ZF, SF, OF, PF, AC with the hardware viewpoint of how the CPU sets them
- "Evaluate this" expression exercise
- ADC and SBB, extended (multi-word) arithmetic

### Unit A3: Boolean and Comparison Instructions (L17, Irvine Ch 6)
- Status flags review (with OF rule: carry into bit 7 XOR carry out)
- AND, OR, XOR, NOT bit diagrams (cleared/unchanged/set/inverted)
- Applications: lowercase→uppercase (AND 11011111b), digit→ASCII (OR 00110000b), even test (AND 1 + JZ), nonzero test (OR al,al + JNZ), negative test
- TEST (nondestructive AND), CMP (nondestructive SUB) with all flag outcomes for unsigned (ZF, CF) and signed (SF == OF)

### Unit A4: Control Structures (L10)
- 4 basic control structures, changing execution order, JMP
- Conditional jumps: based on specific flags (JZ, JC, JO, JS, JP...), on equality (JE, JNE, JCXZ, JECXZ), unsigned (JA, JAE, JB, JBE), signed (JG, JGE, JL, JLE)
- Decisions: if, if-else, compound conditions, examples 1 to 4 and Quiz 3
- Loops: while, do-while, LOOP/ENDLOOP (LOOP instruction with ECX), for loop, iterations known, switch statement
- Applications and all "your turn" exercises

### Unit A5: Stack and Procedures (L13, L14, Irvine Ch 5)
- Runtime stack, ESP, grows downward; PUSH and POP step by step; PUSHFD/POPFD, PUSHAD/POPAD
- Using PUSH/POP (save registers, reverse a string, nested loop with ECX saved)
- Creating procedures, SumOf example, CALL and RET (what happens to EIP and the stack), nested calls
- Local and global labels
- Procedure parameters: via registers, via stack; preserving registers; USES operator; when NOT to push a register (return value in EAX)
- Stack frame / activation record, register vs stack parameters
- Irvine32 library procedures: Clrscr, Crlf, Delay, DumpMem, DumpRegs, ReadChar, ReadDec, ReadInt, ReadString, WriteChar, WriteDec, WriteHex, WriteInt, WriteString, WriteBin, RandomRange, Randomize, SetTextColor, GetMseconds, WaitMsg etc. (full list in the slides) and all Examples 1 to 6 in L13/L14

### Unit A6: Advanced Procedures (L18, Irvine Ch 8)
- Stack frame creation: push args, CALL, push EBP, mov EBP,ESP, sub ESP for locals
- Pass by value vs pass by reference (OFFSET pushed), stack diagrams before and after CALL
- Passing an array by reference (ArrayFill with [EBP+12], [EBP+8])
- Accessing parameters with EBP offsets (C/C++ convention), EBP as frame pointer
- RET n; who cleans the stack: caller (C, add esp,8) vs callee (STDCALL, ret 8); Difference exercise
- Saving/restoring registers, USES and the code it generates
- Local variables ([ebp-4], [ebp-8]), LOCAL directive, ENTER/LEAVE
- LEA vs OFFSET (why OFFSET fails on stack variables)
- Recursion: definition and call-graph cycle, CalcSum, Factorial with stack frames (12 bytes per call, 12! diagram)

---

## PART C: LABS TRACK (from the L01 lab plan)
Each lab = goal, concepts, a runnable MASM/Irvine32 program (or Java for Lab 1), a step-through visualisation of it, and practice tasks with hidden solutions.

| Lab | Topic |
|---|---|
| 01 | Data representation: conversions in Java |
| 02 | Instruction set architecture (16-bit): design and working (MARS-style) |
| 03 | Debug tool and software interrupts (INT command) |
| 04 | Intro to assembly, MASM configuration in Visual Studio, DumpRegs, I/O with Call WriteXXX / ReadXXX |
| 05 | Data types: BYTE, WORD, DWORD |
| 06 | Data transfer and arithmetic instructions, flags affected, data-related operators |
| 07 | Array processing (direct, indexed, indirect), LOOP and nested LOOP |
| 08 | Procedures: user-defined procedures, flexible procedures |
| 09 | Boolean operations: AND, OR, NOT, XOR, TEST, CMP |
| 10 | Flow control and conditional jumps: signed vs unsigned |
| 11 | Implementing HLL control structures |
| 12 | Shift and rotate: SHL, SHR, SAL, SAR, ROL, ROR, RCL, RCR (no slides, teach from Irvine Ch 7) |
| 13 | Multiplication: MUL, IMUL and applications (Irvine Ch 7) |
| 14 | Division: DIV, IDIV and applications, CBW/CWD/CDQ (Irvine Ch 7) |

Labs 12 to 14 have no lecture slides; teach them accurately from Irvine 7th ed. Chapter 7.
