import { render } from 'preact'
import '@fontsource/mali/latin-500.css'
import '@fontsource/mali/latin-600.css'
import '@fontsource/mali/latin-700.css'
import '@fontsource/playpen-sans/latin-500.css'
import '@fontsource/playpen-sans/latin-600.css'
import '@fontsource/playpen-sans/latin-700.css'
import { App } from './ui/App'
import './ui/gaya.css'

render(<App />, document.getElementById('app')!)

// Versi baru dipasang di belakang dan hanya dipakai bila app disorok, supaya skrin tak melompat semasa orang guna.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const sw = navigator.serviceWorker, adaLama = !!sw.controller
  let muatSemula = false
  const sorok = () => document.visibilityState === 'hidden' && !document.documentElement.hasAttribute('data-sibuk')
  void sw.register('/sw.js').then((r) => {
    document.addEventListener('visibilitychange', () => {
      if (sorok()) r.waiting?.postMessage('guna')
      else if (document.visibilityState === 'visible') r.update().catch(() => {}) // offline: cuba lain kali
    })
  }).catch(() => {}) // tanpa service worker, app masih jalan bila online
  sw.addEventListener('controllerchange', () => { if (adaLama && !muatSemula) { muatSemula = true; location.reload() } })
}
