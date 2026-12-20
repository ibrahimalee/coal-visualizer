# COVERAGE: TOPIC_MAP → site

Every TOPIC_MAP item, the page (route) that covers it, and the visual or interactive part that teaches it.
Each topic page also has: in one sentence, key points (≤5), a formula box, a worked example (approach → solution → practice with hidden answer), common mistakes, a quiz of 4–6 questions with explanations, and a "Where am I?" mini-map.

Tests: `npm test` runs 147 Vitest tests. They check the engines against every slide example, check that every lab prints its documented output, and check that every code block on every page assembles and runs in the debugger.

## Part A: Theory

### T1 Data Representation
| TOPIC_MAP item | Route | Visual / interactive |
|---|---|---|
| Numbering systems, place values, Rule 1 | `/t1/number-systems` | Number Base Lab (weight row, all four bases) |
| Conversions in every direction (division, weights, 4-bit grouping) | `/t1/number-systems` | Division ladder animation, weight row, 4-bit grouping; slide exercise table |
| Decimal fractions ⇄ binary, "brain storming" | `/t1/fractions` | Fraction Lab (×2/×16 ladder, non-terminating detection, negative weights) |
| Fraction exercises | `/t1/fractions` | Exercise table (29.8, 5.8125, 3.109375, 12.5078125) and presets |
| Storage sizes, ranges, Java types | `/t1/storage-sizes` | Range ruler, sizes/Java table |
| Taxonomy: unsigned vs signed | `/t1/storage-sizes`, `/t1/signed` | Range ruler (both views), Signed Explorer |
| Signed magnitude, 1's, 2's complement, two zeros, ±25 three ways | `/t1/signed` | Signed Integer Explorer (8 toggle bits, 4 views at once, ±n table, shortcut animation) and SM/1's/2's arithmetic examples |
| Overflow: unsigned/signed add (a, b, c), detection, hardware subtraction, unsigned/signed subtraction, detection example | `/t1/overflow` | Overflow Playground (carry chain, Cin/Cout, CF/OF with reasons, presets for every slide case incl. 107 + 46) |
| Floating point, normalization, IEEE-754, −26.625, both directions, all L03 examples | `/t1/floating-point` | IEEE-754 Builder (default −26.625, reverse decoder, 14-bit excess-16 mode with 32 / 0.0625 / −26.625, presets 22.625, −83.7, 78.8125) |

### T2 Computer System and Instruction Cycle
| Item | Route | Visual |
|---|---|---|
| Components, stored program, von Neumann's 3 concepts | `/t2/von-neumann` | Scroll story (von Neumann scene) |
| Fetch-decode-execute cycle | `/t2/von-neumann` | Cycle wheel animation |
| MARS registers, memory, ALU, buses | `/t2/mars`, `/t2/mars-sim` | Register table; simulator with glowing address/data buses |
| ISA, instruction format, instruction set | `/t2/mars` | Instruction decoder (opcode/address split, opcode table) |
| RTL | `/t2/mars`, `/t2/mars-sim` | RTL per opcode in the decoder; RTL line per micro-step in the simulator |
| Instruction processing step by step | `/t2/mars-sim` | MARS simulator (fetch/decode/execute phases) |
| Simple program + Java `run()` | `/t2/mars-sim` | Program 100–106 traced (0023 + FFE9 = 000C); Java simulator loop |
| Assemblers | `/t2/assemblers` | Two-pass animation with symbol table |

### T3 Addressing Modes
| Item | Route | Visual |
|---|---|---|
| ISA design goals, format trade-offs | `/t3/isa-design` | Instruction-format trade-off sliders |
| Immediate, direct, memory indirect, register, register indirect, displacement, stack: EA, references, pros/cons | `/t3/addressing-modes` | Addressing Modes Visualiser (EA arrows, reference counter, full table, x86 examples) |

