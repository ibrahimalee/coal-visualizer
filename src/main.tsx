import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/unbounded/500.css'
import '@fontsource/unbounded/700.css'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import './styles.css'
import { App } from './App'

try {
  if (localStorage.getItem('itm-theme') === 'light') document.documentElement.classList.remove('dark')
} catch { /* ignore */ }

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
