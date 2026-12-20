import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type W = LazyExoticComponent<ComponentType<any>>
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const pick = <M extends Record<string, any>>(load: () => Promise<M>, name: keyof M): W => lazy(() => load().then((m) => ({ default: m[name] as ComponentType<any> })))
const t1 = () => import('./t1'), t2 = () => import('./t2'), t3 = () => import('./t3'), a = () => import('./a')

export const WIDGETS: Record<string, W> = {
  BaseLab: pick(t1, 'BaseLab'), FractionLab: pick(t1, 'FractionLab'), RangeRuler: pick(t1, 'RangeRuler'),
  SignedExplorer: pick(t1, 'SignedExplorer'), OverflowPlayground: pick(t1, 'OverflowPlayground'), IEEEBuilder: pick(t1, 'IEEEBuilder'),
  MarsSim: pick(t2, 'MarsSim'), MarsDecoder: pick(t2, 'MarsDecoder'), TwoPass: pick(t2, 'TwoPass'), AddrModes: pick(t2, 'AddrModes'),
  PerfCalc: pick(t2, 'PerfCalc'), Amdahl: pick(t2, 'Amdahl'), Pipeline: pick(t2, 'Pipeline'), Flynn: pick(t2, 'Flynn'), Cycle: pick(t2, 'CycleWidget'), ISATradeoff: pick(t2, 'ISATradeoff'),
  Pyramid: pick(t3, 'Pyramid'), Locality: pick(t3, 'Locality'), EATCalc: pick(t3, 'EATCalc'), AddressSplitter: pick(t3, 'AddressSplitter'),
  OrgMorph: pick(t3, 'OrgMorph'), CacheSim: pick(t3, 'CacheSimWidget'), WritePolicy: pick(t3, 'WritePolicy'),
  IOMethods: pick(t3, 'IOMethods'), InterruptWalk: pick(t3, 'InterruptWalk'), IVT: pick(t3, 'IVT'),
  DataDefViz: pick(a, 'DataDefViz'), Bitwise: pick(a, 'BitwisePlayground'), JumpDecider: pick(a, 'JumpDecider'), HLLCards: pick(a, 'HLLCards'),
  StackFrame: pick(a, 'StackFrameBuilder'), Recursion: pick(a, 'RecursionViz'), RegisterAnatomy: pick(a, 'RegisterAnatomy'),
  Debugger: lazy(() => import('./Debugger')),
}