### T4 Performance
| Item | Route | Visual |
|---|---|---|
| Assessment, response time vs throughput, performance & speed | `/t4/performance-basics` | Performance calculator; examples 1–2 |
| Clock cycle, clock rate, purchasing decision | `/t4/performance-basics` | Clock section, calculator |
| CPU time = IC × CPI × T, MIPS, average CPI | `/t4/cpu-time` | Calculator with sliders, instruction-mix table, machine race |
| Amdahl's law | `/t4/amdahl` | Amdahl slider with before/after bars |
| Every L08 numeric example | `/t4/cpu-time`, `/t4/performance-basics` | Table of Machine A/B and Examples 1–7 (8 in total) with answers |
| Pipelining: stages, timing diagram, speedup, hazards | `/t4/pipelining` | Pipeline diagram filling cycle by cycle (k, n, injected stall) |

### T5 Parallel Architectures
| Flynn: SISD, SIMD, MISD, MIMD | `/t5/flynn` | Four animated stream diagrams |
|---|---|---|

### T6 Memory Hierarchy and Cache
| Item | Route | Visual |
|---|---|---|
| Types of memory, RAM vs ROM | `/t6/memory-types` | SRAM/DRAM/ROM table |
| Hierarchy pyramid, speed/cost/size | `/t6/memory-types` | Interactive pyramid |
| Request flow, hit/miss/hit rate/miss rate/penalty/hit time/block | `/t6/cache-basics` | Request flow text (MOV AL,[08]/[09]) |
| Locality (temporal, spatial) | `/t6/cache-basics` | Locality demo (row vs column walk, hit/miss counter) |
| EAT and examples | `/t6/cache-basics` | EAT calculator with slide presets (L12 slip noted) |
| Direct mapped: split, "your turn", controller logic, simulation, deck-10 trace | `/t6/direct-mapped` | Address splitter + cache simulator (deck 10 preset, L12 simulation preset) |
| Fully associative, price | `/t6/associative` | Organisation morph, splitter |
| Set associative, 2-way, S/E/B, addressing caches | `/t6/associative` | Organisation morph (1/2/4/8-way) |
| Replacement: LRU (deck 11 traces), FIFO, random | `/t6/replacement` | Cache simulator presets deck 11 Ex02 and Ex03 with LRU bits |
| Types of misses, cache parameters | `/t6/misses` | Simulator classifies each miss as compulsory, capacity or conflict |
| Direct-mapped disadvantage (thrashing) | `/t6/misses` | Thrash preset (1AB/3AB), switch to 2-way |
| Write policies | `/t6/write-policies` | Policy demo (cache vs memory, dirty bit, bus) + simulator write options |
| Deck 13 Examples 01, 02, 03 | `/t6/cache-examples` | Simulator presets with memory preloaded; summary table |
| Full simulator | `/cache-sim` | Centrepiece page |

### T7 I/O and Interrupts
| Item | Route | Visual |
|---|---|---|
| System bus lines | `/t7/bus-io` | Bus scroll story |
| Programmed I/O, interrupt-driven, DMA | `/t7/bus-io` | Side-by-side CPU-time race |
| Interrupt definition, ISR, resume | `/t7/interrupts` | Interrupt walkthrough |
| Interrupts vs procedures (4 differences) | `/t7/interrupts` | Comparison table |
| Taxonomy: INT n, INT 21h, INTR/NMI, IF, STI/CLI, INTA, 8259, exceptions | `/t7/interrupts` | Walkthrough with STI/CLI toggle and NMI mode |
| IVT/IDT processing, INT 10h → F000:F065 | `/t7/ivt` | IVT lookup |
| Dedicated interrupts 0–4 | `/t7/ivt` | Type cards; divide error, INT 3 and INTO also work in the debugger |

## Part B: Assembly (every code block has "Open in debugger")

