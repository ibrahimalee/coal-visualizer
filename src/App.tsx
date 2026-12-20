import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Home } from './pages/Home'
import { TrackPage, LabsIndex } from './pages/TrackPage'
import { TopicPage } from './pages/TopicPage'
import { LabPage } from './pages/LabPage'

const DebuggerPage = lazy(() => import('./pages/DebuggerPage'))
const CheatSheet = lazy(() => import('./pages/CheatSheet'))
const ExamPage = lazy(() => import('./pages/ExamPage'))
const CacheSimPage = lazy(() => import('./pages/CacheSimPage'))

function NotFound() { return <div className="glass p-8">Page not found.</div> }
const L = ({ children }: { children: React.ReactNode }) => <Suspense fallback={<div className="glass p-8 muted">Loading…</div>}>{children}</Suspense>

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="theory" element={<TrackPage track="theory" />} />
          <Route path="assembly" element={<TrackPage track="assembly" />} />
          <Route path="labs" element={<LabsIndex />} />
          <Route path="labs/:num" element={<LabPage />} />
          <Route path="debugger" element={<L><DebuggerPage /></L>} />
          <Route path="cache-sim" element={<L><CacheSimPage /></L>} />
          <Route path="cheatsheet/:track" element={<L><CheatSheet /></L>} />
          <Route path="exam" element={<L><ExamPage /></L>} />
          <Route path=":unit/:topic" element={<TopicPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
