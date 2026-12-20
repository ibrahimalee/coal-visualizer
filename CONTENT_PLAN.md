# CONTENT_PLAN — "Inside the Machine"

Every topic page = one-sentence summary · interactive scene (stepper with ◀ ▶ ␣, speed) · ≤5 key points + formula box · worked example (approach → full solution → practice with hidden answer) · ⚠️ common mistakes · quick quiz (4–6) · "Where am I?" mini-map.

Machine locations used by the mini-map: `pc` › `board` (buses, I/O, DMA, PIC) › `cpu` (die) › `regs` · `alu` · `cu` · `cache` › `memory` (RAM cells, stack region).

Legend: **Scene** = the visual; **Interactive** = what the student plays with; **Quiz** = question style; *Source* = slide deck & page content.

---

## 🧠 THEORY TRACK

### T1 Data Representation (L02, L03) — colour: amber
| Route | Topic | Scene / Interactive | Worked example (from slides) | Quiz |
|---|---|---|---|---|
| t1/number-systems | Numbering systems, Rule 1, all conversions | **Number Base Lab**: type a number in any base; division ladder (÷2, ÷16), bit-weight row lighting up, 4-bit hex grouping, hex→binary expansion | 125→1111101₂ (ladder), 1234→4D2₁₆, ABC₁₆→2748, 101011₂→43, 10AF₁₆→0001000010101111, 1010111011₂→2BB, 000101101010011110010100→16A794; exercise table 33/117/451/431 | conversions, "n bits → how many unsigned values" (2ⁿ) |
| t1/fractions | Decimal fraction ⇄ binary, brainstorm, exercises | **Fraction Lab**: repeated ×2 (or ×16) ladder with carried digit, stop on zero or n places; reverse = negative weights | 0.8125→0.1101, 10.1011→2.6875, 3.14579→11.001001…; exercise table 29.8 / 5.8125 / 3.109375 / 12.5078125 | non-terminating fractions, hex fractions (C.82 = 12.5078125) |
| t1/storage-sizes | byte/word/dword/qword, unsigned & signed ranges, Java types, taxonomy | **Range ruler**: pick size + signedness → number line with min/max; Java types table | Range of 8/16/32/64 bits unsigned (0..2ⁿ−1) & signed (−2ⁿ⁻¹..2ⁿ⁻¹−1) | ranges, which type fits |
| t1/signed | Signed magnitude (all 8 slides), 1's, 2's complement, ±25 three ways | **Signed Integer Explorer**: 8 toggle bits → unsigned / SM / 1's / 2's simultaneously; "two zeros" highlight; 2's complement shortcut (keep up to first 1, flip rest) animation | SM 75+46, 107+46=25 (overflow), −46−25, 46−25; 1's 48−19; 2's of +36 = 11011100; 48−19 in 2's | represent value 3 ways, which has two zeros |
| t1/overflow | Unsigned add, signed add (a,b,c), detection table, subtraction in hardware, unsigned & signed subtraction overflow, detection example | **Overflow Playground** (4/8-bit): A ± B; shows carry chain, Cin/Cout of MSB, CF & OF with reason; presets for every slide case | 1111+0100 (a), 0110+0110 (b), 1010+1001 (c), 0101−1001, 1001−0101, 107+46 = −103 | detect CF/OF from Cin/Cout |
| t1/floating-point | Scientific notation, normalization, 14-bit excess-16 model, IEEE-754 single (bias 127, hidden 1), −26.625, FP→dec, all examples | **IEEE-754 Builder** (default −26.625) both directions + 14-bit model mode; colour sign/exponent/mantissa | 32 & 0.0625 & −26.625 in 14-bit; 22.625 → 0 10000011 0110101…; −83.7 → 1 10000101 0100111011001100110…; 1 01111101 010… → −0.3125; practice 78.8125 | encode/decode, bias, two zeros |