### A1 Intro to Assembly
| Item | Route | Visual |
|---|---|---|
| Statements, labels, mnemonics, operands, comments, identifiers | `/a1/statements` | Anatomy tables, register anatomy |
| Template, .DATA/.CODE, INCLUDE, PROC/ENDP/END, exit | `/a1/template` | Embedded debugger (AddSub) |
| Literals, radix, expressions, char/string constants | `/a1/template` | Constants table |
| AddSub and modified version | `/a1/template` | AddSub (debugger) + AddSub2 |
| Life cycle, listing file | `/a1/lifecycle` | Tool-chain table |
| Two-pass assembler, symbol table | `/a1/lifecycle`, `/t2/assemblers` | Symbol table example, two-pass animation |
| Intrinsic types | `/a1/data` | Types table |
| Data definitions, arrays, strings, multi-line, DUP | `/a1/data` | Data Definition Visualiser (bytes, offsets, little endian) |
| =, EQU, TEXTEQU, ($ − array) | `/a1/operators` | Constants table |
| OFFSET, ALIGN, TYPE, LENGTHOF, SIZEOF, multi-line, PTR | `/a1/operators` | Embedded debugger + Endian program |

### A2 Data Transfer and Arithmetic
| MOV rules, MOVZX, MOVSX, XCHG | `/a2/mov` | Debugger (Extend.asm), MOV examples with invalid list |
|---|---|---|
| Little endian | `/a1/operators`, `/a2/mov` | Memory byte view in debugger, DataDefViz |
| OFFSET/ALIGN/TYPE/LENGTHOF/SIZEOF reinforced | `/a1/operators`, Lab 06 | |
| ADD, SUB, INC, DEC, NEG and flags | `/a2/arithmetic` | Debugger with flag reasons |
| Flags with hardware view | `/a2/flags` | Debugger (flags program) + Overflow Playground |
| "Evaluate this" | `/a2/arithmetic` | Evaluate.asm (fixed sum 00014AE0h) |
| ADC, SBB, multiword | `/a2/adc-sbb` | 64-bit add in debugger |

### A3 Boolean and Comparison
| Flags review, OF rule | `/a2/flags`, `/a3/test-cmp` | |
|---|---|---|
| AND, OR, XOR, NOT diagrams | `/a3/boolean` | Bitwise playground |
| Applications (uppercase, ASCII digit, even, nonzero, negative) | `/a3/boolean` | Playground presets + BoolApps.asm + text |
| TEST, CMP, unsigned/signed outcomes | `/a3/test-cmp` | Debugger (Compare.asm), outcome table |

### A4 Control Structures
| 4 structures, JMP | `/a4/jumps` | |
|---|---|---|
| Conditional jumps by flag, equality, unsigned, signed | `/a4/jumps` | Jump Decider, jump tables, Jumps.asm |
| if, if-else, compound, Examples 1–4, Quiz 3 | `/a4/decisions` | HLL→ASM cards (animated jump paths), Examples table, Quiz3.asm |
| while, do-while, LOOP, for, switch | `/a4/loops` | HLL cards, debugger (while), LoopSum.asm |
| "Your turn" exercises | `/a4/decisions`, `/a4/loops` | IfElse.asm, Compound.asm, While.asm |

### A5 Stack and Procedures
| Runtime stack, PUSH/POP, PUSHFD, PUSHAD | `/a5/stack` | Stack scroll story + debugger stack view |
|---|---|---|
| Save registers, reverse string, nested loop | `/a5/stack` | RevString.asm, Nested.asm |
| Procedures, SumOf, CALL/RET, nested calls | `/a5/procedures` | Debugger, Nested.asm |
| Local and global labels | `/a5/procedures` | Text |
| Register vs stack parameters, USES, when not to push | `/a5/parameters` | ArraySum (USES), SumRS.asm, BadPush.asm |
| Stack frame / activation record | `/a5/parameters`, `/a6/stack-frames` | Stack Frame Builder |
| Irvine32 procedures and Examples 1–6 | `/a5/irvine` | Procedure table, Example 3 in debugger, IrvineIO.asm (1, 2a, 4, 5, 6), Gotoxy |

