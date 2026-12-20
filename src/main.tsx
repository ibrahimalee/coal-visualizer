import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/unbounded/500.css'
import '@fontsource/unbounded/700.css'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import './styles.css'
import { MotionConfig } from 'framer-motion'
import { App } from './App'

try {
  if (localStorage.getItem('itm-theme') === 'light') document.documentElement.classList.remove('dark')
} catch { /* ignore */ }

createRoot(document.getElementById('root')!).render(<StrictMode><MotionConfig reducedMotion="never" transition={{ type: 'tween', duration: 0.55, ease: [0.22, 1, 0.36, 1] }}><App /></MotionConfig></StrictMode>)
