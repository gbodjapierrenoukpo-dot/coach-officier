import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import './core/install'
import App from './App'

registerSW({ immediate: true })
if (navigator.storage?.persist) navigator.storage.persist()
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