### T2 Computer System & Instruction Cycle (L04) — colour: orange
| t2/von-neumann | Components, stored-program, 3 key concepts, bottleneck, fetch-decode-execute cycle (5 steps) | **Cycle wheel**: packets travel PC→memory→IR→decode→operand fetch→ALU→writeback, infinite loop | Trace one instruction through the 5 steps | concepts, bottleneck |
| t2/mars | MARS characteristics, 7 registers, ISA, format (4|12), 9 fundamental instructions, LOAD/SKIPCOND bit patterns, RTL | **Instruction decoder**: type a 16-bit hex word → opcode/address split; RTL for each instruction | SKIPCOND 8800h (AC>0) hex question | register widths, decode hex |
| t2/mars-sim | Instruction processing, interrupts in the cycle, simple program 0x100–0x106, Java `run()` | **MARS simulator**: PC, MAR, MBR, IR, AC animated with RTL line per micro-step; buses glow | LOAD 104 / ADD 105 / STORE 106 / HALT: 0023+FFE9 = 000C | RTL ordering, final AC |
| t2/assemblers | Mnemonic→machine code, assembler vs compiler (1:1), two passes, symbol table, HEX/DEC directives | **Two-pass animation**: pass 1 fills symbol table, pass 2 patches addresses | MARS program with labels X,Y,Z | which pass does what |

### T3 Addressing Modes (L06) — colour: yellow-green
| t3/isa-design | Design goals, instruction format trade-offs | **Trade-off sliders** (instruction set size vs program size, fixed vs variable length) | — | trade-offs |
| t3/addressing-modes | Immediate (ADD 5), Direct (ADD X), Memory indirect (ADD [X]), Register, Register indirect, Displacement (relative, indexed, based, PC-relative), Stack (PUSH X) | **Addressing Modes Visualiser**: same ADD under each mode; EA computed with arrows; memory-reference counter; table EA/refs/pros/cons | MOV CL,12H; MOV CL,[4321H]; MOV CL,[BX]; MOV AL,[BX+4] | EA formula, # refs |

### T4 Performance (L08) — colour: green
| t4/performance-basics | Assessment, response vs throughput, elapsed vs CPU time, performance = 1/time, "n times faster", clock cycle/rate, purchasing decision | **Clock & race**: two machines racing; 100 MHz vs 300 MHz trap | Ex 1 (20 s vs 25 s), Ex 2 (1.3× faster, 1.5× slower) | performance ratios |
| t4/cpu-time | CPU time = IC × CPI × T, CPI with instruction mix, MIPS | **Performance calculator** (sliders) + mix table | Machine A/B (10 ns·0.5 vs 3 ns·2.0 = 1.2), Ex 3, 4, 5, 6, 7 | numericals |
| t4/amdahl | Amdahl's law, make the common case fast, CPU/memory/I/O bound | **Amdahl slider** with bar showing serial part | speedup of fraction f by k | numericals |
| t4/pipelining | 6 stages, timing diagram, (k+n−1)tp, speedup → k, hazards (resource, data, branch) | **Pipeline diagram** filling cycle by cycle, choose k & n, inject hazard stall | 6-stage, 4 instructions → 9 cycles | speedup numericals |

### T5 Parallel Architectures (L11) — colour: teal
| t5/flynn | SISD, SIMD, MISD, MIMD + examples | **4 animated mini-diagrams** of instruction/data streams | classify GPU, multicore, pipelined vector | classification |

