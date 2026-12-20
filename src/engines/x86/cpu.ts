import { parse, REGS, REG32_NAMES, IRVINE_PROCS, type Instr, type Operand, type Program } from './parse'

export const FLAG_NAMES = ['CF', 'PF', 'AF', 'ZF', 'SF', 'TF', 'IF', 'DF', 'OF'] as const
export type FlagName = typeof FLAG_NAMES[number]
const FLAG_BIT: Record<FlagName, number> = { CF: 0, PF: 2, AF: 4, ZF: 6, SF: 7, TF: 8, IF: 9, DF: 10, OF: 11 }

export const STACK_TOP = 0x0012ffc4
const MASK = [0, 0xff, 0xffff, 0, 0xffffffff]
const SIGN = [0, 0x80, 0x8000, 0, 0x80000000]

export interface StackNote { addr: number; label: string }
export interface StepInfo {
  line: number
  text: string
  regs: string[] // changed 32-bit register names
  flags: Partial<Record<FlagName, string>> // flag -> reason
  mem: { addr: number; size: number }[]
  note: string
  jumped?: boolean
}
interface Undo {
  regs: number[]; flags: number; eip: number; outLen: number; inPos: number; halted: boolean; haltReason: string
  mem: [number, number | undefined][]; notes: StackNote[]; callDepth: number; info: StepInfo | null; color: number
}

const parity = (v: number) => { let x = v & 0xff, c = 0; while (x) { c += x & 1; x >>= 1 } return c % 2 === 0 }
const hex = (v: number, d = 8) => (v >>> 0).toString(16).toUpperCase().padStart(d, '0')
export const toSigned = (v: number, size: number) => { if (size === 4) return v | 0; const m = MASK[size]; v &= m; return v & SIGN[size] ? v - (size === 4 ? 0x100000000 : m + 1) : v }
const u = (v: number, size: number) => (size === 4 ? v >>> 0 : v & MASK[size])

export class CPU {
  prog: Program
  regs = new Uint32Array(8)
  flags = 0x202 | 0x4 // IF=1, PF=1 like the slide DumpRegs (EFL=00000206)
  eip = 0 // instruction index
  mem = new Map<number, number>()
  out = ''
  input: string[] = []
  inPos = 0
  halted = false
  haltReason = ''
  steps = 0
  last: StepInfo | null = null
  notes: StackNote[] = []
  callDepth = 0
  textColor = 7
  private undo: Undo[] = []
  private curMem: [number, number | undefined][] = []
  private rng = 12345

  constructor(source: string | Program, input: string[] = []) {
    this.prog = typeof source === 'string' ? parse(source) : source
    this.prog.data.forEach((v, k) => this.mem.set(k, v))
    this.regs[4] = STACK_TOP
    this.regs[5] = 0x0012fff0
    this.regs[3] = 0x7ffdf000
    this.regs[1] = 0x00000101
    this.regs[2] = 0xffffffff
    this.eip = this.prog.entry
    this.input = input
  }

  // ---------- registers & memory
  getReg(name: string): number {
    const r = REGS[name]
    const v = this.regs[r.idx]
    if (r.size === 4) return v >>> 0
    if (r.size === 2) return v & 0xffff
    return r.high ? (v >> 8) & 0xff : v & 0xff
  }
  setReg(name: string, val: number) {
    const r = REGS[name]
    const v = this.regs[r.idx]
    if (r.size === 4) this.regs[r.idx] = val >>> 0
    else if (r.size === 2) this.regs[r.idx] = (v & 0xffff0000) | (val & 0xffff)
    else if (r.high) this.regs[r.idx] = (v & 0xffff00ff) | ((val & 0xff) << 8)
    else this.regs[r.idx] = (v & 0xffffff00) | (val & 0xff)
  }
  readByte(a: number) { return this.mem.get(a >>> 0) ?? 0 }
  writeByte(a: number, v: number) {
    a >>>= 0
    this.curMem.push([a, this.mem.get(a)])
    this.mem.set(a, v & 0xff)
  }
  read(a: number, size: number) { let v = 0; for (let i = size - 1; i >= 0; i--) v = v * 256 + this.readByte(a + i); return v >>> 0 }
  write(a: number, v: number, size: number) { for (let i = 0; i < size; i++) this.writeByte(a + i, (v >>> (8 * i)) & 0xff) }
  getFlag(f: FlagName) { return (this.flags >> FLAG_BIT[f]) & 1 }
  setFlag(f: FlagName, on: boolean | number) { this.flags = on ? this.flags | (1 << FLAG_BIT[f]) : this.flags & ~(1 << FLAG_BIT[f]) }
  get esp() { return this.regs[4] >>> 0 }

  ea(o: Extract<Operand, { kind: 'mem' }>) {
    let a = o.disp
    for (const t of o.terms) a += this.getReg(t.reg) * t.scale
    return a >>> 0
  }
  size(o: Operand, other?: Operand): number {
    if (o.kind === 'reg') return o.size
    if (o.kind === 'mem' && o.size) return o.size
    if (other && other.kind === 'reg') return other.size
    if (other && other.kind === 'mem' && other.size) return other.size
    return 4
  }
  val(o: Operand, size: number): number {
    if (o.kind === 'reg') return this.getReg(o.reg)
    if (o.kind === 'imm') return u(o.value, size)
    if (o.kind === 'mem') return this.read(this.ea(o), size)
    throw new Error('label used as a value')
  }
  put(o: Operand, v: number, size: number, info: StepInfo) {
    if (o.kind === 'reg') { this.setReg(o.reg, v); const r32 = REG32_NAMES[REGS[o.reg].idx]; if (!info.regs.includes(r32)) info.regs.push(r32) }
    else if (o.kind === 'mem') { const a = this.ea(o); this.write(a, v, size); info.mem.push({ addr: a, size }) }
    else throw new Error('Destination must be a register or memory')
  }

