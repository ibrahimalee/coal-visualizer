import { CacheSimWidget } from '../widgets/t3'

export default function CacheSimPage() {
  return (
    <div className="grid gap-5" style={{ ['--u' as string]: 'var(--u-T6)' }}>
      <header>
        <h1 className="h-display text-3xl sm:text-4xl font-bold">🗄️ Cache <span className="text-u">Simulator</span></h1>
        <p className="muted mt-1 max-w-3xl">Direct mapped, n-way set associative or fully associative. Pick a cache size, block size, LRU/FIFO/random replacement and write policies, then step through a trace. Each address is split into <span style={{ color: 'var(--u-T6)' }}>tag</span>, <span style={{ color: 'var(--u-T1)' }}>index</span> and <span style={{ color: 'var(--u-A4)' }}>offset</span>; valid, LRU and dirty bits update live. Every slide trace is preloaded.</p>
      </header>
      <CacheSimWidget />
    </div>
  )
}
