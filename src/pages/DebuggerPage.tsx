import { useState } from 'react'
import Debugger from '../widgets/Debugger'
import { takeProgram } from '../lib/debuggerBus'
import { SAMPLES } from '../content/samples'

export default function DebuggerPage() {
  const [prog, setProg] = useState(() => takeProgram() ?? { code: SAMPLES[0].code, title: SAMPLES[0].title, input: SAMPLES[0].input })
  return (
    <div className="grid gap-5" style={{ ['--u' as string]: 'var(--u-A2)' }}>
      <header className="flex flex-wrap items-end gap-4">
        <div>
          <h1 className="h-display text-3xl sm:text-4xl font-bold">🐞 x86 <span className="text-u">Step Debugger</span></h1>
          <p className="muted mt-1 max-w-2xl">An in-browser interpreter for the CSC325 instruction subset with simulated Irvine32 calls. Watch registers flash, flags explain themselves, bytes land little-endian in memory and the stack grow downward.</p>
        </div>
        <label className="ml-auto text-sm">Load an example{' '}
          <select className="input text-xs" value="" onChange={(e) => { const s = SAMPLES.find((x) => x.title === e.target.value); if (s) setProg({ code: s.code, title: s.title, input: s.input }) }}>
            <option value="">choose…</option>
            {SAMPLES.map((s) => <option key={s.title}>{s.title}</option>)}
          </select>
        </label>
      </header>
      <Debugger code={prog.code} title={prog.title} input={prog.input} />
    </div>
  )
}
