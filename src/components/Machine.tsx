import { AnimatePresence, motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Loc } from '../content/types'
import { TOPICS } from '../content'
import { unitVar } from '../content/units'
import { useReducedMotion } from '../lib/hooks'

type Level = 'pc' | 'board' | 'cpu' | 'memory'
interface Hot { id: Loc | Level; label: string; x: number; y: number; w: number; h: number; zoomTo?: Level; color: string }

const LEVEL_NAMES: Record<Level, string> = { pc: 'Computer', board: 'Motherboard', cpu: 'CPU', memory: 'Memory' }
const PARENT: Record<Level, Level | null> = { pc: null, board: 'pc', cpu: 'board', memory: 'board' }

export const HOTSPOTS: Record<Level, Hot[]> = {
  pc: [
    { id: 'board', label: 'Open the case › Motherboard', x: 560, y: 120, w: 300, h: 380, zoomTo: 'board', color: unitVar('T6') },
    { id: 'io', label: 'Keyboard / devices (I/O)', x: 140, y: 450, w: 340, h: 80, color: unitVar('T7') },
  ],
  board: [
    { id: 'cpu', label: 'CPU › zoom in', x: 380, y: 170, w: 240, h: 220, zoomTo: 'cpu', color: unitVar('T4') },
    { id: 'memory', label: 'RAM › zoom in', x: 700, y: 110, w: 200, h: 340, zoomTo: 'memory', color: unitVar('A1') },
    { id: 'bus', label: 'System bus (address · data · control)', x: 120, y: 420, w: 780, h: 60, color: unitVar('T7') },
    { id: 'pic', label: '8259 PIC', x: 120, y: 170, w: 160, h: 90, color: unitVar('T7') },
    { id: 'dma', label: 'DMA controller', x: 120, y: 290, w: 160, h: 90, color: unitVar('T7') },
    { id: 'io', label: 'I/O ports', x: 120, y: 500, w: 260, h: 70, color: unitVar('T7') },
  ],
  cpu: [
    { id: 'regs', label: 'Register file', x: 110, y: 110, w: 330, h: 170, color: unitVar('T1') },
    { id: 'alu', label: 'ALU + flags', x: 110, y: 320, w: 330, h: 170, color: unitVar('A2') },
    { id: 'cu', label: 'Control unit', x: 480, y: 110, w: 200, h: 380, color: unitVar('T2') },
    { id: 'cache', label: 'Cache (L1)', x: 720, y: 110, w: 190, h: 380, color: unitVar('T6') },
  ],
  memory: [
    { id: 'memory', label: 'Data & code cells', x: 110, y: 100, w: 470, h: 400, color: unitVar('A1') },
    { id: 'stack', label: 'Runtime stack (grows ↓)', x: 640, y: 100, w: 260, h: 400, color: unitVar('A5') },
  ],
}

