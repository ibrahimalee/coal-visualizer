# Build: "Inside the Machine", an interactive visual learning site for COAL

## Who it's for
I'm a CS student at COMSATS taking Computer Organization and Assembly Language (CSC325). I learn best from pictures, colours and motion, not walls of text. I want a website that teaches the whole course by **zooming into a computer**: start at the full machine, dive into the motherboard, then the CPU, then registers, ALU, buses, cache and memory. Data travels around as glowing packets, arrows show what goes where, and every concept is something I can see happen and play with.

The goal is to make the course **easier**. Every explanation should be short and in plain words. The visuals carry the explanation and the text supports them. Nothing should feel like a slide deck.

## Files in this folder
- `TOPIC_MAP.md`: the complete list of topics. **Every single bullet must be covered.** Treat it as the checklist.
- `slides/`: the original lecture slides (PDFs, plus PPTX/PPT for lectures 11, 12 and cache decks 10-13). These are the source of truth for definitions, worked examples, numbers and exam-style questions. **Read them, including the diagrams** (render pages to images if needed, since many examples live in figures). Use the slides' own examples and numbers so the site matches what my teacher asks.

Before writing code, read every slide file and TOPIC_MAP.md, then write `CONTENT_PLAN.md` mapping each topic to its scene, interactive and quiz. Make sure nothing in the slides is missing from it. Then build.

