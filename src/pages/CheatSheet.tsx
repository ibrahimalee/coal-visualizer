import { Link, useParams } from 'react-router-dom'
import { UNITS, unitVar } from '../content/units'
import { topicsOfUnit, LABS } from '../content'
import { Rich } from './TopicPage'

const ASM_REF: [string, string, string][] = [
  ['MOV d, s', 'd ← s (same size, not mem→mem)', 'none'],
  ['MOVZX / MOVSX d, s', 'zero / sign extend into a larger d', 'none'],
  ['XCHG a, b', 'swap (one must be a register)', 'none'],
  ['ADD / SUB d, s', 'd ← d ± s', 'CF ZF SF OF AF PF'],
  ['ADC / SBB d, s', 'd ← d ± s ± CF', 'CF ZF SF OF AF PF'],
  ['INC / DEC d', 'd ± 1', 'all but CF'],
  ['NEG d', 'd ← 0 − d', 'CF ZF SF OF AF PF'],
  ['MUL s', 'AX ← AL·s · DX:AX ← AX·s · EDX:EAX ← EAX·s', 'CF OF (upper half ≠ 0)'],
  ['IMUL s / r,s / r,s,imm', 'signed multiply', 'CF OF'],
  ['DIV / IDIV s', 'AX÷s → AL q, AH r · DX:AX÷s · EDX:EAX÷s → EAX q, EDX r', 'undefined (INT 0 on overflow)'],
  ['CBW / CWD / CDQ', 'sign-extend AL→AX, AX→DX:AX, EAX→EDX:EAX', 'none'],
  ['AND / OR / XOR d, s', 'bitwise', 'CF=0 OF=0, ZF SF PF'],
  ['NOT d', 'flip all bits', 'none'],
  ['TEST a, b / CMP a, b', 'AND / SUB without storing', 'like AND / SUB'],
  ['SHL SHR SAL SAR d, n', 'shift; last bit out → CF', 'CF ZF SF PF (OF if n=1)'],
  ['ROL ROR RCL RCR d, n', 'rotate (RCx through CF)', 'CF (OF if n=1)'],
  ['JMP L', 'EIP ← L', 'none'],
  ['LOOP L', 'ECX−−; jump if ECX ≠ 0', 'none'],
  ['PUSH s / POP d', 'ESP −= 4; [ESP] ← s · d ← [ESP]; ESP += 4', 'none'],
  ['PUSHAD / POPAD · PUSHFD / POPFD', 'all general registers · EFLAGS', 'POPFD restores flags'],
  ['CALL p / RET [n]', 'push return address, jump · pop EIP (ESP += n)', 'none'],
  ['ENTER n,0 / LEAVE', 'build / remove a stack frame', 'none'],
  ['LEA r, [m]', 'r ← address of m (run time)', 'none'],
  ['STC / CLC / CMC · STI / CLI', 'set / clear / complement CF · set / clear IF', 'CF · IF'],
  ['INT n / IRET', 'software interrupt / return from ISR', 'IF TF cleared on entry'],
]
const JUMPS: [string, string][] = [['JE/JZ', 'ZF=1'], ['JNE/JNZ', 'ZF=0'], ['JA/JNBE', 'CF=0 ∧ ZF=0 (unsigned >)'], ['JAE/JNB', 'CF=0'], ['JB/JNAE', 'CF=1 (unsigned <)'], ['JBE/JNA', 'CF=1 ∨ ZF=1'], ['JG/JNLE', 'ZF=0 ∧ SF=OF (signed >)'], ['JGE/JNL', 'SF=OF'], ['JL/JNGE', 'SF≠OF (signed <)'], ['JLE/JNG', 'ZF=1 ∨ SF≠OF'], ['JC/JNC · JO/JNO · JS/JNS · JP/JNP', 'single flag'], ['JCXZ/JECXZ', 'CX/ECX = 0']]
const IRVINE: [string, string][] = [['WriteString', 'EDX = offset'], ['WriteInt / WriteDec / WriteHex / WriteBin', 'EAX'], ['WriteChar', 'AL'], ['Crlf', 'new line'], ['ReadInt / ReadDec / ReadHex', '→ EAX'], ['ReadChar', '→ AL'], ['ReadString', 'EDX = buffer, ECX = max → EAX = length'], ['RandomRange', 'EAX = n → 0…n−1'], ['Randomize', 'seed'], ['Delay', 'EAX = ms'], ['SetTextColor', 'EAX = fg + bg×16'], ['Gotoxy', 'DH row, DL col'], ['Clrscr', 'clear'], ['DumpRegs', 'show registers'], ['DumpMem', 'ESI start, ECX count, EBX unit']]

