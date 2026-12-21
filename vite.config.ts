import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import preact from '@preact/preset-vite'
import { defineConfig, type Plugin } from 'vite'

/** Tulis sw.js dengan senarai semua fail app, supaya kalendar terus jalan tanpa internet. */
const offline = (): Plugin => ({
  name: 'kalendarku-offline',
  apply: 'build',
  generateBundle(_, bundle) {
    const hash = createHash('sha256').update(readFileSync('src/sw.js')), fail = ['/']
    for (const [nama, f] of Object.entries(bundle)) {
      if (nama.endsWith('.woff')) continue // semua browser yang ada service worker guna woff2
      hash.update(nama).update(f.type === 'chunk' ? f.code : f.source)
      if (nama !== 'index.html') fail.push('/' + nama)
    }
    for (const f of readdirSync('public', { recursive: true, withFileTypes: true })) {
      if (!f.isFile()) continue
      const p = `${f.parentPath}/${f.name}`.replaceAll('\\', '/')
      hash.update(p).update(readFileSync(p))
      fail.push(p.replace(/^public/, ''))
    }
    const versi = JSON.stringify(hash.digest('hex').slice(0, 12))
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: `const VERSI = ${versi}, FAIL = ${JSON.stringify(fail.sort())}\n${readFileSync('src/sw.js', 'utf8')}` })
  },
})

export default defineConfig({ plugins: [preact(), offline()] })