### T6 Memory Hierarchy & Cache (L12, decks 10–13) — colour: cyan
| t6/memory-types | RAM (SRAM vs DRAM), ROM, hierarchy pyramid, insights, virtual memory | **Pyramid** with speed/cost/size bars | — | ordering, volatile |
| t6/cache-basics | Request flow (L1→L2→memory, deck 10 MOV AL,[08]), hit/miss/hit rate/miss rate/hit time/miss penalty, block/line, locality (temporal/spatial/sequential), EAT | **Request flow animation** + **Locality demo** (array walk vs loop) + EAT calculator | 2000 accesses/1250 hits → 62.5%; EAT 0.99·10+0.01·200 = 11.9 ns (slide prints 11); MOV AL,[09] brings whole block | EAT, rates |
| t6/direct-mapped | Address split, tag/index/offset, valid bit, Example 1, 3 "your turn", cache controller logic, exercise, simulation (0,1,7,8,0), deck-10 trace | **Cache simulator** preset (direct) + **Address splitter** | Deck 10: 0x014,0xFF0,0x0F7,0xC03,0x0F3 → 5 misses (slide says 4M 1H, see notes) | split fields |
| t6/associative | Fully associative (tag+word, price: comparators), set-associative, 1/2/4/8-way organisations, 2-way implementation, S/E/B organisation, addressing caches (4 steps), parameter table | **Organisation morph** (8 blocks as 1/2/4/8-way) + simulator | 2¹⁴ memory, 16 blocks of 8 → FA: tag 11|word 3; 2-way: tag 8|set 3|word 3 | field widths |
| t6/replacement | Optimal, LRU (LRU bits counter scheme), FIFO, random | **Simulator** with LRU counters; deck 11 Example 02 (2-way) & 03 (FA) | 0xFF,0x96,0x1E,0x97,0x07 → M4 H1; 0x06,0xEF,0xB2,0x06,0x59,0x59 | who is evicted |
| t6/misses | Compulsory, capacity, conflict; parameter effects; DM disadvantages (thrashing 1AB/3AB) | **Thrashing demo** DM vs 2-way | 1AB,3AB,1AB,3AB | classify a miss |
| t6/write-policies | Write-through, write-back (dirty bit), write-allocate, write-around | **Policy demo** with memory column updating | deck 12 MOV [A4],68 / MOV AL,[0C] | which policy writes memory when |
| t6/cache-examples | Deck 13 Examples 01, 02, 03 fully worked | **Simulator** replay of each with ops LD/ST | Ex01 M8 H1, Ex02 M7 H3, Ex03 (5 address bits) M4 H5 | hit rate |

### T7 I/O & Interrupts (L15, L16) — colour: blue
| t7/bus-io | System bus (data/address/control directions), programmed I/O, polling ("can you hear me now?"), interrupt-driven, DMA | **Side-by-side I/O race**: CPU busy bar for each method | — | which method frees the CPU |
| t7/interrupts | Definition, ISR, resume, interrupts vs procedures (4 diffs), taxonomy (software INT n 0–255, INT 21h, system/user; hardware maskable INTR/NMI, IF, STI/CLI, INTA, 8259; exceptions) | **Interrupt walkthrough**: device → PIC → INTR → INTA → type on data bus → IVT → ISR → IRET; IF toggle; NMI comparison | — | taxonomy |
| t7/ivt | IVT/IDT processing (INT 10h → F000:F065 4-step), dedicated interrupts 0–4 | **IVT lookup animation** + dedicated interrupt cards (div by zero, TF, NMI, INT 3 = CCh, INTO) | INT 10h, IVT entry address = 4×type (40h) | type numbers |

---

## 💻 ASSEMBLY TRACK (all code = MASM + Irvine32, flat model; every code block has "Open in debugger")

### A1 Intro to Assembly (L05) — colour: violet
| a1/statements | Instructions/directives/macros, [label:] mnemonic operands ;comment, 0–3 operands, identifiers rules, comments/COMMENT | **Statement anatomy** (hover parts) | stc / inc eax / add ebx,ecx / imul eax,ebx,5 | valid identifiers |
| a1/template | Flat template, .DATA/.CODE, INCLUDE, PROC/ENDP/END, exit vs ExitProcess/PROTO, literal & integer constants with radix, constant expressions, char/string constants | **Debugger**: AddSub; radix converter | AddSub (EAX=30000h), modified version, DumpRegs output | radix rules (0FF3Ah) |
| a1/lifecycle | Edit→assemble→link→load→execute, .lst/.map, listing file, two-pass assembler, symbol table | **Pipeline of files** animation + symbol table builder | Symbol table: value 0, sum 2, marks 6, msg 26, char1 40 | which tool makes .obj/.exe |
| a1/data | Intrinsic types, data definitions, byte arrays, strings, multi-line, DUP | **Data Definition Visualiser** (bytes, offsets, TYPE/LENGTHOF/SIZEOF/OFFSET) | var3 BYTE 4 DUP("STACK"), var4 BYTE 10,3 DUP(0),20 | byte counts |
| a1/operators | =, EQU, TEXTEQU, ($−array), OFFSET, ALIGN, TYPE, LENGTHOF, SIZEOF, multi-line declarations, PTR | **Visualiser** with ALIGN padding; PTR little-endian slices | OFFSET bVal… 404000/1/3/7; ALIGN example; LENGTHOF array1 = 32, SIZEOF = 64; PTR dval | operator values |

