import type { Topic } from './types'
import { T1 } from './theory/t1'
import { T2 } from './theory/t2'
import { T3 } from './theory/t3'
import { T4 } from './theory/t4'
import { T5 } from './theory/t5'
import { T6 } from './theory/t6'
import { T7 } from './theory/t7'
import { A1 } from './assembly/a1'
import { A2 } from './assembly/a2'
import { A3 } from './assembly/a3'
import { A4 } from './assembly/a4'
import { A5 } from './assembly/a5'
import { A6 } from './assembly/a6'
import { LABS } from './labs'

export const TOPICS: Topic[] = [...T1, ...T2, ...T3, ...T4, ...T5, ...T6, ...T7, ...A1, ...A2, ...A3, ...A4, ...A5, ...A6]
export { LABS }
export const topicBySlug = (slug: string) => TOPICS.find((t) => t.slug === slug)
export const topicsOfUnit = (unit: string) => TOPICS.filter((t) => t.unit === unit)