export default function CheatSheet() {
  const { track = 'theory' } = useParams()
  const tabs = [['theory', '🧠 Theory'], ['assembly', '💻 Assembly'], ['labs', '🧪 Labs']]
  const units = UNITS.filter((u) => u.track === track)
  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end gap-3 print:hidden">
        <h1 className="h-display text-3xl sm:text-4xl font-bold">📄 Cheat sheet</h1>
        <div className="flex gap-1 ml-auto">{tabs.map(([k, l]) => <Link key={k} to={`/cheatsheet/${k}`} className={`btn ${k === track ? 'btn-u' : ''}`} style={{ ['--u' as string]: 'var(--u-T6)' }}>{l}</Link>)}</div>
        <button className="btn" onClick={() => window.print()}>🖨️ Print</button>
      </header>

      {track !== 'labs' && (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {units.map((u) => (
            <section key={u.id} className="glass p-4 break-inside-avoid" style={{ ['--u' as string]: unitVar(u.id), borderTop: `3px solid ${unitVar(u.id)}` }}>
              <h2 className="h-display text-lg"><span className="text-u">{u.id}</span> {u.emoji} {u.title}</h2>
              {topicsOfUnit(u.id).map((t) => (
                <div key={t.slug} className="mt-3">
                  <Link to={`/${t.slug}`} className="font-bold text-sm text-u hover:underline">{t.title}</Link>
                  <ul className="text-xs grid gap-0.5 mt-1">{t.keyPoints.map((k, i) => <li key={i}>• <Rich text={k} /></li>)}</ul>
                  {t.formula && <div className="formula text-xs mt-1">{t.formula.map((f, i) => <div key={i}>{f}</div>)}</div>}
                </div>
              ))}
            </section>
          ))}
        </div>
      )}

      {track === 'assembly' && (
        <div className="grid lg:grid-cols-[1.6fr_1fr] gap-4" style={{ ['--u' as string]: 'var(--u-A2)' }}>
          <section className="glass p-4 overflow-x-auto"><h2 className="h-display text-lg mb-2">Instruction reference</h2>
            <table className="t text-xs"><thead><tr><th>Instruction</th><th>Effect</th><th>Flags</th></tr></thead><tbody>{ASM_REF.map((r) => <tr key={r[0]}><td className="mono whitespace-nowrap">{r[0]}</td><td>{r[1]}</td><td className="mono">{r[2]}</td></tr>)}</tbody></table></section>
          <div className="grid gap-4 content-start">
            <section className="glass p-4"><h2 className="h-display text-lg mb-2">Conditional jumps</h2><table className="t text-xs"><tbody>{JUMPS.map((r) => <tr key={r[0]}><td className="mono">{r[0]}</td><td>{r[1]}</td></tr>)}</tbody></table></section>
            <section className="glass p-4"><h2 className="h-display text-lg mb-2">Stack frame</h2><div className="formula text-xs">push ebp / mov ebp, esp / sub esp, n<br />[EBP+8] arg 1 · [EBP+12] arg 2 · [EBP+4] return<br />[EBP−4] local 1 · [EBP−8] local 2<br />mov esp, ebp / pop ebp / ret n</div></section>
          </div>
        </div>
      )}

      {track === 'labs' && (
        <div className="grid lg:grid-cols-2 gap-4" style={{ ['--u' as string]: 'var(--u-LAB)' }}>
          <section className="glass p-4"><h2 className="h-display text-lg mb-2">Program template</h2>
            <pre className="mono text-xs p-3 rounded-lg" style={{ background: 'var(--panel-solid)' }}>{'INCLUDE Irvine32.inc\n\n.data\n    ; variables\n\n.code\nmain PROC\n    ; instructions\n    exit\nmain ENDP\nEND main'}</pre>
            <h3 className="font-bold mt-3 text-sm">Visual Studio keys</h3>
            <p className="text-xs">Ctrl+F5 run · F5 debug · F9 breakpoint · F10 step over · F11 step into · Debug → Windows → Registers / Memory</p></section>
          <section className="glass p-4"><h2 className="h-display text-lg mb-2">Irvine32 procedures</h2><table className="t text-xs"><tbody>{IRVINE.map((r) => <tr key={r[0]}><td className="mono">{r[0]}</td><td>{r[1]}</td></tr>)}</tbody></table></section>
          <section className="glass p-4 lg:col-span-2"><h2 className="h-display text-lg mb-2">Labs at a glance</h2>
            <div className="grid sm:grid-cols-2 gap-2">{LABS.map((l) => <Link key={l.slug} to={`/${l.slug}`} className="text-sm hover:underline"><b className="mono text-u">Lab {String(l.num).padStart(2, '0')}</b> {l.title}: <span className="muted">{l.goal}</span></Link>)}</div></section>
        </div>
      )}
    </div>
  )
}