### A6 Advanced Procedures
| Frame creation | `/a6/stack-frames` | Stack Frame Builder |
|---|---|---|
| By value vs by reference | `/a6/stack-frames` | ByValRef.asm |
| ArrayFill | `/a6/stack-frames` | ArrayFill.asm |
| EBP offsets, frame pointer | `/a6/stack-frames` | Builder shows [EBP±n] live |
| RET n, caller vs callee, Difference | `/a6/cleanup` | AddTwo C vs STDCALL in debugger, Difference.asm, Test.asm (ret 12) |
| Saving registers, USES generated code | `/a5/parameters`, `/a6/cleanup` | Debugger shows generated instructions |
| Locals, LOCAL, ENTER/LEAVE | `/a6/locals` | Locals.asm, LocalDir.asm |
| LEA vs OFFSET | `/a6/locals` | Builder note, LocalDir.asm |
| Recursion, CalcSum, Factorial, 12 bytes, 12! | `/a6/recursion` | Recursion visualiser (frames, depth, EAX) |

## Part C: Labs
| Lab | Route | Program | Notes |
|---|---|---|---|
| 01 Java conversions | `/labs/01` | Conversions.java | Java page, 4 tasks |
| 02 16-bit ISA | `/labs/02` | Lab02.asm | link to MARS simulator |
| 03 Debug tool & INT | `/labs/03` | Lab03.asm (INT 3, DumpRegs) | VS debugger keys, INT 21h reference |
| 04 Intro + VS setup | `/labs/04` | Lab04.asm (ReadInt/WriteInt) | 12-step setup checklist |
| 05 BYTE/WORD/DWORD | `/labs/05` | Lab05.asm (DumpMem) | |
| 06 Transfer, arithmetic, flags, operators | `/labs/06` | Lab06.asm | |
| 07 Arrays, LOOP, nested LOOP | `/labs/07` | Lab07.asm | |
| 08 Procedures | `/labs/08` | Lab08.asm | |
| 09 Boolean | `/labs/09` | Lab09.asm | |
| 10 Signed vs unsigned jumps | `/labs/10` | Lab10.asm | |
| 11 HLL structures | `/labs/11` | Lab11.asm | |
| 12 Shifts and rotates (Irvine ch. 7) | `/labs/12` | Lab12.asm | |
| 13 MUL/IMUL (Irvine ch. 7) | `/labs/13` | Lab13.asm | |
| 14 DIV/IDIV, CBW/CWD/CDQ (Irvine ch. 7) | `/labs/14` | Lab14.asm | |

Every lab page has a goal, concept bullets, the full program with "Open in debugger", the expected console output, 4 tasks with hidden solutions and viva Q&A.

## Global features
| Requirement | Where |
|---|---|
| Zoomable machine home with breadcrumb | `/` (PC → board → CPU → memory, scale + blur) |
| Three entrances | `/theory`, `/assembly`, `/labs` |
| Unit colours, dark + light theme | `styles.css` variables, theme toggle |
| Step controls (play, pause, step, replay, speed) | `StepControls` on every animation; ← → space |
| Scroll storytelling | T2 von Neumann, T7 bus, A5 stack |
| x86 step debugger | `/debugger` and embedded on topic pages |
| Cache simulator | `/cache-sim` and embedded |
| Progress tracking (localStorage, try/catch) | `lib/progress.ts`; track cards and topic pages |
| Cheat sheets | `/cheatsheet/theory`, `/cheatsheet/assembly`, `/cheatsheet/labs` (printable) |
| Exam mode | `/exam` (units, count, timer, per-unit breakdown) |
| Search, shortcuts | Ctrl+K or / opens search; ← → space drive animations |
| Responsive, touch, reduced motion | Tailwind breakpoints, touch-sized controls, `prefers-reduced-motion` honoured |

## Slide corrections shown on the site
- L04: Store 106 is 2106h (the slide prints 4106).
- L07: the flag comments sit one line below their instructions; the site puts each comment on its own line.
- Deck 10: 0x0F3 is a miss (5 misses in total); 0x0F4 gives the hit the slide intended.
- L12: the EAT "your turn" answer is 11.9 ns, not 11 ns.
- Deck 11 Example 03: the last frame says 0x59 but shows the bits of 0x23.
- L08 Example 3: the slide rounds 0.1846 s to 0.18 s (1.11×); the exact ratio is 1.08×.
- L04 `run()`: the slide masks the address with 255; a 12-bit address needs 0xFFF.