## Structure: three separate tracks
The home screen is the zoomable computer, with three clearly separate entrances:
1. **🧠 Theory track**: Units T1 to T7 (data representation, von Neumann/MARS, addressing modes, performance, Flynn's taxonomy, cache, I/O and interrupts)
2. **💻 Assembly track**: Units A1 to A6 (x86 with MASM and Irvine32)
3. **🧪 Labs track**: Labs 01 to 14, kept completely separate from the lectures, with their own page style

Each unit has its own colour that stays the same everywhere: in the nav, on the map, in diagrams and on quiz cards. This helps me remember by colour. Pick a deliberate palette with about 13 distinguishable hues on a dark base. Use a light theme too.

## The core experience: zooming into the machine
- Build a central **"machine view"**: a stylised computer that you can zoom into level by level (PC → motherboard → CPU die → register file / ALU / control unit / cache / buses → memory cells). Use smooth camera-style zoom transitions (scale + blur + parallax) so you always know where you are. A breadcrumb shows the path (Computer › CPU › Cache).
- Each topic lives at a location in the machine. Cache topics zoom into the cache, interrupts show a device firing a signal along the INTR line, stack topics zoom into a memory region with ESP pointing at it, and so on.
- **Animations show cause and effect**: values fly as packets along the address, data and control buses; registers flash when written; flags light up; arrows draw themselves to show data movement. Every animation can be **played, paused, stepped forward/back and replayed**, with a speed control.
- Use scroll-driven storytelling inside a topic: as you scroll, the scene progresses one step at a time, with a short caption (1 to 2 lines) per step.

## Must-have interactive pieces (at minimum)
Theory:
- **Number base lab**: type a number and watch it convert between bases step by step (division ladder, bit weights lighting up, 4-bit hex grouping). Includes fractions.
- **Signed integer explorer**: an 8-bit strip of toggle bits showing unsigned, signed magnitude, 1's and 2's complement values at once. Has an overflow playground for addition/subtraction that shows the carry into and out of the MSB and why CF/OF fire.
- **IEEE-754 builder**: enter a decimal (default -26.625), watch normalisation, bias and the 32-bit layout fill in, colour-coded sign/exponent/mantissa. Also works in reverse.
- **MARS simulator**: animated fetch-decode-execute with PC, MAR, MBR, IR and AC. Each step shows its RTL line. Runs the simple program from L04.
- **Addressing modes visualiser**: the same instruction under each mode, animating how the effective address is found and counting memory references.
- **Performance calculator**: CPU time / CPI / MIPS / Amdahl's law with sliders, plus every L08 example worked step by step. Animated pipeline diagram (stages filling cycle by cycle, speedup shown).
- **Flynn's taxonomy**: 4 animated mini-diagrams of instruction and data streams.
- **Cache simulator** (the centrepiece): choose direct-mapped / fully associative / n-way set associative, cache size, block size, replacement (LRU/FIFO) and write policy (write-through/back, allocate/around). Enter an address trace and watch each address split into tag|index|offset in colour, then fly to its line, with hit/miss shown, LRU and dirty bits updating, and a running hit rate and EAT. Preload the exact traces and examples from the slides (deck 10 addresses, deck 11 LRU trace, deck 13 Examples 01-03, L12 examples).
- **Memory hierarchy pyramid** with speed/cost/size, and a locality demo (temporal vs spatial).
- **I/O methods**: side-by-side animation of programmed I/O (CPU stuck polling), interrupt-driven I/O and DMA. An interrupt walkthrough: device → INTR → INTA → type number on data bus → IVT lookup → ISR → IRET, with an IF flag toggle (STI/CLI) and an NMI comparison. Includes the dedicated interrupts 0-4.

Assembly:
- **x86 step debugger** (the second centrepiece): an in-browser interpreter for the instruction subset the course uses (MOV, MOVZX, MOVSX, XCHG, ADD, SUB, INC, DEC, NEG, ADC, SBB, AND, OR, XOR, NOT, TEST, CMP, all Jcc, JMP, LOOP, PUSH, POP, PUSHAD/POPAD, PUSHFD/POPFD, CALL, RET, RET n, LEA, MUL, IMUL, DIV, IDIV, shifts and rotates, plus simulated Irvine calls like WriteInt, WriteString, Crlf, DumpRegs). It shows EAX..EDI (with AX/AH/AL subdivisions), ESP, EBP and EIP, a live flags panel (CF ZF SF OF PF AC) explaining why each flag changed, a memory view in little-endian bytes, and an animated stack that grows downward. Every code example on the site opens in it with one click.
- **Data definition visualiser**: type `.data` declarations and see the bytes laid out in memory with offsets, with TYPE/LENGTHOF/SIZEOF/OFFSET computed live. Shows DUP and strings.
- **Bitwise playground** for AND/OR/XOR/NOT/TEST showing cleared/unchanged/set/inverted bits, plus the slide applications (uppercase, ASCII digit, even/odd).
- **Jump decider**: set two values, pick CMP and see which Jcc instructions would jump, signed vs unsigned side by side.
- **HLL → ASM translator cards**: if/else, while, do-while, for and switch shown next to their assembly, with flow arrows animating the jump paths.
- **Stack frame builder**: animate push args → CALL → push EBP → mov EBP,ESP → sub ESP for locals, labelling [EBP+8], [EBP+12], [EBP-4]. Shows caller vs callee cleanup and LEA vs OFFSET. A **recursion visualiser** for CalcSum and Factorial stacks frames up and unwinds them.

Labs:
- Each lab page: goal, the concepts in short bullets, the full runnable MASM program (must assemble in Visual Studio with MASM + Irvine32, using `INCLUDE Irvine32.inc` and the flat model), a "run it in the step debugger" button, the expected console output, 3 to 5 practice tasks with hidden solutions, and viva questions with answers. Lab 01 uses Java. Lab 04 includes Visual Studio MASM setup steps with a checklist.

## Every topic page includes
1. A one-line **"In one sentence"** summary
2. The **visual/interactive** (most of the page)
3. **Key points** (max 5 short bullets) and any formula in a highlighted box
4. **Worked example** from the slides: how to attempt it, then one full worked solution step by step, then a similar **practice problem** for me with the answer hidden
5. **⚠️ Common mistakes** (e.g. confusing CF with OF, forgetting little endian, OFFSET on locals, ESP direction)
6. **Quick quiz** (4 to 6 MCQs/numericals in the style of the slides) with instant feedback and explanations
7. "Where am I?": a mini-map of the machine highlighting this topic's location

## Global features
- Progress tracking per topic (localStorage, wrapped in try/catch)
- A **cheat sheet** page per track (formulas, flag rules, jump table, cache address-split formulas, Irvine procedures)
- **Exam mode**: random mixed quiz across chosen units, timed, with a score breakdown by unit
- Global search across topics
- Keyboard shortcuts for the step controls (←/→, space)
- Works well on a laptop and on a phone (around 1080 px wide screens), touch friendly
- Respects `prefers-reduced-motion`

## Visual design
- Bold and premium, like a high-end product site, not a school template. Dark "inside the chip" look: deep background, subtle circuit traces, glowing accents per unit colour, glassy panels. Make it polished and impressive but always readable.
- Good type: a distinctive display font for headings, a clean sans for body, a proper monospace for code and registers.
- Emojis are fine in explanations and headings, but **never inside code blocks**.
- Code blocks: syntax-highlighted MASM with line highlighting synced to the debugger.

## Tech
- Vite + React + TypeScript, Tailwind for styling, Framer Motion for animation and zoom transitions, SVG for diagrams (crisp at any zoom). Use Canvas only where SVG is too slow. React Router with one route per topic and lab.
- Content as typed data/MDX files per topic so it's easy to fix a mistake later.
- The x86 interpreter and the cache simulator are pure TypeScript modules with **unit tests** (Vitest). Test flag results against known x86 behaviour (e.g. `mov al,7Fh / add al,1` → OF=1 SF=1 CF=0 ZF=0) and the cache simulator against every worked example in the cache slides.
- Fully static, deployable to Vercel. No backend.

## Quality bar
- **Accuracy first**: every definition, number and answer must match the slides. Where the slides are ambiguous, follow Irvine 7th ed. and Stallings 8th ed.
- When done, go through TOPIC_MAP.md item by item and confirm each is on the site. Write `COVERAGE.md` as a checklist showing which page covers each item.
- Run the tests, build, and fix all errors and console warnings.
- Build in stages: (1) shell, machine zoom, navigation and design system; (2) x86 debugger and cache simulator engines with tests; (3) Theory track; (4) Assembly track; (5) Labs track; (6) quizzes, exam mode, cheat sheets, search; (7) coverage audit and polish. Commit after each stage.