  // ---------- flags
  private szp(r: number, size: number, info: StepInfo) {
    const zf = (r & MASK[size]) === 0
    const sf = (r & SIGN[size]) !== 0
    const pf = parity(r)
    this.setFlag('ZF', zf); this.setFlag('SF', sf); this.setFlag('PF', pf)
    info.flags.ZF = zf ? 'result is 0' : 'result is not 0'
    info.flags.SF = sf ? `MSB (bit ${size * 8 - 1}) of result is 1 → negative if signed` : `MSB (bit ${size * 8 - 1}) of result is 0`
    info.flags.PF = `low byte ${hex(r & 0xff, 2)}h has ${pf ? 'an even' : 'an odd'} number of 1 bits`
  }
  /** ADD-family flags. isSub: a - b computed as a + ~b + 1 (hardware view). */
  private arith(a: number, b: number, carryIn: number, size: number, isSub: boolean, info: StepInfo, keepCF = false) {
    const bits = size * 8
    const m = MASK[size]
    const bb = isSub ? u(~b, size) : b
    const cin = isSub ? 1 - carryIn : carryIn
    const full = a + bb + cin // up to 2^33, exact in JS numbers
    const r = full % (m + 1)
    const carryOut = full > m ? 1 : 0
    const lowMask = m >>> 1
    const carryIntoMsb = ((a & lowMask) + (bb & lowMask) + cin) > lowMask ? 1 : 0
    const of = carryOut ^ carryIntoMsb
    const af = isSub ? ((a & 0xf) < (b & 0xf) + carryIn ? 1 : 0) : (((a & 0xf) + (b & 0xf) + carryIn) > 0xf ? 1 : 0)
    if (!keepCF) {
      const cf = isSub ? 1 - carryOut : carryOut
      this.setFlag('CF', cf)
      info.flags.CF = isSub
        ? (cf ? `borrow: unsigned ${a} < ${b + carryIn} (no carry out of bit ${bits - 1} when adding the 2's complement, CF = NOT carry)` : `no borrow: unsigned ${a} ≥ ${b + carryIn} (carry out of bit ${bits - 1} = 1, CF = NOT carry = 0)`)
        : (cf ? `carry out of bit ${bits - 1}: unsigned result ${a + b + carryIn} does not fit in ${bits} bits` : `no carry out of bit ${bits - 1}`)
    }
    this.setFlag('OF', of)
    info.flags.OF = `carry into MSB = ${carryIntoMsb}, carry out of MSB = ${carryOut} → ${of ? 'they differ → signed overflow' : 'equal → no signed overflow'}`
    this.setFlag('AF', af)
    info.flags.AF = af ? (isSub ? 'borrow from bit 4 into bit 3' : 'carry from bit 3 to bit 4') : (isSub ? 'no borrow into bit 3' : 'no carry from bit 3 to bit 4')
    this.szp(r, size, info)
    return r
  }
  private logicFlags(r: number, size: number, info: StepInfo) {
    this.setFlag('CF', 0); this.setFlag('OF', 0)
    info.flags.CF = 'always cleared by AND/OR/XOR/TEST'
    info.flags.OF = 'always cleared by AND/OR/XOR/TEST'
    this.szp(r, size, info)
  }

  // ---------- stack
  push32(v: number, info: StepInfo, label: string) {
    this.regs[4] = (this.regs[4] - 4) >>> 0
    this.write(this.esp, v, 4)
    info.mem.push({ addr: this.esp, size: 4 })
    if (!info.regs.includes('esp')) info.regs.push('esp')
    this.notes = this.notes.filter((n) => n.addr !== this.esp)
    this.notes.push({ addr: this.esp, label })
  }
  pop32(info: StepInfo) {
    const v = this.read(this.esp, 4)
    this.notes = this.notes.filter((n) => n.addr !== this.esp)
    this.regs[4] = (this.regs[4] + 4) >>> 0
    if (!info.regs.includes('esp')) info.regs.push('esp')
    return v
  }

  // ---------- conditions
  cond(cc: string): boolean {
    const CF = this.getFlag('CF'), ZF = this.getFlag('ZF'), SF = this.getFlag('SF'), OF = this.getFlag('OF'), PF = this.getFlag('PF')
    switch (cc) {
      case 'e': case 'z': return ZF === 1
      case 'ne': case 'nz': return ZF === 0
      case 'a': case 'nbe': return CF === 0 && ZF === 0
      case 'ae': case 'nb': case 'nc': return CF === 0
      case 'b': case 'nae': case 'c': return CF === 1
      case 'be': case 'na': return CF === 1 || ZF === 1
      case 'g': case 'nle': return ZF === 0 && SF === OF
      case 'ge': case 'nl': return SF === OF
      case 'l': case 'nge': return SF !== OF
      case 'le': case 'ng': return ZF === 1 || SF !== OF
      case 'o': return OF === 1
      case 'no': return OF === 0
      case 's': return SF === 1
      case 'ns': return SF === 0
      case 'p': case 'pe': return PF === 1
      case 'np': case 'po': return PF === 0
      case 'cxz': return this.getReg('cx') === 0
      case 'ecxz': return this.getReg('ecx') === 0
    }
    throw new Error('bad condition ' + cc)
  }

