import { Fragment } from 'react'
import { useNavigate } from 'react-router-dom'
import { openInDebugger } from '../lib/debuggerBus'

const KW = new Set(('mov movzx movsx xchg add sub inc dec neg adc sbb and or xor not test cmp jmp je jne jz jnz ja jae jb jbe jg jge jl jle jna jnae jnb jnbe jng jnge jnl jnle jc jnc jo jno js jns jp jnp jpe jpo jcxz jecxz loop loope loopz loopne loopnz push pop pushad popad pushfd popfd pusha popa call ret lea mul imul div idiv shl shr sal sar rol ror rcl rcr stc clc cmc cbw cwd cdq int into iret sti cli nop enter leave hlt').split(' '))
const REG = /^(e?[abcd]x|[abcd][hl]|e?si|e?di|e?bp|e?sp|eip|[cdefgs]s)$/i
const DIR = /^(\.data|\.code|\.stack|\.model|\.386|include|proc|endp|end|byte|sbyte|word|sword|dword|sdword|qword|tbyte|real4|real8|real10|dup|offset|type|lengthof|sizeof|ptr|equ|textequ|align|uses|local|proto|invoke|exit|label|comment)$/i

/** Tiny MASM tokenizer for highlighting. */
export function highlightLine(line: string, lang: 'masm' | 'java' | 'text' = 'masm') {
  if (lang === 'text') return <>{line || ' '}</>
  const ci = lang === 'java' ? line.indexOf('//') : findComment(line)
  const codePart = ci >= 0 ? line.slice(0, ci) : line
  const comment = ci >= 0 ? line.slice(ci) : ''
  const parts = codePart.split(/("[^"]*"|'[^']*'|[A-Za-z_@?$.][\w@?$.]*:?|\b[0-9][0-9A-Fa-f]*[hHbBdDoO]?\b|\s+|[^\sA-Za-z0-9_"'])/).filter(Boolean)
  const JAVA_KW = /^(public|private|static|void|int|double|long|String|class|return|while|for|if|else|new|char|boolean|import|true|false)$/
  return (
    <>
      {parts.map((p, i) => {
        let cls = ''
        if (/^["']/.test(p)) cls = 'tok-str'
        else if (/^[0-9]/.test(p)) cls = 'tok-num'
        else if (lang === 'java') cls = JAVA_KW.test(p) ? 'tok-kw' : ''
        else if (/:$/.test(p)) cls = 'tok-lbl'
        else if (KW.has(p.toLowerCase())) cls = 'tok-kw'
        else if (REG.test(p)) cls = 'tok-reg'
        else if (DIR.test(p)) cls = 'tok-dir'
        return cls ? <span key={i} className={cls}>{p}</span> : <Fragment key={i}>{p}</Fragment>
      })}
      {comment && <span className="tok-com">{comment}</span>}
      {!line && ' '}
    </>
  )
}
function findComment(line: string) {
  let q: string | null = null
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) { if (c === q) q = null }
    else if (c === '"' || c === "'") q = c
    else if (c === ';') return i
  }
  return -1
}

export function CodeBlock({ code, title, activeLine, lang = 'masm', runnable = true, input, compact }: {
  code: string; title?: string; activeLine?: number; lang?: 'masm' | 'java' | 'text'; runnable?: boolean; input?: string[]; compact?: boolean
}) {
  const nav = useNavigate()
  const lines = code.replace(/\n$/, '').split('\n')
  return (
    <div className="glass overflow-hidden">
      {(title || (runnable && lang === 'masm')) && (
        <div className="flex items-center gap-2 px-3 py-2 border-b line text-xs">
          <span className="flex gap-1"><i className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" /><i className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" /><i className="w-2.5 h-2.5 rounded-full bg-[#28c840]" /></span>
          <span className="mono muted truncate">{title ?? (lang === 'java' ? 'Main.java' : 'program.asm')}</span>
          {runnable && lang === 'masm' && (
            <button className="btn btn-u !min-h-0 !py-1 ml-auto text-xs" onClick={() => { openInDebugger(code, title, input); nav('/debugger') }}>
              ▶ Open in debugger
            </button>
          )}
        </div>
      )}
      <pre className={`code overflow-x-auto scrollbar-thin ${compact ? 'py-2' : 'py-3'}`}>
        {lines.map((l, i) => (
          <div key={i} className={`ln ${activeLine === i ? 'active' : ''}`}>
            <span className="no">{i + 1}</span>
            <span className="whitespace-pre">{highlightLine(l, lang)}</span>
          </div>
        ))}
      </pre>
    </div>
  )
}
