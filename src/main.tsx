import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

if (import.meta.env.DEV) {
  // Yalnızca geliştirme: tarayıcı konsolundan test için
  Promise.all([import('./lib/store'), import('./lib/router')]).then(([store, router]) => {
    Object.assign(window, { __store: store, __router: router })
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
