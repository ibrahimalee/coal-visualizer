import type { ComponentType } from 'react'
import { motion } from 'framer-motion'

const Box = ({ x, y, w, h, label, on, sub }: { x: number; y: number; w: number; h: number; label: string; on?: boolean; sub?: string }) => (
  <g>
    <motion.rect x={x} y={y} width={w} height={h} rx="10" animate={{ fill: on ? 'var(--u)' : 'var(--panel-solid)' }} stroke="var(--u)" strokeWidth="2" />
    <text x={x + w / 2} y={y + h / 2 + (sub ? -2 : 4)} textAnchor="middle" fontSize="12" fontWeight="700" fill={on ? '#05070d' : 'var(--text)'}>{label}</text>
    {sub && <text x={x + w / 2} y={y + h / 2 + 13} textAnchor="middle" fontSize="9" fill={on ? '#05070d' : 'var(--muted)'}>{sub}</text>}
  </g>
)

/** Von Neumann: CPU (CU, ALU, registers), memory, I/O on a system bus. */
function VonNeumannScene({ step }: { step: number }) {
  const on = (k: number[]) => k.includes(step)
  return (
    <svg viewBox="0 0 320 260" className="w-full max-h-80">
      <rect x="10" y="10" width="150" height="160" rx="14" fill="none" stroke="var(--line-strong)" strokeDasharray="5 5" />
      <text x="20" y="28" fontSize="10" fill="var(--muted)">CPU</text>
      <Box x={25} y={40} w={120} h={36} label="Control unit" on={on([1])} />
      <Box x={25} y={84} w={120} h={36} label="ALU" on={on([2])} />
      <Box x={25} y={128} w={120} h={32} label="Registers" on={on([3])} />
      <Box x={200} y={30} w={110} h={70} label="Main memory" sub="program + data" on={on([4])} />
      <Box x={200} y={120} w={110} h={50} label="I/O" on={on([5])} />
      <motion.path d="M10 215 H310" stroke={on([6]) ? 'var(--u)' : 'var(--line-strong)'} strokeWidth="8" className={on([6]) ? 'dash-flow' : ''} />
      <text x="160" y="240" textAnchor="middle" fontSize="10" fill="var(--muted)">system bus (address · data · control)</text>
      {[85, 255, 255].map((x, i) => <path key={i} d={`M${x} ${[170, 100, 170][i]} V215`} stroke="var(--line-strong)" strokeWidth="3" />)}
      {step === 0 && <text x="160" y="196" textAnchor="middle" fontSize="11" fill="var(--u)">stored-program concept</text>}
    </svg>
  )
}

/** Bus: address, data, control lines between CPU, memory, I/O. */
function BusScene({ step }: { step: number }) {
  const lines = [{ k: 'Address bus', y: 120, c: 'var(--u-T6)', d: 'one-way: CPU → memory/I/O' }, { k: 'Data bus', y: 150, c: 'var(--u-T1)', d: 'two-way' }, { k: 'Control bus', y: 180, c: 'var(--u-A5)', d: 'read/write, clock, interrupt' }]
  return (
    <svg viewBox="0 0 320 230" className="w-full max-h-80">
      <Box x={10} y={20} w={80} h={50} label="CPU" on={step === 0} />
      <Box x={120} y={20} w={80} h={50} label="Memory" on={step === 2} />
      <Box x={230} y={20} w={80} h={50} label="I/O" on={step === 3} />
      {lines.map((l, i) => (
        <g key={l.k}>
          <path d={`M10 ${l.y} H310`} stroke={step === i + 1 || step === 4 ? l.c : 'var(--line-strong)'} strokeWidth="6" className={step === i + 1 ? 'dash-flow' : ''} />
          <text x="12" y={l.y - 6} fontSize="9" fill={l.c}>{l.k} · {l.d}</text>
        </g>
      ))}
      {[50, 160, 270].map((x) => <path key={x} d={`M${x} 70 V185`} stroke="var(--line)" strokeWidth="2" />)}
    </svg>
  )
}

/** Stack growing downward with PUSH/POP. */
function StackScene({ step }: { step: number }) {
  const items = ['00000006', '000000A5', '00000001', '00000002'].slice(0, step <= 4 ? step : 8 - step)
  return (
    <svg viewBox="0 0 260 250" className="w-full max-h-80">
      {Array.from({ length: 5 }, (_, i) => (
        <g key={i}>
          <rect x="70" y={20 + i * 40} width="120" height="34" rx="6" fill={i < items.length ? 'color-mix(in oklab,var(--u) 25%,transparent)' : 'var(--panel-solid)'} stroke="var(--line-strong)" />
          <text x="130" y={42 + i * 40} textAnchor="middle" fontSize="12" className="mono" fill="var(--text)">{items[i] ?? ''}</text>
          <text x="64" y={42 + i * 40} textAnchor="end" fontSize="9" className="mono" fill="var(--muted)">{(0x1000 - 4 * (i + 1)).toString(16).toUpperCase().padStart(8, '0')}</text>
        </g>
      ))}
      <motion.g animate={{ y: Math.max(0, items.length - 1) * 40 }} transition={{ type: 'spring', stiffness: 200, damping: 20 }}>
        <path d="M195 37 L215 30 L215 44 z" fill="var(--u)" /><text x="220" y="41" fontSize="11" fontWeight="700" fill="var(--u)">ESP</text>
      </motion.g>
      <text x="130" y="240" textAnchor="middle" fontSize="10" fill="var(--muted)">↓ lower addresses: the stack grows down</text>
    </svg>
  )
}

/* Scroll-story scene: fetch-decode-execute cycle */
export function CycleScene({ step }: { step: number }) {
  const stages = ['Instruction fetch', 'Instruction decode', 'Operand fetch', 'Execute', 'Result writeback']
  const pos = [[150, 40], [260, 110], [220, 230], [80, 230], [40, 110]]
  const active = step % 5
  return (
    <svg viewBox="0 0 300 280" className="w-full max-h-80">
      <circle cx="150" cy="145" r="100" fill="none" stroke="var(--line)" strokeWidth="2" strokeDasharray="6 6" />
      {stages.map((s, i) => (
        <g key={s}>
          <motion.circle cx={pos[i][0]} cy={pos[i][1]} r="30" animate={{ scale: i === active ? 1.15 : 1 }} fill={i === active ? 'var(--u)' : 'var(--panel-solid)'} stroke="var(--u)" strokeWidth="2" style={{ transformOrigin: `${pos[i][0]}px ${pos[i][1]}px` }} />
          <text x={pos[i][0]} y={pos[i][1] + 4} textAnchor="middle" fontSize="9" fontWeight="700" fill={i === active ? '#05070d' : 'var(--text)'}>{s.split(' ')[0]}</text>
          <text x={pos[i][0]} y={pos[i][1] + 15} textAnchor="middle" fontSize="8" fill={i === active ? '#05070d' : 'var(--muted)'}>{s.split(' ').slice(1).join(' ')}</text>
        </g>
      ))}
      <motion.circle r="7" fill="var(--u-T1)" className="packet" animate={{ cx: pos[active][0], cy: pos[active][1] - 38 }} transition={{ duration: 0.6 }} />
      <text x="150" y="150" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--text)">infinite</text>
      <text x="150" y="165" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--text)">cycle ⟳</text>
    </svg>
  )
}


// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const SCENES: Record<string, ComponentType<any>> = { cycle: CycleScene, vonNeumann: VonNeumannScene, bus: BusScene, stack: StackScene }