  get done() { return this.halted || this.eip >= this.prog.instrs.length }
  get current(): Instr | undefined { return this.prog.instrs[this.eip] }
  addrOf(index: number) { return this.prog.instrs[index]?.addr ?? (this.prog.instrs.length ? this.prog.instrs[this.prog.instrs.length - 1].addr + 1 : 0) }
  indexOfAddr(addr: number) { return this.prog.instrs.findIndex((i) => i.addr === addr) }

  canUndo() { return this.undo.length > 0 }
  stepBack() {
    const u0 = this.undo.pop()
    if (!u0) return
    for (let i = u0.mem.length - 1; i >= 0; i--) { const [a, v] = u0.mem[i]; if (v === undefined) this.mem.delete(a); else this.mem.set(a, v) }
    this.regs.set(u0.regs); this.flags = u0.flags; this.eip = u0.eip; this.out = this.out.slice(0, u0.outLen); this.inPos = u0.inPos
    this.halted = u0.halted; this.haltReason = u0.haltReason; this.notes = u0.notes; this.callDepth = u0.callDepth; this.last = u0.info; this.textColor = u0.color
    this.steps--
  }

  /** Execute one instruction. Returns info about what changed. */
  step(): StepInfo | null {
    if (this.done) { if (!this.halted) { this.halted = true; this.haltReason = 'Reached the end of the code without exit.' } return null }
    const ins = this.prog.instrs[this.eip]
    const snap: Undo = { regs: [...this.regs], flags: this.flags, eip: this.eip, outLen: this.out.length, inPos: this.inPos, halted: this.halted, haltReason: this.haltReason, mem: [], notes: [...this.notes], callDepth: this.callDepth, info: this.last, color: this.textColor }
    this.curMem = snap.mem
    const info: StepInfo = { line: ins.line, text: ins.text, regs: [], flags: {}, mem: [], note: '' }
    let next = this.eip + 1
    try {
      next = this.exec(ins, info, next)
    } catch (e) {
      this.halted = true
      this.haltReason = (e as Error).message
      info.note = '⛔ ' + (e as Error).message
    }
    this.eip = next
    this.steps++
    this.last = info
    this.undo.push(snap)
    if (this.undo.length > 5000) this.undo.shift()
    return info
  }

  run(max = 100000) {
    let n = 0
    while (!this.done && n < max) { this.step(); n++ }
    if (!this.done) { this.halted = true; this.haltReason = `Stopped after ${max} steps (infinite loop?)` }
  }

  private jump(target: Operand, info: StepInfo): number {
    if (target.kind !== 'label') throw new Error('Jump target must be a label')
    const idx = this.prog.labels.get(target.name)
    if (idx === undefined) throw new Error(`Unknown label ${target.text}`)
    info.jumped = true
    return idx
  }