### A2 Data Transfer & Arithmetic (L07) — colour: purple
| a2/mov | MOV rules + invalid examples, MOVZX, MOVSX (8Fh), XCHG, little endian (0x01234567 @0x100) | **Debugger** + endian byte view | movzx/movsx ax,bl with bl=8Fh | valid/invalid MOV |
| a2/arithmetic | ADD/SUB/INC/DEC/NEG, flags affected, Evaluate-this (array WORD 890Fh,1276h,0AF5Bh) | **Debugger** stepping with flag reasons | slide flag examples (0FFh+1, 7Fh+1, 26h−95h, inc/dec/neg B,C) | resulting flags |
| a2/flags | CF ZF SF OF PF AC; hardware viewpoint (CF=Cout, OF=Cout⊕Cin, SUB CF=¬Cout) | **Flag lab**: 8-bit adder with carry chain | mov al,7Fh / add al,1 → OF=1 SF=1 CF=0 ZF=0 | CF vs OF |
| a2/adc-sbb | ADC, SBB, STC/CLC, 64-bit add EBX:EAX + EDX:ECX | **Debugger** | 64-bit add with carry | result of multiword add |

### A3 Boolean & Comparison (L17) — colour: magenta
| a3/boolean | Flags review, AND/OR/XOR/NOT with cleared/unchanged/set/inverted, applications (uppercase, ASCII digit, even, nonzero, negative) | **Bitwise Playground** | 00111011 op 00001111 | mask choice |
| a3/test-cmp | TEST, CMP; unsigned flags (ZF, CF), signed (SF==OF) | **CMP flag table** live | cmp al,5 cases; cmp 5,−2 / −1,5 | flags after CMP |

### A4 Control Structures (L10) — colour: pink
| a4/jumps | 4 structures, EIP, JMP, Jcc by flag/equality/unsigned/signed tables | **Jump Decider** | cmp eax,ebx / ja vs jg | which jumps fire |
| a4/decisions | if, if-else (Example 1 two versions), Example 2–4, reversing conditions, compound AND/OR, Quiz 3, your turns | **HLL→ASM cards** with animated jump paths | var1<=var2 / ebx<=ecx && ecx>edx | translate |
| a4/loops | while, do-while, loop-endloop, for, LOOP + ECX (0→2³² iterations), switch, your turn while | **HLL→ASM cards** + **debugger** | while(ebx<=val1) | iteration counts |

### A5 Stack & Procedures (L13, L14) — colour: red
| a5/stack | Runtime stack, ESP, PUSH/POP step by step (0x1000…), PUSHFD/POPFD, PUSHAD order, save registers, reverse string, nested loop | **Animated stack** in debugger | 00000006, A5, 1, 2 pushes | ESP values |
| a5/procedures | PROC/ENDP, SumOf, CALL/RET (00000025/00000040), nested calls, local/global labels | **Debugger** call stack | CALL-RET example | EIP after RET |
| a5/parameters | Register params, stack params ([ESP+4]), ArraySum versions, preserving registers, USES, when not to push EAX, stack frame intro, DumpMem by registers vs stack | **Debugger** | SUM via EAX/EBX vs stack | which regs to save |
| a5/irvine | Library list, Examples 1–6 (+2a, Gotoxy example) | **Simulated console** in debugger | WriteBin/Dec/Hex of 35 | which proc reads/writes what |

