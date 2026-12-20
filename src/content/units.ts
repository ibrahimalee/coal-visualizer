import type { Unit } from './types'

export const UNITS: Unit[] = [
  { id: 'T1', track: 'theory', title: 'Data Representation', short: 'Data', emoji: '🔢', lectures: 'L02, L03', loc: 'regs', blurb: 'Bases, signed numbers, overflow and IEEE-754 floats.' },
  { id: 'T2', track: 'theory', title: 'Computer System & Instruction Cycle', short: 'MARS', emoji: '🔁', lectures: 'L04', loc: 'cu', blurb: 'Von Neumann, fetch-decode-execute and the MARS machine.' },
  { id: 'T3', track: 'theory', title: 'Addressing Modes', short: 'Addressing', emoji: '🎯', lectures: 'L06', loc: 'cu', blurb: 'Seven ways an instruction finds its operand.' },
  { id: 'T4', track: 'theory', title: 'Performance', short: 'Performance', emoji: '⏱️', lectures: 'L08', loc: 'cpu', blurb: 'CPU time, CPI, Amdahl and pipelining.' },
  { id: 'T5', track: 'theory', title: 'Parallel Architectures', short: 'Flynn', emoji: '🧩', lectures: 'L11', loc: 'cpu', blurb: "Flynn's taxonomy: SISD, SIMD, MISD, MIMD." },
  { id: 'T6', track: 'theory', title: 'Memory Hierarchy & Cache', short: 'Cache', emoji: '⚡', lectures: 'L12, Cache 10–13', loc: 'cache', blurb: 'Pyramid, locality, mapping, replacement and write policies.' },
  { id: 'T7', track: 'theory', title: 'I/O & Interrupts', short: 'Interrupts', emoji: '🚨', lectures: 'L15, L16', loc: 'bus', blurb: 'Buses, polling vs interrupts vs DMA, IVT and ISRs.' },
  { id: 'A1', track: 'assembly', title: 'Intro to Assembly Language', short: 'Basics', emoji: '📜', lectures: 'L05', loc: 'memory', blurb: 'Statements, the Irvine32 template, data definitions and operators.' },
  { id: 'A2', track: 'assembly', title: 'Data Transfer & Arithmetic', short: 'MOV & ADD', emoji: '➕', lectures: 'L07', loc: 'alu', blurb: 'MOV family, little endian, ADD/SUB and the six flags.' },
  { id: 'A3', track: 'assembly', title: 'Boolean & Comparison', short: 'Boolean', emoji: '🔣', lectures: 'L17', loc: 'alu', blurb: 'AND, OR, XOR, NOT, TEST and CMP.' },
  { id: 'A4', track: 'assembly', title: 'Control Structures', short: 'Jumps', emoji: '🔀', lectures: 'L10', loc: 'cu', blurb: 'Jcc tables, if/else, loops and switch in assembly.' },
  { id: 'A5', track: 'assembly', title: 'Stack & Procedures', short: 'Stack', emoji: '🥞', lectures: 'L13, L14', loc: 'stack', blurb: 'PUSH/POP, CALL/RET, parameters and Irvine32.' },
  { id: 'A6', track: 'assembly', title: 'Advanced Procedures', short: 'Frames', emoji: '🏗️', lectures: 'L18', loc: 'stack', blurb: 'Stack frames, EBP offsets, locals, LEA and recursion.' },
]

export const unitById = (id: string) => UNITS.find((u) => u.id === id)!
export const unitVar = (id: string) => `var(--u-${id})`
export const LAB_COLOR = 'var(--u-LAB)'