  private exec(ins: Instr, info: StepInfo, next: number): number {
    const [d, s, t] = ins.args
    const op = ins.op
    const need = (n: number) => { if (ins.args.length < n) throw new Error(`${op.toUpperCase()} needs ${n} operand(s)`) }
    const checkSizes = (a: Operand, b: Operand) => {
      if (a.kind !== 'imm' && b.kind !== 'imm') {
        const sa = this.size(a), sb = this.size(b)
        if ((a.kind === 'reg' || (a.kind === 'mem' && a.size)) && (b.kind === 'reg' || (b.kind === 'mem' && b.size)) && sa !== sb)
          throw new Error(`Operand size mismatch (${sa * 8}-bit vs ${sb * 8}-bit). Use MOVZX/MOVSX or PTR.`)
      }
      if (a.kind === 'mem' && b.kind === 'mem') throw new Error('Memory-to-memory operation is not allowed; use a register.')
      if (a.kind === 'imm') throw new Error('An immediate value cannot be the destination.')
    }

    if (op.startsWith('j') && op !== 'jmp') {
      const cc = op.slice(1)
      const taken = this.cond(cc)
      info.note = taken ? `Condition true → jump to ${d.text}` : 'Condition false → fall through to the next instruction'
      return taken ? this.jump(d, info) : next
    }

    switch (op) {
      case 'nop': info.note = 'Do nothing.'; return next
      case 'mov': {
        need(2); checkSizes(d, s)
        const sz = this.size(d, s)
        if (s.kind === 'imm' && d.kind === 'reg' && (s.value > MASK[sz] || s.value < -(MASK[sz] + 1) / 2) && sz < 4) throw new Error(`Immediate ${s.text} does not fit in ${sz * 8} bits`)
        const v = this.val(s, sz)
        this.put(d, v, sz, info)
        info.note = `${d.text} ← ${hex(v, sz * 2)}h. MOV changes no flags.`
        return next
      }
      case 'movzx': case 'movsx': {
        need(2)
        if (d.kind !== 'reg') throw new Error(`${op.toUpperCase()} destination must be a register`)
        const ss = this.size(s)
        if (ss >= d.size) throw new Error(`${op.toUpperCase()} source must be smaller than the destination`)
        let v = this.val(s, ss)
        if (op === 'movsx') v = u(toSigned(v, ss), d.size)
        this.put(d, v, d.size, info)
        info.note = op === 'movzx' ? `Upper bits filled with 0 → ${hex(v, d.size * 2)}h` : `Upper bits filled with the sign bit (${(this.val(s, ss) & SIGN[ss]) ? 1 : 0}) → ${hex(v, d.size * 2)}h`
        return next
      }
      case 'xchg': {
        need(2)
        if (d.kind === 'mem' && s.kind === 'mem') throw new Error('XCHG cannot exchange two memory operands')
        if (d.kind === 'imm' || s.kind === 'imm') throw new Error('XCHG does not accept immediate operands')
        const sz = this.size(d, s)
        const a = this.val(d, sz), b = this.val(s, sz)
        this.put(d, b, sz, info); this.put(s, a, sz, info)
        info.note = `Swapped ${d.text} and ${s.text}.`
        return next
      }
      case 'lea': {
        need(2)
        if (s.kind !== 'mem' || d.kind !== 'reg') throw new Error('LEA needs a register and a memory operand')
        const a = this.ea(s)
        this.put(d, a, d.size, info)
        info.note = `${d.text} ← address ${hex(a)}h (the address itself, no memory read).`
        return next
      }
      case 'add': case 'sub': case 'adc': case 'sbb': case 'cmp': {
        need(2); checkSizes(d, s)
        const sz = this.size(d, s)
        const a = this.val(d, sz), b = this.val(s, sz)
        const cin = op === 'adc' || op === 'sbb' ? this.getFlag('CF') : 0
        const isSub = op === 'sub' || op === 'sbb' || op === 'cmp'
        const r = this.arith(a, b, cin, sz, isSub, info)
        if (op !== 'cmp') this.put(d, r, sz, info)
        const sym = isSub ? '-' : '+'
        info.note = `${hex(a, sz * 2)}h ${sym} ${hex(b, sz * 2)}h${cin ? ` ${sym} CF(1)` : ''} = ${hex(r, sz * 2)}h${op === 'cmp' ? ' (CMP: result discarded, only flags change)' : ''}`
        return next
      }
      case 'inc': case 'dec': {
        need(1)
        const sz = this.size(d)
        if (d.kind === 'mem' && !d.size) throw new Error(`${op.toUpperCase()} on memory needs a size (BYTE/WORD/DWORD PTR)`)
        const a = this.val(d, sz)
        const r = this.arith(a, 1, 0, sz, op === 'dec', info, true)
        this.put(d, r, sz, info)
        info.note = `${d.text} ${op === 'inc' ? '+' : '-'} 1 = ${hex(r, sz * 2)}h. INC/DEC do NOT change CF.`
        return next
      }
      case 'neg': {
        need(1)
        const sz = this.size(d)
        const a = this.val(d, sz)
        const r = this.arith(0, a, 0, sz, true, info)
        this.setFlag('CF', a !== 0)
        info.flags.CF = a !== 0 ? 'operand is nonzero → CF = 1' : 'operand is 0 → CF = 0'
        this.put(d, r, sz, info)
        info.note = `0 - ${hex(a, sz * 2)}h = ${hex(r, sz * 2)}h (two's complement)`
        return next
      }
      case 'and': case 'or': case 'xor': case 'test': {
        need(2); checkSizes(d, s)
        const sz = this.size(d, s)
        const a = this.val(d, sz), b = this.val(s, sz)
        const r = u(op === 'and' || op === 'test' ? a & b : op === 'or' ? a | b : a ^ b, sz)
        this.logicFlags(r, sz, info)
        if (op !== 'test') this.put(d, r, sz, info)
        info.note = `${hex(a, sz * 2)}h ${op === 'test' ? 'AND' : op.toUpperCase()} ${hex(b, sz * 2)}h = ${hex(r, sz * 2)}h${op === 'test' ? ' (TEST: result discarded)' : ''}`
        return next
      }
      case 'not': {
        need(1)
        const sz = this.size(d)
        const r = u(~this.val(d, sz), sz)
        this.put(d, r, sz, info)
        info.note = 'Every bit inverted. NOT changes no flags.'
        return next
      }
      case 'shl': case 'sal': case 'shr': case 'sar': case 'rol': case 'ror': case 'rcl': case 'rcr': {
        need(2)
        const sz = this.size(d)
        const bits = sz * 8
        if (!(s.kind === 'imm' || (s.kind === 'reg' && s.reg === 'cl'))) throw new Error('Shift count must be an immediate or CL')
        let n = (s.kind === 'imm' ? s.value : this.getReg('cl')) & 31
        let v = this.val(d, sz)
        if (n === 0) { info.note = 'Count is 0: nothing changes.'; return next }
        let cf = this.getFlag('CF')
        const orig = v
        for (let i = 0; i < n; i++) {
          const msb = (v & SIGN[sz]) ? 1 : 0, lsb = v & 1
          if (op === 'shl' || op === 'sal') { cf = msb; v = u(v * 2, sz) }
          else if (op === 'shr') { cf = lsb; v = Math.floor(v / 2) }
          else if (op === 'sar') { cf = lsb; v = u(Math.floor(v / 2) | (msb ? SIGN[sz] : 0), sz) }
          else if (op === 'rol') { cf = msb; v = u(v * 2 + msb, sz) }
          else if (op === 'ror') { cf = lsb; v = u(Math.floor(v / 2) + (lsb ? SIGN[sz] : 0), sz) }
          else if (op === 'rcl') { const c = cf; cf = msb; v = u(v * 2 + c, sz) }
          else { const c = cf; cf = lsb; v = u(Math.floor(v / 2) + (c ? SIGN[sz] : 0), sz) }
        }
        this.put(d, v, sz, info)
        this.setFlag('CF', cf)
        info.flags.CF = `last bit shifted/rotated out = ${cf}`
        if (n === 1) {
          const msbR = (v & SIGN[sz]) ? 1 : 0
          let of = 0
          if (op === 'shl' || op === 'sal' || op === 'rol' || op === 'rcl') of = msbR ^ cf
          else if (op === 'shr') of = (orig & SIGN[sz]) ? 1 : 0
          else if (op === 'sar') of = 0
          else of = msbR ^ ((v & (SIGN[sz] >>> 1)) ? 1 : 0)
          this.setFlag('OF', of)
          info.flags.OF = of ? 'sign bit changed by a 1-bit shift' : 'sign bit unchanged'
        }
        if (['shl', 'sal', 'shr', 'sar'].includes(op)) this.szp(v, sz, info)
        info.note = `${hex(orig, sz * 2)}h → ${hex(v, sz * 2)}h (${op.toUpperCase()} by ${n}${op === 'shl' || op === 'sal' ? `, = × ${2 ** n} if no overflow` : op === 'shr' ? `, = unsigned ÷ ${2 ** n}` : op === 'sar' ? `, = signed ÷ ${2 ** n} (rounds down)` : ''})`
        void bits
        return next
      }
      case 'mul': case 'imul': {
        if (op === 'imul' && ins.args.length >= 2) {
          // IMUL reg, r/m  |  IMUL reg, r/m, imm
          if (d.kind !== 'reg' || d.size === 1) throw new Error('Two/three-operand IMUL needs a 16- or 32-bit register destination')
          const sz = d.size
          const a = toSigned(t ? this.val(s, sz) : this.getReg(d.reg), sz)
          const b = toSigned(t ? this.val(t, sz) : this.val(s, sz), sz)
          const full = a * b
          const r = u(full, sz)
          const fits = toSigned(r, sz) === full
          this.put(d, r, sz, info)
          this.setFlag('CF', !fits); this.setFlag('OF', !fits)
          info.flags.CF = info.flags.OF = fits ? 'signed product fits in the destination' : 'signed product was truncated'
          info.note = `${a} × ${b} = ${full}${fits ? '' : ' (truncated!)'}`
          return next
        }
        need(1)
        const sz = this.size(d)
        if (d.kind === 'imm') throw new Error(`${op.toUpperCase()} does not accept an immediate operand`)
        if (d.kind === 'mem' && !d.size) throw new Error('Use BYTE/WORD/DWORD PTR with a memory operand')
        const src = this.val(d, sz)
        const accName = sz === 1 ? 'al' : sz === 2 ? 'ax' : 'eax'
        const acc = this.getReg(accName)
        const big = op === 'mul' ? BigInt(acc) * BigInt(src) : BigInt(toSigned(acc, sz)) * BigInt(toSigned(src, sz))
        const prod = BigInt.asUintN(sz * 16, big)
        const lo = Number(prod & BigInt(MASK[sz])), hi = Number(prod >> BigInt(sz * 8))
        if (sz === 1) { this.setReg('ax', Number(prod)); info.regs.push('eax') }
        else { this.setReg(accName, lo); this.setReg(sz === 2 ? 'dx' : 'edx', hi); info.regs.push('eax', 'edx') }
        const upperUsed = op === 'mul' ? hi !== 0 : BigInt.asIntN(sz * 8, BigInt(lo)) !== big
        this.setFlag('CF', upperUsed); this.setFlag('OF', upperUsed)
        const dest = sz === 1 ? 'AH' : sz === 2 ? 'DX' : 'EDX'
        info.flags.CF = info.flags.OF = upperUsed ? `upper half (${dest}) holds significant bits` : `upper half (${dest}) is only ${op === 'mul' ? 'zeros' : 'sign extension'}`
        info.note = `${accName.toUpperCase()} × ${d.text} = ${big} → ${sz === 1 ? 'AX' : sz === 2 ? 'DX:AX' : 'EDX:EAX'}`
        return next
      }
      case 'div': case 'idiv': {
        need(1)
        const sz = this.size(d)
        if (d.kind === 'imm') throw new Error(`${op.toUpperCase()} does not accept an immediate operand`)
        if (d.kind === 'mem' && !d.size) throw new Error('Use BYTE/WORD/DWORD PTR with a memory operand')
        const divisorU = this.val(d, sz)
        const signed = op === 'idiv'
        const divisor = signed ? BigInt(toSigned(divisorU, sz)) : BigInt(divisorU)
        let dividendU: bigint
        if (sz === 1) dividendU = BigInt(this.getReg('ax'))
        else if (sz === 2) dividendU = (BigInt(this.getReg('dx')) << 16n) | BigInt(this.getReg('ax'))
        else dividendU = (BigInt(this.getReg('edx')) << 32n) | BigInt(this.getReg('eax'))
        const dividend = signed ? BigInt.asIntN(sz * 16, dividendU) : dividendU
        if (divisor === 0n) throw new Error('Divide error (INT 0): division by zero. The CPU raises interrupt type 0.')
        const q = dividend / divisor, r = dividend % divisor
        const maxQ = signed ? BigInt(MASK[sz] >>> 1) : BigInt(MASK[sz])
        const minQ = signed ? -maxQ - 1n : 0n
        if (q > maxQ || q < minQ) throw new Error(`Divide error (INT 0): quotient ${q} does not fit in ${sz * 8} bits. The CPU raises interrupt type 0.`)
        const qu = Number(BigInt.asUintN(sz * 8, q)), ru = Number(BigInt.asUintN(sz * 8, r))
        if (sz === 1) { this.setReg('al', qu); this.setReg('ah', ru) }
        else if (sz === 2) { this.setReg('ax', qu); this.setReg('dx', ru) }
        else { this.setReg('eax', qu); this.setReg('edx', ru) }
        info.regs.push('eax'); if (sz > 1) info.regs.push('edx')
        info.note = `${dividend} ÷ ${divisor} = ${q} remainder ${r} → quotient in ${sz === 1 ? 'AL' : sz === 2 ? 'AX' : 'EAX'}, remainder in ${sz === 1 ? 'AH' : sz === 2 ? 'DX' : 'EDX'}`
        return next
      }
      case 'cbw': this.setReg('ax', u(toSigned(this.getReg('al'), 1), 2)); info.regs.push('eax'); info.note = 'Sign-extend AL into AX.'; return next
      case 'cwd': this.setReg('dx', (this.getReg('ax') & 0x8000) ? 0xffff : 0); info.regs.push('edx'); info.note = 'Sign-extend AX into DX:AX.'; return next
      case 'cwde': this.setReg('eax', u(toSigned(this.getReg('ax'), 2), 4)); info.regs.push('eax'); info.note = 'Sign-extend AX into EAX.'; return next
      case 'cdq': this.setReg('edx', (this.getReg('eax') & 0x80000000) ? 0xffffffff : 0); info.regs.push('edx'); info.note = 'Sign-extend EAX into EDX:EAX.'; return next
      case 'stc': this.setFlag('CF', 1); info.flags.CF = 'STC sets CF'; return next
      case 'clc': this.setFlag('CF', 0); info.flags.CF = 'CLC clears CF'; return next
      case 'cmc': this.setFlag('CF', !this.getFlag('CF')); info.flags.CF = 'CMC complements CF'; return next
      case 'sti': this.setFlag('IF', 1); info.flags.IF = 'STI: maskable interrupts enabled'; return next
      case 'cli': this.setFlag('IF', 0); info.flags.IF = 'CLI: maskable interrupts disabled'; return next
      case 'std': this.setFlag('DF', 1); info.flags.DF = 'STD'; return next
      case 'cld': this.setFlag('DF', 0); info.flags.DF = 'CLD'; return next
      case 'jmp': info.note = `Unconditional jump to ${d.text}`; return this.jump(d, info)
      case 'loop': case 'loopz': case 'loope': case 'loopnz': case 'loopne': {
        const c = (this.getReg('ecx') - 1) >>> 0
        this.setReg('ecx', c); info.regs.push('ecx')
        let taken = c !== 0
        if (op === 'loopz' || op === 'loope') taken = taken && this.getFlag('ZF') === 1
        if (op === 'loopnz' || op === 'loopne') taken = taken && this.getFlag('ZF') === 0
        info.note = `ECX - 1 = ${c}. ${taken ? `ECX ≠ 0 → jump to ${d.text}` : 'ECX = 0 → loop ends'}`
        return taken ? this.jump(d, info) : next
      }
      case 'push': {
        need(1)
        const sz = d.kind === 'reg' ? d.size : d.kind === 'mem' ? (d.size || 4) : 4
        if (sz === 1) throw new Error('Cannot PUSH an 8-bit operand')
        const v = this.val(d, sz)
        if (sz === 2) {
          this.regs[4] = (this.regs[4] - 2) >>> 0; this.write(this.esp, v, 2); info.mem.push({ addr: this.esp, size: 2 }); info.regs.push('esp')
        } else this.push32(v, info, ins.synthetic === 'INVOKE' ? `arg ${d.text}` : d.kind === 'reg' && d.reg === 'ebp' ? 'saved EBP' : d.text)
        info.note = `ESP - ${sz} = ${hex(this.esp)}h; [ESP] ← ${hex(v, sz * 2)}h`
        return next
      }
      case 'pop': {
        need(1)
        const sz = d.kind === 'reg' ? d.size : d.kind === 'mem' ? (d.size || 4) : 4
        if (sz === 2) { const v = this.read(this.esp, 2); this.regs[4] = (this.regs[4] + 2) >>> 0; this.put(d, v, 2, info); info.regs.push('esp') }
        else { const v = this.pop32(info); this.put(d, v, 4, info) }
        info.note = `${d.text} ← [ESP]; ESP + ${sz} = ${hex(this.esp)}h`
        return next
      }
      case 'pushad': case 'pusha': {
        const tmp = this.getReg('esp')
        const names = op === 'pushad' ? REG32_NAMES : ['ax', 'cx', 'dx', 'bx', 'sp', 'bp', 'si', 'di']
        names.forEach((r, i) => this.push32(i === 4 ? tmp : this.getReg(REG32_NAMES[i]), info, `${r.toUpperCase()} (PUSHAD)`))
        info.note = 'Pushed EAX, ECX, EDX, EBX, ESP (original), EBP, ESI, EDI.'
        return next
      }
      case 'popad': case 'popa': {
        for (let i = 7; i >= 0; i--) { const v = this.pop32(info); if (i !== 4) { this.regs[i] = v; info.regs.push(REG32_NAMES[i]) } }
        info.note = 'Popped EDI, ESI, EBP, (skip ESP), EBX, EDX, ECX, EAX.'
        return next
      }
      case 'pushfd': this.push32(this.flags, info, 'EFLAGS'); info.note = 'EFLAGS pushed.'; return next
      case 'popfd': { const v = this.pop32(info); FLAG_NAMES.forEach((f) => { const nv = (v >> FLAG_BIT[f]) & 1; if (nv !== this.getFlag(f)) info.flags[f] = 'restored by POPFD' }); this.flags = v | 2; info.note = 'EFLAGS popped.'; return next }
      case 'call': {
        need(1)
        if (d.kind !== 'label') throw new Error('CALL target must be a procedure name')
        if (IRVINE_PROCS.has(d.name) && !this.prog.labels.has(d.name)) { this.irvine(d.name, info); return this.halted ? this.eip : next }
        const ret = this.addrOf(next)
        this.push32(ret, info, `return addr → ${hex(ret)}h`)
        this.callDepth++
        info.note = `Push return address ${hex(ret)}h, EIP ← ${hex(this.addrOf(this.prog.labels.get(d.name)!))}h (${d.text})`
        return this.jump(d, info)
      }
      case 'ret': {
        const ra = this.pop32(info)
        const n = d && d.kind === 'imm' ? d.value : 0
        if (n) this.regs[4] = (this.regs[4] + n) >>> 0
        this.notes = this.notes.filter((x) => x.addr >= this.esp)
        this.callDepth = Math.max(0, this.callDepth - 1)
        const idx = this.indexOfAddr(ra)
        info.jumped = true
        if (idx < 0) { this.halted = true; this.haltReason = 'RET popped an address that is not in the program (stack is unbalanced?)'; info.note = '⛔ ' + this.haltReason; return this.eip }
        info.note = `EIP ← ${hex(ra)}h (popped)${n ? `, then ESP + ${n} (RET ${n} removes the parameters)` : ''}`
        return idx
      }
      case 'enter': {
        const n = d && d.kind === 'imm' ? d.value : 0
        this.push32(this.getReg('ebp'), info, 'saved EBP')
        this.setReg('ebp', this.esp); info.regs.push('ebp')
        this.regs[4] = (this.regs[4] - n) >>> 0
        info.note = `ENTER ${n},0 = push ebp / mov ebp,esp / sub esp,${n}`
        return next
      }
      case 'leave': {
        this.notes = this.notes.filter((x) => x.addr >= this.getReg('ebp'))
        this.setReg('esp', this.getReg('ebp')); info.regs.push('esp')
        this.setReg('ebp', this.pop32(info)); info.regs.push('ebp')
        info.note = 'LEAVE = mov esp,ebp / pop ebp'
        return next
      }
      case 'int': {
        const n = d.kind === 'imm' ? d.value : 0
        if (n === 3) { info.note = 'INT 3 (opcode CCh): breakpoint. The debugger pauses here.'; this.breakHit = true; return next }
        if (n === 0) throw new Error('INT 0: divide error handler invoked.')
        throw new Error(`INT ${n.toString(16).toUpperCase()}h is a BIOS/DOS service (16-bit real mode). It is not available to 32-bit Irvine32 programs.`)
      }
      case 'into': if (this.getFlag('OF')) throw new Error('INTO with OF = 1 → overflow interrupt (type 4).'); info.note = 'OF = 0, INTO does nothing.'; return next
      case 'exit': this.halted = true; this.haltReason = 'Program exited normally (exit → ExitProcess).'; info.note = 'exit: Irvine macro for INVOKE ExitProcess, 0'; return next
      case 'hlt': this.halted = true; this.haltReason = 'HLT'; return next
      case 'iret': throw new Error('IRET outside an interrupt handler')
    }
    throw new Error(`Instruction ${op.toUpperCase()} is not supported by this simulator`)
  }
  breakHit = false

