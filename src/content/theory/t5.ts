import type { Topic } from '../types'

export const T5: Topic[] = [
  {
    slug: 't5/flynn', unit: 'T5', title: 'Flynn\'s taxonomy', loc: 'cpu',
    oneLiner: 'Flynn classifies computers by how many instruction streams and how many data streams they process at once: SISD, SIMD, MISD, MIMD.',
    widgets: [{ key: 'Flynn', title: 'Four architectures' }],
    sections: [{ heading: 'Why parallel?', body: ['Clock speeds stopped rising quickly because of power and heat, so performance now comes from doing more work at the same time: many cores, vector units and clusters.', '• **Shared-memory MIMD:** processors share one memory (SMP, multicore).', '• **Distributed-memory MIMD:** each node has its own memory and they communicate over a network (clusters).'] }],
    keyPoints: ['SISD: one instruction on one data item at a time (classic uniprocessor).', 'SIMD: one instruction applied to many data items (GPUs, vector/SSE units).', 'MISD: many instructions on one data stream (rare; fault-tolerant or pipelined systems).', 'MIMD: independent processors, each with its own instructions and data (multicores, clusters).'],
    formula: ['streams: Instruction (1 or many) × Data (1 or many)'],
    worked: { title: 'Classify three systems', question: 'Classify a GPU, a quad-core laptop and a single-core 1990s PC.', approach: ['Count instruction streams.', 'Count data streams.'], steps: ['GPU: many cores run the same kernel on different pixels → SIMD', 'Quad-core laptop: each core runs its own program on its own data → MIMD', 'Single-core PC: one stream of each → SISD'], practice: { q: 'An image filter adds 10 to every pixel with one vector instruction. Class?', a: 'SIMD: a single instruction, many data elements.' } },
    mistakes: ['Calling a multicore CPU SIMD (each core has its own instruction stream: MIMD).', 'Thinking MISD is common.'],
    quiz: [
      { q: 'GPUs are mainly…', options: ['SISD', 'SIMD', 'MISD', 'MIMD'], answer: 1, explain: 'The same instruction runs on many data elements.' },
      { q: 'A cluster of PCs is…', options: ['SISD', 'SIMD', 'MISD', 'MIMD'], answer: 3, explain: 'Independent instruction and data streams.' },
      { q: 'Which class is the rarest in practice?', options: ['SISD', 'SIMD', 'MISD', 'MIMD'], answer: 2, explain: 'Few real machines are MISD.' },
      { q: 'A classic single-core uniprocessor is…', options: ['SISD', 'SIMD', 'MISD', 'MIMD'], answer: 0, explain: 'One instruction stream and one data stream.' },
    ],
    tags: ['flynn', 'SIMD', 'MIMD', 'parallel'],
  },
]
