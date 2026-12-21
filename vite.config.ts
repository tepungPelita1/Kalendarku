import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import preact from '@preact/preset-vite'
import { defineConfig, type Plugin } from 'vite'

/** Pembaca teks kad (tesseract.js), dihidang dari server sendiri. Alamat bertukar bila versinya bertukar. */
const SCAN = '/scan/' + JSON.parse(readFileSync('node_modules/tesseract.js/package.json', 'utf8')).version
const FAIL_SCAN = ['tesseract.js/dist/worker.min.js', ...['', '-simd', '-relaxedsimd'].map((x) => `tesseract.js-core/tesseract-core${x}-lstm.wasm.js`), '@tesseract.js-data/msa/4.0.0_best_int/msa.traineddata.gz']
// Preview dan ujian guna CSP yang sama dengan server sebenar
const CSP = readFileSync('deploy/nginx.conf', 'utf8').match(/Content-Security-Policy "([^"]+)"/)![1]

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
    for (const f of FAIL_SCAN) this.emitFile({ type: 'asset', fileName: SCAN.slice(1) + '/' + f.split('/').pop(), source: readFileSync('node_modules/' + f) })
    const versi = JSON.stringify(hash.digest('hex').slice(0, 12))
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: `const VERSI = ${versi}, SCAN = ${JSON.stringify(SCAN)}, FAIL = ${JSON.stringify(fail.sort())}\n${readFileSync('src/sw.js', 'utf8')}` })
  },
})

// Semasa membangun dan ujian: DATA=<folder> HOST=127.0.0.1 node server/keluarga.mjs
const PROKSI = { '/api/keluarga': 'http://127.0.0.1:3002' }

export default defineConfig({ plugins: [preact(), offline()], server: { proxy: PROKSI }, define: { __SCAN__: JSON.stringify(SCAN) }, preview: { proxy: PROKSI, headers: { 'Content-Security-Policy': CSP } } })