### A6 Advanced Procedures (L18, L14) — colour: rose
| a6/stack-frames | Frame steps, by value vs by reference (OFFSET), stack before/after CALL, ArrayFill [EBP+12]/[EBP+8], EBP as frame pointer | **Stack Frame Builder** | push val2/val1 → call | offsets |
| a6/cleanup | RET n, caller (add esp,8) vs callee (ret 8), Difference exercise, Test(i,j,1) with ret 12, saving registers, USES generated code | **Frame builder** caller vs callee toggle | Difference(14,30) = 16 | ESP after return |
| a6/locals | Locals [ebp-4]/[ebp-8], Test(int i){k=i+9}, LOCAL, ENTER/LEAVE, LEA vs OFFSET | **Frame builder** locals | x=10,y=20 | LEA vs OFFSET |
| a6/recursion | Definition, call-graph cycle, CalcSum, Factorial, 12 bytes/frame, 12! diagram | **Recursion visualiser** | Factorial(3) / CalcSum(5) | stack bytes for n |

---

## 🧪 LABS TRACK (own page style: lab-notebook)
Each lab: goal · concepts bullets · full program · "Run in step debugger" · expected console output · 3–5 tasks with hidden solutions · viva Q&A.

| Lab | Topic | Program |
|---|---|---|
| 01 | Conversions in Java | `Conversions.java` (dec→bin/hex by division, bin→dec weights, fractions) |
| 02 | 16-bit ISA (MARS) | MARS program + simulator link; design a 16-bit format |
| 03 | Debug tool & INT | Irvine32 program using INT 3 breakpoint & Visual Studio debugger; DOS INT 21h shown as reference (16-bit) |
| 04 | Intro + VS MASM setup checklist, DumpRegs, Write/Read procs | ReadInt → WriteInt / WriteString |
| 05 | BYTE/WORD/DWORD | data defs + DumpMem |
| 06 | Data transfer & arithmetic, flags, operators | MOVZX/MOVSX, ADD/SUB flags, TYPE/LENGTHOF/SIZEOF |
| 07 | Arrays direct/indexed/indirect, LOOP, nested LOOP | array sum 3 ways + star triangle |
| 08 | Procedures | SumOf / ArraySum with USES |
| 09 | AND OR NOT XOR TEST CMP | case conversion, even/odd |
| 10 | Jumps signed vs unsigned | compare 0FFh vs 1 signed/unsigned |
| 11 | HLL structures | if/else, while, for, switch |
| 12 | Shifts & rotates (Irvine Ch 7) | SHL/SHR/SAL/SAR/ROL/ROR/RCL/RCR, multiply by shifting |
| 13 | MUL/IMUL (Irvine Ch 7) | 8/16/32-bit MUL, IMUL forms, CF/OF |
| 14 | DIV/IDIV, CBW/CWD/CDQ (Irvine Ch 7) | divide, sign-extend, divide overflow |

---

## Global
Progress (localStorage), cheat sheets (theory, assembly, labs), exam mode (units, timer, per-unit score), search, keyboard ←/→/space, reduced motion, light/dark.

## Slide inconsistencies found (handled on the site)
- L04 "A Simple Program": the table prints `Store 106` as `4106`, but the slide's own opcode table gives Store = 2 → the site uses **2106** and notes the discrepancy.
- L04 SKIPCOND RTL prints `IR[11-10] = 11` for AC > 0, while the bit-pattern slide says `10` means AC > 0 → the site uses **10** (Stallings/Null MARIE definition).
- Deck 11 Example 03 last frame labels the address `0x59` but shows bits `0010 0011` (0x23); the TOPIC_MAP trace `0x59, 0x59` is used (second access is a hit) and the variant is noted.
- Deck 10 last frame marks **0x0F3** as a hit in set 101, but 0x0F3 = 0000111|**100**|11 indexes set 100 (holding 0xFF0) → it is a **miss** (4→5 misses). The site shows the correct result and offers 0x0F4 as the address that gives the intended hit.
- L12 EAT example prints 0.99(10) + 0.01(200) = 9.9 + 2 = **11 ns**; the sum is **11.9 ns**. The site uses 11.9 ns and notes the slip.
- L07 flag comments are printed one line below the instruction they belong to; the site attaches each comment to the instruction it describes.