function Scene({ level }: { level: Level }) {
  const stroke = 'var(--line)'
  if (level === 'pc') return (
    <g>
      <rect x="120" y="90" width="380" height="290" rx="22" fill="var(--panel-solid)" stroke={stroke} strokeWidth="3" />
      <rect x="140" y="110" width="340" height="230" rx="10" fill="var(--bg2)" />
      <text x="310" y="215" textAnchor="middle" className="mono" fontSize="22" fill="var(--u-T6)">mov eax, 10000h</text>
      <text x="310" y="250" textAnchor="middle" className="mono" fontSize="22" fill="var(--u-A2)">add eax, 40000h</text>
      <rect x="270" y="380" width="80" height="40" fill="var(--panel-solid)" stroke={stroke} strokeWidth="3" />
      <rect x="200" y="420" width="220" height="14" rx="7" fill="var(--panel-solid)" stroke={stroke} strokeWidth="3" />
      <rect x="140" y="455" width="340" height="70" rx="12" fill="var(--panel-solid)" stroke={stroke} strokeWidth="3" />
      {Array.from({ length: 24 }, (_, i) => <rect key={i} x={155 + (i % 12) * 27} y={468 + Math.floor(i / 12) * 24} width="21" height="17" rx="3" fill="var(--bg2)" />)}
      <rect x="560" y="70" width="300" height="470" rx="18" fill="var(--panel-solid)" stroke={stroke} strokeWidth="3" />
      <rect x="590" y="110" width="240" height="380" rx="8" fill="color-mix(in oklab, var(--u-T6) 10%, var(--bg2))" stroke="var(--u-T6)" strokeOpacity=".5" />
      <rect x="650" y="180" width="80" height="80" rx="6" fill="var(--bg)" stroke="var(--u-T4)" strokeWidth="2" />
      <rect x="760" y="140" width="20" height="200" rx="3" fill="var(--u-A1)" opacity=".7" />
      <rect x="790" y="140" width="20" height="200" rx="3" fill="var(--u-A1)" opacity=".7" />
      <path d="M610 400 H810 M610 420 H810 M610 440 H810" stroke="var(--u-T7)" strokeWidth="3" className="dash-flow" />
      <circle cx="830" cy="510" r="8" fill="var(--u-T4)"><animate attributeName="opacity" values="1;.3;1" dur="2s" repeatCount="indefinite" /></circle>
    </g>
  )
  if (level === 'board') return (
    <g>
      <rect x="80" y="70" width="860" height="520" rx="20" fill="color-mix(in oklab, var(--u-T5) 8%, var(--bg2))" stroke={stroke} strokeWidth="2" />
      {/* traces */}
      {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M ${100 + i * 60} 90 v ${40 + (i % 3) * 20} h 20`} stroke="var(--trace)" strokeWidth="6" fill="none" />)}
      <rect x="380" y="170" width="240" height="220" rx="16" fill="var(--panel-solid)" stroke="var(--u-T4)" strokeWidth="3" />
      <rect x="430" y="220" width="140" height="120" rx="8" fill="var(--bg)" stroke="var(--u-T4)" strokeOpacity=".6" />
      <text x="500" y="287" textAnchor="middle" className="h-display" fontSize="22" fill="var(--u-T4)">CPU</text>
      {[0, 1, 2, 3].map((i) => <rect key={i} x={710 + i * 48} y="110" width="30" height="340" rx="5" fill="color-mix(in oklab, var(--u-A1) 45%, var(--panel-solid))" stroke="var(--u-A1)" />)}
      <text x="800" y="475" textAnchor="middle" fontSize="16" fill="var(--muted)">DIMM slots</text>
      <rect x="120" y="170" width="160" height="90" rx="10" fill="var(--panel-solid)" stroke="var(--u-T7)" strokeWidth="2" />
      <text x="200" y="222" textAnchor="middle" className="mono" fontSize="18" fill="var(--u-T7)">8259 PIC</text>
      <rect x="120" y="290" width="160" height="90" rx="10" fill="var(--panel-solid)" stroke="var(--u-T7)" strokeWidth="2" />
      <text x="200" y="342" textAnchor="middle" className="mono" fontSize="18" fill="var(--u-T7)">DMA</text>
      <path d="M280 215 H380" stroke="var(--u-T7)" strokeWidth="3" className="dash-flow" />
      <text x="330" y="205" textAnchor="middle" className="mono" fontSize="12" fill="var(--u-T7)">INTR</text>
      {[0, 1, 2].map((i) => <path key={i} d={`M120 ${430 + i * 18} H900`} stroke={['var(--u-T6)', 'var(--u-T1)', 'var(--u-A4)'][i]} strokeWidth="5" opacity=".8" className="dash-flow" />)}
      <text x="910" y="434" fontSize="12" fill="var(--u-T6)">addr</text><text x="910" y="452" fontSize="12" fill="var(--u-T1)">data</text><text x="910" y="470" fontSize="12" fill="var(--u-A4)">ctrl</text>
      <path d="M500 390 V430 M800 450 V430 M200 380 V430" stroke="var(--muted)" strokeWidth="3" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={130 + i * 62} y="510" width="48" height="50" rx="6" fill="var(--panel-solid)" stroke="var(--u-T7)" />)}
    </g>
  )
  if (level === 'cpu') return (
    <g>
      <rect x="70" y="70" width="880" height="460" rx="24" fill="color-mix(in oklab, var(--u-T4) 7%, var(--bg2))" stroke="var(--u-T4)" strokeOpacity=".5" strokeWidth="2" />
      <rect x="110" y="110" width="330" height="170" rx="14" fill="var(--panel-solid)" stroke="var(--u-T1)" strokeWidth="2" />
      {['EAX', 'EBX', 'ECX', 'EDX', 'ESI', 'EDI', 'EBP', 'ESP'].map((r, i) => (
        <g key={r}><rect x={130 + (i % 4) * 76} y={150 + Math.floor(i / 4) * 56} width="66" height="40" rx="6" fill="var(--bg)" stroke="var(--u-T1)" strokeOpacity=".5" />
          <text x={163 + (i % 4) * 76} y={176 + Math.floor(i / 4) * 56} textAnchor="middle" className="mono" fontSize="14" fill="var(--u-T1)">{r}</text></g>
      ))}
      <text x="130" y="138" fontSize="14" fill="var(--muted)">Registers</text>
      <rect x="110" y="320" width="330" height="170" rx="14" fill="var(--panel-solid)" stroke="var(--u-A2)" strokeWidth="2" />
      <path d="M170 360 L230 360 L260 400 L290 360 L350 360 L310 450 L210 450 Z" fill="color-mix(in oklab, var(--u-A2) 25%, transparent)" stroke="var(--u-A2)" strokeWidth="2" />
      <text x="260" y="430" textAnchor="middle" className="h-display" fontSize="18" fill="var(--u-A2)">ALU</text>
      {['CF', 'ZF', 'SF', 'OF'].map((f, i) => <g key={f}><rect x={370} y={335 + i * 36} width="52" height="28" rx="6" fill="var(--bg)" stroke="var(--u-A3)" /><text x="396" y={354 + i * 36} textAnchor="middle" className="mono" fontSize="13" fill="var(--u-A3)">{f}</text></g>)}
      <rect x="480" y="110" width="200" height="380" rx="14" fill="var(--panel-solid)" stroke="var(--u-T2)" strokeWidth="2" />
      {['EIP', 'IR', 'decode', 'control'].map((t, i) => <g key={t}><rect x="505" y={150 + i * 80} width="150" height="50" rx="8" fill="var(--bg)" stroke="var(--u-T2)" strokeOpacity=".6" /><text x="580" y={181 + i * 80} textAnchor="middle" className="mono" fontSize="15" fill="var(--u-T2)">{t}</text></g>)}
      <rect x="720" y="110" width="190" height="380" rx="14" fill="var(--panel-solid)" stroke="var(--u-T6)" strokeWidth="2" />
      {Array.from({ length: 8 }, (_, i) => <g key={i}><rect x="740" y={145 + i * 40} width="150" height="30" rx="5" fill="var(--bg)" stroke="var(--u-T6)" strokeOpacity=".5" /><text x="752" y={165 + i * 40} className="mono" fontSize="12" fill="var(--u-T6)">{`${i.toString(2).padStart(3, '0')} │ v tag data`}</text></g>)}
      <path d="M440 200 H480 M440 400 H480 M680 300 H720" stroke="var(--u-T6)" strokeWidth="4" className="dash-flow" />
    </g>
  )
  return (
    <g>
      <rect x="80" y="70" width="860" height="460" rx="20" fill="color-mix(in oklab, var(--u-A1) 8%, var(--bg2))" stroke="var(--u-A1)" strokeOpacity=".5" />
      {Array.from({ length: 10 }, (_, r) => (
        <g key={r}>
          <text x="125" y={128 + r * 38} className="mono" fontSize="13" fill="var(--muted)">{(0x404000 + r * 8).toString(16).toUpperCase().padStart(8, '0')}</text>
          {Array.from({ length: 8 }, (_, c) => <g key={c}><rect x={210 + c * 44} y={110 + r * 38} width="38" height="28" rx="5" fill="var(--panel-solid)" stroke="var(--u-A1)" strokeOpacity=".35" /><text x={229 + c * 44} y={129 + r * 38} textAnchor="middle" className="mono" fontSize="12" fill="var(--u-A1)">{((r * 37 + c * 11) % 256).toString(16).toUpperCase().padStart(2, '0')}</text></g>)}
        </g>
      ))}
      <rect x="640" y="100" width="260" height="400" rx="12" fill="var(--panel-solid)" stroke="var(--u-A5)" strokeWidth="2" />
      {['00000006', '000000A5', '00000001', '00000002'].map((v, i) => <g key={v}><rect x="670" y={130 + i * 50} width="200" height="40" rx="6" fill="color-mix(in oklab, var(--u-A5) 15%, var(--bg))" stroke="var(--u-A5)" strokeOpacity=".6" /><text x="770" y={156 + i * 50} textAnchor="middle" className="mono" fontSize="15" fill="var(--u-A5)">{v}</text></g>)}
      <text x="680" y="345" className="mono" fontSize="15" fill="var(--u-A5)">◀ ESP</text>
      <path d="M770 380 V460" stroke="var(--u-A5)" strokeWidth="3" markerEnd="url(#arr)" />
      <text x="790" y="430" fontSize="13" fill="var(--muted)">grows down</text>
    </g>
  )
}

export function MachineZoom() {
  const [level, setLevel] = useState<Level>('pc')
  const [focus, setFocus] = useState<Hot | null>(null)
  const [hover, setHover] = useState<Hot | null>(null)
  const reduced = useReducedMotion()
  const crumbs = useMemo(() => {
    const out: Level[] = []
    let l: Level | null = level
    while (l) { out.unshift(l); l = PARENT[l] }
    return out
  }, [level])
  const topicsHere = (loc: string) => TOPICS.filter((t) => t.loc === loc)
  const zoomInto = (h: Hot) => {
    if (h.zoomTo) { setFocus(h); setHover(null); setTimeout(() => { setLevel(h.zoomTo!); setFocus(null) }, reduced ? 0 : 520) }
    else setHover(h)
  }
  const origin = focus ? `${((focus.x + focus.w / 2) / 1000) * 100}% ${((focus.y + focus.h / 2) / 600) * 100}%` : '50% 50%'

  return (
    <div className="glass p-3 sm:p-5 relative overflow-hidden" style={{ ['--u' as string]: 'var(--u-T6)' }}>
      <div className="flex flex-wrap items-center gap-2 mb-3 text-sm">
        <span className="muted">📍</span>
        {crumbs.map((c, i) => (
          <span key={c} className="flex items-center gap-2">
            {i > 0 && <span className="muted">›</span>}
            <button className={`hover:underline ${i === crumbs.length - 1 ? 'font-bold text-u' : 'muted'}`} onClick={() => { setLevel(c); setHover(null) }}>{LEVEL_NAMES[c]}</button>
          </span>
        ))}
        {PARENT[level] && <button className="btn !min-h-0 !py-1 ml-auto text-xs" onClick={() => { setLevel(PARENT[level]!); setHover(null) }}>⤺ Zoom out</button>}
      </div>
      <div className="relative" style={{ aspectRatio: '1000 / 600' }}>
        <AnimatePresence mode="wait">
          <motion.svg key={level} viewBox="0 0 1000 600" className="absolute inset-0 w-full h-full" role="img" aria-label={`${LEVEL_NAMES[level]} view`}
            initial={reduced ? false : { scale: 0.6, opacity: 0, filter: 'blur(8px)' }}
            animate={{ scale: focus ? 3.2 : 1, opacity: focus ? 0 : 1, filter: focus ? 'blur(10px)' : 'blur(0px)' }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.5, ease: [0.6, 0, 0.3, 1] }}
            style={{ transformOrigin: origin }}>
            <defs><marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--u-A5)" /></marker></defs>
            <Scene level={level} />
            {HOTSPOTS[level].map((h) => (
              <g key={h.id + h.label} className="cursor-pointer" onClick={() => zoomInto(h)} onMouseEnter={() => !h.zoomTo && setHover(h)}
                tabIndex={0} role="button" aria-label={h.label} onKeyDown={(e) => { if (e.key === 'Enter') zoomInto(h) }}>
                <rect x={h.x} y={h.y} width={h.w} height={h.h} rx="14" fill="transparent" stroke={h.color} strokeWidth={hover?.label === h.label ? 4 : 2} strokeDasharray="8 6" opacity={hover?.label === h.label ? 1 : 0.55} />
                <rect x={h.x + 8} y={h.y - 16} width={Math.min(h.w, h.label.length * 8.6 + 20)} height="26" rx="13" fill={h.color} />
                <text x={h.x + 18} y={h.y + 2} fontSize="14" fontWeight="700" fill="#05070d">{h.label}</text>
              </g>
            ))}
          </motion.svg>
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {hover && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 glass p-3" style={{ ['--u' as string]: hover.color }}>
            <div className="flex items-center gap-2 mb-2"><b className="text-u">{hover.label}</b><span className="muted text-xs">topics that live here</span><button className="ml-auto muted text-xs" onClick={() => setHover(null)}>✕</button></div>
            <div className="flex flex-wrap gap-2">
              {topicsHere(hover.id).map((t) => (
                <Link key={t.slug} to={`/${t.slug}`} className="chip bg-u-soft border border-u" style={{ ['--u' as string]: unitVar(t.unit) }}>
                  <span className="text-u">{t.unit}</span> {t.title}
                </Link>
              ))}
              {topicsHere(hover.id).length === 0 && <span className="muted text-sm">Zoom further in to find topics.</span>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <p className="muted text-xs mt-2">Click a dashed region to zoom in or see its topics. Use the breadcrumb to zoom back out.</p>
    </div>
  )
}

/** Compact "Where am I?" schematic: the whole machine at once with one location lit. */
export function MiniMap({ loc, color }: { loc: Loc; color: string }) {
  const boxes: { id: Loc; x: number; y: number; w: number; h: number; t: string }[] = [
    { id: 'io', x: 8, y: 150, w: 70, h: 34, t: 'I/O' }, { id: 'pic', x: 8, y: 8, w: 70, h: 30, t: 'PIC' }, { id: 'dma', x: 8, y: 46, w: 70, h: 30, t: 'DMA' },
    { id: 'regs', x: 96, y: 16, w: 64, h: 40, t: 'Regs' }, { id: 'alu', x: 96, y: 64, w: 64, h: 40, t: 'ALU' },
    { id: 'cu', x: 166, y: 16, w: 46, h: 88, t: 'CU' }, { id: 'cache', x: 218, y: 16, w: 40, h: 88, t: '$' },
    { id: 'memory', x: 276, y: 8, w: 66, h: 70, t: 'RAM' }, { id: 'stack', x: 276, y: 84, w: 66, h: 42, t: 'Stack' },
    { id: 'bus', x: 8, y: 132, w: 334, h: 12, t: '' },
  ]
  const lit = (id: Loc) => id === loc || (loc === 'cpu' && ['regs', 'alu', 'cu', 'cache'].includes(id)) || (loc === 'board' && id === 'bus')
  return (
    <svg viewBox="0 0 350 192" className="w-full" role="img" aria-label={`Location: ${loc}`}>
      <rect x="88" y="8" width="178" height="104" rx="10" fill="none" stroke={loc === 'cpu' ? color : 'var(--line)'} strokeWidth="2" strokeDasharray="4 4" />
      <text x="177" y="124" textAnchor="middle" fontSize="9" fill="var(--muted)">CPU</text>
      {boxes.map((b) => (
        <g key={b.id}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="6" fill={lit(b.id) ? color : 'var(--panel-solid)'} fillOpacity={lit(b.id) ? 0.35 : 1} stroke={lit(b.id) ? color : 'var(--line)'} strokeWidth={lit(b.id) ? 2.5 : 1}>
            {lit(b.id) && <animate attributeName="stroke-opacity" values="1;.35;1" dur="1.6s" repeatCount="indefinite" />}
          </rect>
          {b.t && <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill={lit(b.id) ? 'var(--text)' : 'var(--muted)'}>{b.t}</text>}
        </g>
      ))}
      <text x="175" y="176" textAnchor="middle" fontSize="10" fill="var(--muted)">system bus · address · data · control</text>
    </svg>
  )
}