  // ---------- Irvine32 library (simulated)
  private readInput(): string {
    if (this.inPos < this.input.length) { const l = this.input[this.inPos++]; this.out += l + '\n'; return l }
    throw new Error('Program is waiting for keyboard input. Type a value in the Input box and press Run/Step again.')
  }
  private cstr(addr: number) { let s = ''; for (let a = addr; ; a++) { const b = this.readByte(a); if (!b || s.length > 4000) break; s += String.fromCharCode(b) } return s }
  irvine(name: string, info: StepInfo) {
    const eax = this.getReg('eax')
    switch (name) {
      case 'writeint': { const v = toSigned(eax, 4); this.out += (v >= 0 ? '+' : '') + v; info.note = 'WriteInt: EAX as signed decimal (with sign).'; break }
      case 'writedec': this.out += String(eax >>> 0); info.note = 'WriteDec: EAX as unsigned decimal.'; break
      case 'writehex': this.out += hex(eax); info.note = 'WriteHex: EAX as 8 hex digits.'; break
      case 'writehexb': { const t = this.getReg('ebx'); this.out += hex(eax & MASK[t === 1 ? 1 : t === 2 ? 2 : 4], t * 2 || 8); info.note = 'WriteHexB: EAX in EBX-byte hex.'; break }
      case 'writebin': this.out += (eax >>> 0).toString(2).padStart(32, '0').replace(/(.{4})(?=.)/g, '$1 '); info.note = 'WriteBin: EAX in binary, grouped by 4.'; break
      case 'writebinb': { const t = this.getReg('ebx') || 4; this.out += (eax & MASK[t]).toString(2).padStart(t * 8, '0').replace(/(.{4})(?=.)/g, '$1 '); info.note = 'WriteBinB'; break }
      case 'writechar': this.out += String.fromCharCode(this.getReg('al')); info.note = 'WriteChar: character in AL.'; break
      case 'writestring': this.out += this.cstr(this.getReg('edx')).replace(/\r\n/g, '\n').replace(/\r/g, ''); info.note = 'WriteString: null-terminated string at EDX.'; break
      case 'crlf': this.out += '\n'; info.note = 'Crlf: new line.'; break
      case 'clrscr': this.out = ''; info.note = 'Clrscr: console cleared.'; break
      case 'delay': info.note = `Delay ${eax} ms (skipped in the simulator).`; break
      case 'waitmsg': this.out += 'Press any key to continue...'; info.note = 'WaitMsg'; break
      case 'settextcolor': this.textColor = eax & 0xff; info.note = `SetTextColor: foreground ${eax & 15}, background ${(eax >> 4) & 15}.`; break
      case 'gotoxy': info.note = `Gotoxy row DH=${this.getReg('dh')}, col DL=${this.getReg('dl')} (cursor moves are not drawn here).`; break
      case 'randomize': this.rng = 987654321; info.note = 'Randomize: seed the generator.'; break
      case 'random32': this.rng = (this.rng * 1103515245 + 12345) >>> 0; this.setReg('eax', this.rng); info.regs.push('eax'); info.note = 'Random32'; break
      case 'randomrange': this.rng = (this.rng * 1103515245 + 12345) >>> 0; this.setReg('eax', eax ? (this.rng >>> 8) % eax : 0); info.regs.push('eax'); info.note = `RandomRange: EAX = random 0..${eax - 1}`; break
      case 'getmseconds': this.setReg('eax', 3600000 * 9 + this.steps * 7); info.regs.push('eax'); info.note = 'GetMseconds: milliseconds since midnight.'; break
      case 'readint': { const v = parseInt(this.readInput(), 10); this.setReg('eax', u(isNaN(v) ? 0 : v, 4)); info.regs.push('eax'); info.note = 'ReadInt → EAX (signed).'; break }
      case 'readdec': { const v = parseInt(this.readInput(), 10); this.setReg('eax', u(isNaN(v) ? 0 : v, 4)); info.regs.push('eax'); info.note = 'ReadDec → EAX (unsigned).'; break }
      case 'readhex': { const v = parseInt(this.readInput(), 16); this.setReg('eax', u(isNaN(v) ? 0 : v, 4)); info.regs.push('eax'); info.note = 'ReadHex → EAX.'; break }
      case 'readchar': case 'readkey': { const l = this.readInput(); this.out = this.out.slice(0, -(l.length + 1)); this.setReg('al', l.charCodeAt(0) || 13); info.regs.push('eax'); info.note = 'ReadChar → AL (not echoed).'; break }
      case 'readstring': {
        const l = this.readInput(); const max = this.getReg('ecx'); const s = l.slice(0, max); const a = this.getReg('edx')
        ;[...s].forEach((c, i) => this.writeByte(a + i, c.charCodeAt(0))); this.writeByte(a + s.length, 0)
        info.mem.push({ addr: a, size: s.length + 1 }); this.setReg('eax', s.length); info.regs.push('eax')
        info.note = `ReadString: ${s.length} chars stored at EDX, EAX = length, null byte appended.`; break
      }
      case 'isdigit': { const c = this.getReg('al'); this.setFlag('ZF', c >= 48 && c <= 57); info.flags.ZF = 'set if AL is an ASCII digit'; break }
      case 'dumpregs': {
        const r = (n: string) => `${n.toUpperCase()}=${hex(this.getReg(n))}`
        this.out += `\n  ${r('eax')}  ${r('ebx')}  ${r('ecx')}  ${r('edx')}\n  ${r('esi')}  ${r('edi')}  ${r('ebp')}  ${r('esp')}\n  EIP=${hex(this.addrOf(this.eip + 1))}  EFL=${hex(this.flags)}  CF=${this.getFlag('CF')}  SF=${this.getFlag('SF')}  ZF=${this.getFlag('ZF')}  OF=${this.getFlag('OF')}  AF=${this.getFlag('AF')}  PF=${this.getFlag('PF')}\n\n`
        info.note = 'DumpRegs: registers and flags in hex.'; break
      }
      case 'dumpmem': {
        const start = this.getReg('esi'), n = this.getReg('ecx'), t = this.getReg('ebx') || 1
        let s = `\nDump of offset ${hex(start)}\n-------------------------------\n`
        for (let i = 0; i < n; i++) s += hex(this.read(start + i * t, t), t * 2) + ' '
        this.out += s.trimEnd() + '\n\n'; info.note = 'DumpMem: ESI = address, ECX = count, EBX = unit size.'; break
      }
      case 'exitprocess': this.halted = true; this.haltReason = 'ExitProcess called.'; break
      case 'str_length': { const s = this.cstr(this.getReg('edx')); this.setReg('eax', s.length); info.regs.push('eax'); info.note = 'Str_length (pointer in EDX here) → EAX'; break }
      default: info.note = `${name} is not simulated here (no effect).`
    }
  }

  /** Stack slots from ESP up to the starting stack top (for the animated stack). */
  stackView(extra = 0) {
    const out: { addr: number; value: number; label?: string; isEsp: boolean; isEbp: boolean }[] = []
    const top = STACK_TOP
    const lo = Math.min(this.esp, top) - extra * 4
    for (let a = top - 4; a >= lo; a -= 4) {
      out.push({ addr: a, value: this.read(a, 4), label: this.notes.find((n) => n.addr === a)?.label, isEsp: a === this.esp, isEbp: a === this.getReg('ebp') })
    }
    return out
  }
}

export { hex }
