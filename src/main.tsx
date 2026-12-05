import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { initNotify } from './lib/notify'

// Oransal ölçekleme: tasarım 390 px genişliğe göre yapıldı; her telefonda aynı oranlarla görünsün.
// 320 px'te ~%82'ye küçülür, 430 px'te ~%110'a büyür. Yüksekliğe bağlı ölçüler --z ile düzeltilir (index.css).
const DESIGN_WIDTH = 390
function fitScale() {
  const z = Math.min(1.1, Math.max(0.8, window.innerWidth / DESIGN_WIDTH))
  const root = document.documentElement
  root.style.setProperty('zoom', String(z))
  root.style.setProperty('--z', String(z))
}
fitScale()
window.addEventListener('resize', fitScale)

if (import.meta.env.DEV) {
  // Yalnızca geliştirme: tarayıcı konsolundan test için
  Promise.all([import('./lib/store'), import('./lib/router')]).then(([store, router]) => {
    Object.assign(window, { __store: store, __router: router })
  })
}

initNotify()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
