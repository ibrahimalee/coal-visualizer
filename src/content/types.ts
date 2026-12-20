export type Track = 'theory' | 'assembly' | 'labs'

/** Places inside the machine. Used by the zoom view and the "Where am I?" mini-map. */
export type Loc =
  | 'pc' | 'board' | 'bus' | 'io' | 'pic' | 'dma'
  | 'cpu' | 'regs' | 'alu' | 'cu' | 'cache' | 'memory' | 'stack'

export interface Unit {
  id: string // T1..T7, A1..A6
  track: Track
  title: string
  short: string
  emoji: string
  lectures: string
  blurb: string
  loc: Loc
}

export interface QuizQ {
  q: string
  /** MCQ options. Omit for a numeric / short answer question. */
  options?: string[]
  /** index into options, or the exact accepted answer string(s) for typed questions */
  answer: number | string | string[]
  explain: string
}

export interface CodeSample {
  title: string
  code: string
  /** optional input lines fed to ReadInt/ReadString etc. */
  input?: string[]
}

export interface Worked {
  title: string
  question: string
  approach: string[]
  steps: string[]
  practice: { q: string; a: string }
}

export interface Section {
  heading: string
  /** short paragraphs or bullets (strings starting with "• " render as bullets) */
  body?: string[]
  code?: CodeSample
  table?: { head: string[]; rows: string[][] }
  widget?: string
  widgetProps?: Record<string, unknown>
}

export interface Topic {
  slug: string // e.g. t1/number-systems
  unit: string
  title: string
  oneLiner: string
  loc: Loc
  /** Scroll story: a scene key and its captions (1–2 lines each) */
  story?: { scene: string; steps: string[]; props?: Record<string, unknown> }
  /** main interactive widget key(s) */
  widgets: { key: string; props?: Record<string, unknown>; title?: string }[]
  sections?: Section[]
  keyPoints: string[]
  formula?: string[]
  worked: Worked
  mistakes: string[]
  quiz: QuizQ[]
  tags?: string[]
}

export interface Lab {
  num: number
  slug: string // labs/01
  title: string
  goal: string
  concepts: string[]
  language: 'masm' | 'java'
  setup?: { heading: string; steps: string[] }
  program: CodeSample
  expected: string
  tasks: { q: string; solution: string; code?: boolean }[]
  viva: { q: string; a: string }[]
  related: string[]
}
