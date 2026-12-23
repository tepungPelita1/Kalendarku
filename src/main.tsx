import { render } from 'preact'
import '@fontsource/mali/latin-700.css'
import '@fontsource/rubik/latin-700.css'
import '@fontsource/rubik/latin-400.css'
import '@fontsource/rubik/latin-500.css'
import '@fontsource/rubik/latin-600.css'
import { PASUKAN } from './lib/bola'
import { App } from './ui/App'
import { pasangLantun } from './ui/gerak'
import './ui/gaya.css'

pasangLantun()
document.documentElement.style.setProperty('--pasukan', PASUKAN.warna)
document.documentElement.style.setProperty('--pasukan2', PASUKAN.warna2)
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
